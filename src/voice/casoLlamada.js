// Lógica del caso de la llamada, compartida por la llamada real y por la simulación guiada.
// Funciones puras: lo que el agente "entiende" de cada frase del socio y lo que cada
// herramienta hace en el sistema simulado. Nada sale del navegador ni toca sistemas reales.

const DIA = 24 * 60 * 60 * 1000
const SEMANA = ['domingo', 'lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado']
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
const NUMEROS = { un: 1, uno: 1, una: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10, quince: 15, veinte: 20, treinta: 30 }

export const plano = (t) => (t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
const largo = (d) => d.toLocaleDateString('es-EC', { weekday: 'long', day: 'numeric', month: 'long' })
const numero = (s) => (s in NUMEROS ? NUMEROS[s] : parseInt(s, 10))

/**
 * Días desde hoy hasta la fecha que menciona el texto ("el viernes", "mañana", "en dos semanas",
 * "el 20", "fin de mes"). Devuelve null si el texto no menciona una fecha reconocible.
 */
export function diasHasta(texto, now = new Date()) {
  const t = plano(texto)
  let m
  if (/\bpasado manana\b/.test(t)) return 2
  if (/\b(hoy|ahorita|este rato)\b/.test(t)) return 0
  if ((m = t.match(/\b(lunes|martes|miercoles|jueves|viernes|sabado|domingo)\b/))) {
    const d = (SEMANA.indexOf(m[1]) - now.getDay() + 7) % 7 || 7
    return /\b(proxima|otra|siguiente) semana\b|\bsemana que viene\b|\bde la otra\b/.test(t) && d < 7 ? d + 7 : d
  }
  if ((m = t.match(/\b(\d{1,2}) de (enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre)\b/))) {
    const f = new Date(now.getFullYear(), MESES.indexOf(m[2]), +m[1])
    if (f < now) f.setFullYear(f.getFullYear() + 1)
    return Math.ceil((f - now) / DIA)
  }
  if ((m = t.match(/\b(?:el|para el|hasta el) (?:dia )?(\d{1,2})\b/))) {
    const f = new Date(now.getFullYear(), now.getMonth(), +m[1])
    if (f < now) f.setMonth(f.getMonth() + 1)
    return Math.ceil((f - now) / DIA)
  }
  if ((m = t.match(/\b(\d{1,2}|un|una|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|quince|veinte|treinta) (dias?|semanas?|mes(?:es)?)\b/))) {
    return numero(m[1]) * (m[2].startsWith('dia') ? 1 : m[2].startsWith('semana') ? 7 : 30)
  }
  if (/\bfin de mes\b|\bfinal(es)? de(l)? mes\b/.test(t)) return Math.ceil((new Date(now.getFullYear(), now.getMonth() + 1, 0) - now) / DIA)
  if (/\bquincena\b/.test(t)) {
    const q = now.getDate() < 15 ? new Date(now.getFullYear(), now.getMonth(), 15) : new Date(now.getFullYear(), now.getMonth() + 1, 0)
    return Math.ceil((q - now) / DIA)
  }
  if (/\b(proximo|otro|siguiente) mes\b|\bmes que viene\b/.test(t)) return 30
  if (/\bmanana\b/.test(t) && !/\b(por|en|de) la manana\b/.test(t)) return 1
  return null
}

export const fechaLarga = (dias, now = new Date()) => largo(new Date(now.getTime() + dias * DIA))

export const ENTENDIDO_INICIAL = { titular: null, motivo: null, fecha: null, monto: null, preguntas: [], ayuda: null }

/**
 * Actualiza lo que el agente entiende con una frase reconocida del socio.
 * Devuelve { ent, cambios } donde `cambios` son los campos que se acaban de captar.
 */
export function entender(ent, texto, caso, now = new Date()) {
  const t = plano(texto)
  const n = { ...ent }
  const cambios = []
  const set = (k, v) => {
    if (JSON.stringify(n[k]) !== JSON.stringify(v)) {
      n[k] = v
      cambios.push(k)
    }
  }
  if (/\bno soy\b|equivocad|no es aqui|no vive aqui|no lo conozco|no le conozco|numero errado/.test(t)) set('titular', 'no')
  else if (n.titular == null && /^(si|alo|buenas)\b|\bsoy yo\b|\bel habla\b|\bcon el\b|\ba sus ordenes\b|\bel mismo\b/.test(t)) set('titular', 'si')

  const dias = diasHasta(texto, now)
  if (dias != null && n.titular !== 'no') set('fecha', { dias, texto: fechaLarga(dias, now), dentro: dias <= caso.diasTolerancia })

  let m
  if (/\bla mitad\b|\bmedia cuota\b|\buna parte\b|\bsolo (puedo )?(pagar|abonar)\b|\babon(o|ar)\b|\bparcial\b/.test(t)) set('monto', { parcial: true, texto: /mitad|media/.test(t) ? `La mitad de la cuota: $${(caso.cuota / 2).toFixed(2)}` : 'Solo una parte de la cuota' })
  else if ((m = t.match(/\$\s?(\d+(?:[.,]\d+)?)|(\d+(?:[.,]\d+)?)\s*dolares/))) {
    const v = parseFloat((m[1] || m[2]).replace(',', '.'))
    set('monto', { parcial: v < caso.cuota - 0.01, texto: `$${v.toFixed(2)}` })
  } else if (/\b(todo|completo|completa|toda la cuota|la cuota entera)\b/.test(t)) set('monto', { parcial: false, texto: `La cuota completa: $${caso.cuota.toFixed(2)}` })

  if (/\bya (lo |la )?(pague|realice|cancele|hice|deposite|transferi)\b|\bpague ayer\b|\bya esta pagad/.test(t)) set('ayuda', 'Dice que ya pagó: pide que se verifique')
  else if (/(hablar|comunicar|pasar|atienda|atender).*(persona|asesor|humano|alguien|gerente|ejecutiv)|\bcon una persona\b|\bun asesor\b/.test(t)) set('ayuda', 'Hablar con una persona')
  else if (/refinanc|mas plazo|mas tiempo|otro mes|reestructur/.test(t)) set('ayuda', 'Más plazo o refinanciar la deuda')

  if (n.titular !== 'no' && /\bporque\b|\bes que\b|\btuve\b|me atras|no me (han )?pag|enferm|hospital|\btrabajo\b|\bcliente|\bventas?\b|\bsueldo\b|\bviaje\b|emergencia|\bgastos?\b|me quede sin/.test(t)) {
    const frase = texto.trim().split(/(?<=[.!?])\s+/).find((f) => /porque|es que|tuve|atras|pag|enferm|hospital|trabajo|cliente|venta|sueldo|viaje|emergencia|gasto|quede sin/i.test(plano(f))) || texto.trim()
    set('motivo', frase.length > 110 ? `${frase.slice(0, 107)}…` : frase)
  }

  if (/\?/.test(texto) || /^(cuanto|como|puedo|por que|donde|cuando|que pasa|me pueden|hay algun)/.test(t)) {
    const q = texto.trim()
    if (!n.preguntas.includes(q)) set('preguntas', [...n.preguntas, q].slice(-3))
  }
  return { ent: n, cambios }
}

export const SISTEMA_INICIAL = { identidad: 'pendiente', intentos: 0, historial: false, acuerdo: null, derivado: null, pago: null, seguimiento: null, notas: [] }

/**
 * Ejecuta una herramienta del agente sobre el sistema simulado.
 * Devuelve { sis, resultado, evento, ent? }: el nuevo estado, lo que se responde al agente,
 * el texto para el registro y, si aplica, datos que la herramienta confirma.
 * Una acción nunca se completa si falta lo que la habilita (identidad, historial, regla).
 */
export function ejecutar(sis, nombre, args = {}, caso, now = new Date()) {
  const nota = (s, texto) => ({ ...s, notas: [...s.notas, texto] })
  switch (nombre) {
    case 'verificar_identidad': {
      const dicho = plano(String(args.anio_nacimiento ?? ''))
      const ok = dicho.replace(/\D/g, '').endsWith(caso.anioNacimiento.slice(2)) || dicho.includes(plano(caso.anioTexto).split(' ').slice(-3).join(' '))
      if (ok) {
        return {
          sis: nota({ ...sis, identidad: 'verificada' }, 'Identidad verificada con el año de nacimiento.'),
          evento: 'Identidad verificada: se abre el perfil del socio',
          resultado: { verificado: true, socio: caso.socio, operacion: caso.operacion, cuota: { numero: caso.numeroCuota, monto_usd: caso.cuota, monto_en_palabras: caso.cuotaTexto, vencio_el: caso.vencio, dias_de_atraso: caso.diasMora } },
        }
      }
      const intentos = sis.intentos + 1
      const fallida = intentos >= 2
      return {
        sis: fallida ? nota({ ...sis, intentos, identidad: 'fallida', derivado: { pedido: 'Verificación de identidad fallida', auto: true }, seguimiento: 'Un asesor contactará al socio por un canal verificado.' }, 'No se pudo verificar la identidad. No se compartieron datos.') : { ...sis, intentos },
        evento: fallida ? 'Identidad no verificada: el caso pasa a un asesor' : 'El año de nacimiento no coincide: se pide una vez más',
        resultado: fallida ? { verificado: false, indicacion: 'No reveles ningún dato. Dile que por su seguridad un asesor le contactará y despídete.' } : { verificado: false, intentos_restantes: 1, indicacion: 'Pídele que lo repita. No reveles ningún dato.' },
      }
    }
    case 'registrar_contacto_equivocado':
      return { sis: nota({ ...sis, identidad: 'equivocado', seguimiento: 'Actualizar el teléfono de contacto del socio.' }, 'Contestó otra persona. No se compartió ningún dato de la cuenta.'), evento: 'Contacto equivocado: no se comparte información', resultado: { anotado: true, indicacion: 'Discúlpate y despídete sin dar detalles.' } }
    case 'consultar_historial':
      if (sis.identidad !== 'verificada') return { sis, evento: 'Consulta de historial rechazada: falta verificar la identidad', rechazo: true, resultado: { error: 'identidad_no_verificada', indicacion: 'Primero verifica la identidad con verificar_identidad.' } }
      return {
        sis: { ...sis, historial: true },
        evento: `Historial revisado: ${caso.puntuales} cuotas puntuales. Regla: hasta ${caso.diasTolerancia} días sin recargo`,
        resultado: { cuotas_puntuales: caso.puntuales, dias_de_atraso: caso.diasMora, cuota_usd: caso.cuota, regla: caso.politica, fecha_maxima: caso.limite, recargo_si_cumple_usd: 0, pago_parcial: 'no permitido por el agente: derivar a un asesor' },
      }
    case 'registrar_acuerdo': {
      if (sis.identidad !== 'verificada') return { sis, evento: 'Acuerdo rechazado: falta verificar la identidad', rechazo: true, resultado: { error: 'identidad_no_verificada' } }
      if (!sis.historial) return { sis, evento: 'Acuerdo rechazado: falta consultar el historial y la regla', rechazo: true, resultado: { error: 'falta_consultar_historial', indicacion: 'Llama primero a consultar_historial.' } }
      const dias = diasHasta(args.fecha_pago, now)
      if (dias != null && dias > caso.diasTolerancia) return { sis, evento: `Acuerdo rechazado: ${args.fecha_pago} supera los ${caso.diasTolerancia} días de la regla`, rechazo: true, resultado: { error: 'fuera_de_la_regla', fecha_maxima: caso.limite, indicacion: 'No lo apruebes. Usa derivar_a_gestor.' } }
      const fecha = dias != null ? fechaLarga(dias, now) : args.fecha_pago
      const cambio = Boolean(sis.acuerdo)
      const id = sis.acuerdo?.id ?? `AC-${1000 + Math.floor(Math.random() * 9000)}`
      return {
        sis: nota({ ...sis, acuerdo: { id, fecha, cambio }, seguimiento: `Recordatorio por WhatsApp un día antes del pago (simulado).` }, cambio ? `Compromiso ${id} actualizado: paga el ${fecha}.` : `Compromiso ${id}: paga el ${fecha}, sin recargo. Motivo: ${args.motivo || 'no indicado'}.`),
        evento: cambio ? `Compromiso de pago actualizado al ${fecha}` : `Compromiso de pago registrado para el ${fecha}`,
        ent: { motivo: args.motivo },
        resultado: { acuerdo_id: id, fecha_pago: fecha, monto_usd: caso.cuota, recargo_usd: 0, confirmacion_por_whatsapp: true },
      }
    }
    case 'derivar_a_gestor':
      return {
        sis: nota({ ...sis, derivado: { pedido: args.pedido || 'Pedido fuera de la regla' }, seguimiento: 'Llamada de un asesor de la Cooperativa: mañana.' }, `Caso derivado a un asesor. Pedido: ${args.pedido || 'no indicado'}.`),
        evento: 'Caso derivado a un asesor humano',
        ent: { motivo: args.motivo },
        resultado: { derivado: true, un_asesor_llamara: 'mañana' },
      }
    case 'comprobar_pago':
      if (sis.identidad !== 'verificada') return { sis, evento: 'Comprobación de pago rechazada: falta verificar la identidad', rechazo: true, resultado: { error: 'identidad_no_verificada' } }
      return {
        sis: nota({ ...sis, pago: { cuando: args.fecha_indicada || 'no indicó la fecha' }, derivado: sis.derivado ?? { pedido: 'Verificar el pago que el socio dice haber hecho', auto: true }, seguimiento: 'Un asesor verificará el pago con el comprobante del socio.' }, `El socio indica que ya pagó (${args.fecha_indicada || 'sin fecha'}). El sistema aún no muestra el pago.`),
        evento: 'Pago comprobado en el sistema: todavía no aparece registrado',
        resultado: { pago_registrado: false, cuota_sigue_pendiente: true, indicacion: 'Dile que el pago todavía no aparece en el sistema, que queda anotado y que un asesor lo verificará con su comprobante. No confirmes el pago.' },
      }
    default:
      return { sis, evento: `Herramienta desconocida: ${nombre}`, rechazo: true, resultado: { error: `Herramienta desconocida: ${nombre}` } }
  }
}

/** Lo que todavía falta para cerrar la llamada, en lenguaje llano. */
export function faltantes(sis, ent) {
  if (sis.identidad === 'equivocado' || sis.identidad === 'fallida') return []
  const f = []
  if (sis.identidad !== 'verificada') f.push('Verificar la identidad')
  if (sis.acuerdo || (sis.derivado && !sis.derivado.auto) || sis.pago) return f
  if (!ent.motivo) f.push('Motivo del atraso')
  if (!ent.fecha) f.push('Fecha en que puede pagar')
  if (ent.fecha && !sis.historial) f.push('Revisar historial y regla')
  return f
}

/** Resumen estructurado al terminar la llamada. */
export function resumir({ sis, ent, caso, duracion, acciones }) {
  const confirmada = []
  if (sis.identidad === 'verificada') confirmada.push('Identidad del socio')
  if (sis.historial) confirmada.push(`Historial: ${caso.puntuales} cuotas puntuales`)
  if (ent.motivo) confirmada.push(`Motivo del atraso: ${ent.motivo}`)
  const solicitud = ent.ayuda || (ent.monto?.parcial ? `Pagar solo una parte (${ent.monto.texto})` : ent.fecha ? `Pagar el ${ent.fecha.texto}` : null)
  const humano =
    sis.identidad === 'equivocado'
      ? 'No. Solo corresponde actualizar el teléfono de contacto.'
      : sis.derivado
        ? `Sí: ${sis.derivado.pedido}.`
        : sis.acuerdo
          ? 'No. El compromiso cumple la regla configurada.'
          : 'Sí: la llamada terminó sin acuerdo ni derivación.'
  return {
    motivo: `Cobranza preventiva: cuota ${caso.numeroCuota} con ${caso.diasMora} días de atraso.`,
    confirmada: confirmada.length ? confirmada : ['Nada: no se llegó a verificar la identidad.'],
    solicitud: solicitud || 'Ninguna registrada.',
    acuerdo: sis.acuerdo ? `Compromiso ${sis.acuerdo.id}: pago de $${caso.cuota.toFixed(2)} el ${sis.acuerdo.fecha}, sin recargo.` : 'No aplica.',
    acciones,
    seguimiento: sis.seguimiento || 'Ninguno programado.',
    humano,
    duracion,
  }
}
