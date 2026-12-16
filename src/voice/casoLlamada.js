// Lógica del caso de la llamada, compartida por la llamada real y por la simulación guiada.
// Funciones puras: lo que el agente "entiende" de cada frase del socio y lo que cada
// herramienta hace en el sistema simulado. Nada sale del navegador ni toca sistemas reales.

const DIA = 24 * 60 * 60 * 1000
const SEMANA = ['domingo', 'lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado']
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
const NUMEROS = { un: 1, uno: 1, una: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10, quince: 15, veinte: 20, treinta: 30 }

export const plano = (t) => (t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
const largo = (d) => d.toLocaleDateString('es-EC', { weekday: 'long', day: 'numeric', month: 'long' })
/** Texto sin el punto final, para insertarlo en una frase que ya trae su propia puntuación. */
export const sinPunto = (t) => String(t ?? '').trim().replace(/[\s.…]+$/, '')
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
  // "Hasta mañana" como despedida no es una fecha de pago.
  if (/\b(hasta|nos vemos) manana\b/.test(t) && !/pag|abon|deposit|cancel/.test(t)) return null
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
    set('motivo', frase.length > 110 ? `${frase.slice(0, 107)}…` : sinPunto(frase))
  }

  if (/\?/.test(texto) || /^(cuanto|como|puedo|por que|donde|cuando|que pasa|me pueden|hay algun)/.test(t)) {
    const q = texto.trim()
    if (!n.preguntas.includes(q)) set('preguntas', [...n.preguntas, q].slice(-3))
  }
  return { ent: n, cambios }
}

/**
 * Estados de un acuerdo de pago durante la conversación. Una fecha que el socio propone
 * recorre este camino y solo queda registrada después de su confirmación explícita.
 */
export const ESTADOS_ACUERDO = {
  propuesto: { etiqueta: 'Propuesto', detalle: 'El socio propuso una fecha. Todavía no es un compromiso.' },
  validado: { etiqueta: 'Validado', detalle: 'La fecha cumple la regla configurada.' },
  espera: { etiqueta: 'Espera confirmación', detalle: 'El agente leyó las condiciones y espera el sí del socio.' },
  confirmado: { etiqueta: 'Confirmado', detalle: 'El socio confirmó de palabra. Falta registrarlo.' },
  registrado: { etiqueta: 'Registrado', detalle: 'Compromiso guardado en el sistema simulado.' },
  modificado: { etiqueta: 'Modificado', detalle: 'El socio pidió cambiar la fecha.' },
  cancelado: { etiqueta: 'Cancelado', detalle: 'No hubo confirmación: no se registró.' },
  escalado: { etiqueta: 'Escalado', detalle: 'Lo revisa un asesor de la Cooperativa.' },
}
/** Camino normal de un acuerdo; modificado, cancelado y escalado son desvíos. */
export const CAMINO_ACUERDO = ['propuesto', 'validado', 'espera', 'confirmado', 'registrado']
const ABIERTOS = ['propuesto', 'validado', 'espera', 'confirmado', 'modificado']

const mover = (a, estado, extra = {}) => ({ ...a, ...extra, estado, pasos: [...a.pasos, estado] })

/** Propuesta nueva. Si reemplaza a otra, conserva el compromiso que ya estaba registrado (`vigente`). */
function nuevaPropuesta(dias, caso, now, previo) {
  const pasos = previo ? [...previo.pasos, ...(previo.estado === 'modificado' ? [] : ['modificado'])] : []
  return {
    id: previo?.id ?? null,
    vigente: previo?.vigente ?? null,
    anterior: previo?.fecha ?? null,
    cambio: false,
    fecha: fechaLarga(dias, now),
    dias,
    dentro: dias <= caso.diasTolerancia,
    monto: caso.cuota,
    estado: 'propuesto',
    pasos: [...pasos, 'propuesto'],
  }
}

const PARCIAL = /\bla mitad\b|\bmedia cuota\b|\buna parte\b|\bparcial\b/
const CAMBIA = /\bcambiar\b|\botra fecha\b|\botro dia\b|\bmodificar\b|\bmover la fecha\b/
const NIEGA = /^no\b|\bmejor no\b|\bno (puedo|quiero|confirmo|acepto|estoy de acuerdo)\b|\bcancel/
const AFIRMA = /^(si|claro|correcto|exacto|de acuerdo|esta bien|ok|okey|okay|listo|perfecto|dale|bueno|ya|aja|confirmo|confirmado|acepto|asi es|por supuesto|desde luego)\b|\bconfirmo\b|\bconfirmado\b|\bde acuerdo\b|\bacepto\b|\besta bien\b|\bme parece bien\b/

/**
 * Lo que una frase del socio le hace al acuerdo: proponer una fecha, confirmarla, pedir
 * cambiarla o desistir. Nunca registra: registrar es una acción del agente en el sistema
 * y solo procede cuando el estado ya es `confirmado`.
 */
export function oir(sis, texto, caso, now = new Date()) {
  if (sis.identidad !== 'verificada') return sis
  const t = plano(texto)
  const a = sis.acuerdo
  if (a?.estado === 'escalado') return sis
  const dias = diasHasta(texto, now)
  if (dias != null && !PARCIAL.test(t)) {
    const misma = a && a.dias === dias && a.estado !== 'cancelado' && a.estado !== 'modificado'
    if (!misma) return { ...sis, acuerdo: nuevaPropuesta(dias, caso, now, a) }
    return a.estado === 'espera' && AFIRMA.test(t) ? { ...sis, acuerdo: mover(a, 'confirmado') } : sis
  }
  if (!a) return sis
  if (a.estado === 'espera') {
    if (CAMBIA.test(t)) return { ...sis, acuerdo: mover(a, 'modificado') }
    if (NIEGA.test(t)) return { ...sis, acuerdo: mover(a, 'cancelado') }
    if (AFIRMA.test(t)) return { ...sis, acuerdo: mover(a, 'confirmado') }
  }
  if (a.estado === 'registrado' && CAMBIA.test(t)) return { ...sis, acuerdo: mover(a, 'modificado') }
  return sis
}

/** Al colgar, una propuesta que no llegó a registrarse queda cancelada: nunca se registra sola. */
export function cerrarLlamada(sis) {
  const a = sis.acuerdo
  if (!a || !ABIERTOS.includes(a.estado)) return sis
  return { ...sis, acuerdo: mover(a, 'cancelado'), notas: [...sis.notas, `La llamada terminó sin confirmación del socio: la propuesta para el ${a.fecha} no se registró.`] }
}

export const SISTEMA_INICIAL = { identidad: 'pendiente', intentos: 0, historial: false, acuerdo: null, derivado: null, pago: null, seguimiento: null, notas: [] }

/**
 * Ejecuta una herramienta del agente sobre el sistema simulado.
 * Devuelve { sis, resultado, evento, ent? }: el nuevo estado, lo que se responde al agente,
 * el texto para el registro y, si aplica, datos que la herramienta confirma.
 * Una acción nunca se completa si falta lo que la habilita (identidad, historial, regla, confirmación).
 */
export function ejecutar(sis, nombre, args = {}, caso, now = new Date()) {
  const nota = (s, texto) => ({ ...s, notas: [...s.notas, texto] })
  const rechazo = (evento, resultado) => ({ sis, evento, rechazo: true, resultado })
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
    case 'consultar_historial': {
      if (sis.identidad !== 'verificada') return rechazo('Consulta de historial rechazada: falta verificar la identidad', { error: 'identidad_no_verificada', indicacion: 'Primero verifica la identidad con verificar_identidad.' })
      const a = sis.acuerdo
      return {
        sis: { ...sis, historial: true, acuerdo: a?.estado === 'propuesto' && a.dentro ? mover(a, 'validado') : a },
        evento: `Historial revisado: ${caso.puntuales} cuotas puntuales. Regla: hasta ${caso.diasTolerancia} días sin recargo`,
        resultado: { cuotas_puntuales: caso.puntuales, dias_de_atraso: caso.diasMora, cuota_usd: caso.cuota, regla: caso.politica, fecha_maxima: caso.limite, recargo_si_cumple_usd: 0, pago_parcial: 'no permitido por el agente: derivar a un asesor' },
      }
    }
    case 'proponer_acuerdo': {
      if (sis.identidad !== 'verificada') return rechazo('Propuesta rechazada: falta verificar la identidad', { error: 'identidad_no_verificada' })
      if (!sis.historial) return rechazo('Propuesta rechazada: falta consultar el historial y la regla', { error: 'falta_consultar_historial', indicacion: 'Llama primero a consultar_historial.' })
      const dias = diasHasta(args.fecha_pago, now) ?? sis.acuerdo?.dias ?? null
      if (dias == null) return rechazo('Propuesta rechazada: no se reconoce la fecha', { error: 'fecha_no_reconocida', indicacion: 'Pregunta al socio qué día puede pagar.' })
      if (dias > caso.diasTolerancia) return rechazo(`Propuesta rechazada: ${args.fecha_pago} supera los ${caso.diasTolerancia} días de la regla`, { error: 'fuera_de_la_regla', fecha_maxima: caso.limite, indicacion: 'No lo apruebes. Usa derivar_a_gestor.' })
      let a = sis.acuerdo
      if (!a || a.dias !== dias || ['cancelado', 'modificado', 'escalado'].includes(a.estado)) a = nuevaPropuesta(dias, caso, now, a?.estado === 'escalado' ? null : a)
      if (a.estado === 'registrado') return { sis, evento: `El compromiso para el ${a.fecha} ya estaba registrado`, resultado: { ya_registrado: true, acuerdo_id: a.id, fecha_pago: a.fecha } }
      if (a.estado === 'propuesto') a = mover(a, 'validado')
      if (a.estado === 'validado') a = mover(a, 'espera')
      return {
        sis: { ...sis, acuerdo: a },
        evento: `Propuesta preparada para el ${a.fecha}: falta la confirmación del socio`,
        ent: { motivo: args.motivo ? sinPunto(args.motivo) : undefined },
        resultado: {
          registrado: false,
          estado: 'en_espera_de_confirmacion',
          propuesta: { fecha_pago: a.fecha, monto_usd: caso.cuota, monto_en_palabras: caso.cuotaTexto, recargo_usd: 0 },
          indicacion: 'Aún NO está registrado. Lee al socio la fecha y el monto y pregúntale si confirma el acuerdo. Llama a registrar_acuerdo solo cuando diga que sí.',
        },
      }
    }
    case 'registrar_acuerdo': {
      if (sis.identidad !== 'verificada') return rechazo('Registro rechazado: falta verificar la identidad', { error: 'identidad_no_verificada' })
      if (!sis.historial) return rechazo('Registro rechazado: falta consultar el historial y la regla', { error: 'falta_consultar_historial', indicacion: 'Llama primero a consultar_historial.' })
      const a = sis.acuerdo
      const dias = diasHasta(args.fecha_pago, now)
      if (dias != null && dias > caso.diasTolerancia) return rechazo(`Registro rechazado: ${args.fecha_pago} supera los ${caso.diasTolerancia} días de la regla`, { error: 'fuera_de_la_regla', fecha_maxima: caso.limite, indicacion: 'No lo apruebes. Usa derivar_a_gestor.' })
      if (!a || ['cancelado', 'modificado', 'escalado'].includes(a.estado)) return rechazo('Registro rechazado: no hay una propuesta vigente', { error: 'no_hay_propuesta', indicacion: 'Llama primero a proponer_acuerdo con la fecha y pide la confirmación del socio.' })
      if (dias != null && dias !== a.dias) return rechazo('Registro rechazado: la fecha no es la que se le propuso al socio', { error: 'la_fecha_no_es_la_propuesta', fecha_propuesta: a.fecha, indicacion: 'Llama a proponer_acuerdo con la nueva fecha y vuelve a pedir la confirmación.' })
      if (a.estado === 'registrado') return { sis, evento: `El compromiso para el ${a.fecha} ya estaba registrado`, resultado: { ya_registrado: true, acuerdo_id: a.id, fecha_pago: a.fecha } }
      if (a.estado !== 'confirmado') {
        return rechazo('Registro rechazado: el socio todavía no confirma el acuerdo', {
          error: 'falta_confirmacion_del_socio',
          estado: a.estado === 'espera' ? 'en_espera_de_confirmacion' : a.estado,
          indicacion: a.estado === 'espera' ? 'Pregúntale si confirma el acuerdo y espera a que diga que sí. Después vuelve a llamar a registrar_acuerdo.' : 'Llama primero a proponer_acuerdo, lee las condiciones y pide la confirmación del socio.',
        })
      }
      const cambio = Boolean(a.vigente)
      const id = a.id ?? `AC-${1000 + Math.floor(Math.random() * 9000)}`
      const registrado = mover(a, 'registrado', { id, cambio, anterior: cambio ? a.vigente.fecha : null, vigente: { fecha: a.fecha } })
      return {
        sis: nota({ ...sis, acuerdo: registrado, seguimiento: 'Recordatorio por WhatsApp un día antes del pago (simulado).' }, cambio ? `Compromiso ${id} actualizado con la confirmación del socio: paga el ${a.fecha}.` : `Compromiso ${id}, confirmado por el socio: paga el ${a.fecha}, sin recargo. Motivo: ${sinPunto(args.motivo) || 'no indicado'}.`),
        evento: cambio ? `Compromiso de pago actualizado al ${a.fecha}` : `Compromiso de pago registrado para el ${a.fecha}`,
        ent: { motivo: args.motivo ? sinPunto(args.motivo) : undefined },
        resultado: { acuerdo_id: id, fecha_pago: a.fecha, monto_usd: caso.cuota, recargo_usd: 0, confirmacion_por_whatsapp: true },
      }
    }
    case 'derivar_a_gestor': {
      const a = sis.acuerdo
      return {
        sis: nota({ ...sis, acuerdo: a && ABIERTOS.includes(a.estado) ? mover(a, 'escalado') : a, derivado: { pedido: sinPunto(args.pedido) || 'Pedido fuera de la regla' }, seguimiento: 'Llamada de un asesor de la Cooperativa: mañana.' }, `Caso derivado a un asesor. Pedido: ${sinPunto(args.pedido) || 'no indicado'}.`),
        evento: 'Caso derivado a un asesor humano',
        ent: { motivo: args.motivo ? sinPunto(args.motivo) : undefined },
        resultado: { derivado: true, un_asesor_llamara: 'mañana' },
      }
    }
    case 'comprobar_pago':
      if (sis.identidad !== 'verificada') return rechazo('Comprobación de pago rechazada: falta verificar la identidad', { error: 'identidad_no_verificada' })
      return {
        sis: nota({ ...sis, pago: { cuando: sinPunto(args.fecha_indicada) || 'no indicó la fecha' }, derivado: sis.derivado ?? { pedido: 'Verificar el pago que el socio dice haber hecho', auto: true }, seguimiento: 'Un asesor verificará el pago con el comprobante del socio.' }, `El socio indica que ya pagó (${sinPunto(args.fecha_indicada) || 'sin fecha'}). El sistema aún no muestra el pago.`),
        evento: 'Pago comprobado en el sistema: todavía no aparece registrado',
        resultado: { pago_registrado: false, cuota_sigue_pendiente: true, indicacion: 'Dile que el pago todavía no aparece en el sistema, que queda anotado y que un asesor lo verificará con su comprobante. No confirmes el pago.' },
      }
    default:
      return rechazo(`Herramienta desconocida: ${nombre}`, { error: `Herramienta desconocida: ${nombre}` })
  }
}

/** El compromiso que de verdad está guardado en el sistema, si lo hay. */
export const compromisoVigente = (sis) => (sis.acuerdo?.vigente ? { id: sis.acuerdo.id, fecha: sis.acuerdo.vigente.fecha, monto: sis.acuerdo.monto } : null)

/** Monto del que se está hablando: lo que dijo el socio o, si ya hay propuesta, la cuota completa. */
export function montoActual(sis, ent, caso) {
  if (ent.monto) return ent.monto
  if (sis.acuerdo) return { parcial: false, texto: `La cuota completa: $${caso.cuota.toFixed(2)}` }
  return null
}

const FALTA = {
  propuesto: 'Validar la fecha con la regla',
  validado: 'Leer las condiciones al socio',
  espera: 'Confirmación del socio',
  confirmado: 'Registrar el compromiso',
  modificado: 'Nueva fecha de pago',
  cancelado: 'Nueva propuesta o cierre de la llamada',
}

/** Lo que todavía falta para cerrar la llamada, en lenguaje llano. */
export function faltantes(sis, ent) {
  if (sis.identidad === 'equivocado' || sis.identidad === 'fallida') return []
  const f = []
  if (sis.identidad !== 'verificada') f.push('Verificar la identidad')
  if ((sis.derivado && !sis.derivado.auto) || sis.pago) return f
  const a = sis.acuerdo
  if (a) {
    if (a.estado === 'propuesto' && sis.historial && !a.dentro) f.push('Derivar a un asesor: la fecha supera la regla')
    else if (FALTA[a.estado]) f.push(FALTA[a.estado])
    return f
  }
  if (!ent.motivo) f.push('Motivo del atraso')
  if (ent.monto?.parcial) f.push('Derivar a un asesor: pago parcial')
  else if (!ent.fecha) f.push('Fecha en que puede pagar')
  else if (!sis.historial) f.push('Revisar historial y regla')
  return f
}

/** Resumen estructurado al terminar la llamada. */
export function resumir({ sis, ent, caso, duracion, acciones }) {
  const a = sis.acuerdo
  const vigente = compromisoVigente(sis)
  const usd = `$${caso.cuota.toFixed(2)}`
  const confirmada = []
  if (sis.identidad === 'verificada') confirmada.push('Identidad del socio')
  if (sis.historial) confirmada.push(`Historial: ${caso.puntuales} cuotas puntuales`)
  if (ent.motivo) confirmada.push(`Motivo del atraso: ${ent.motivo}`)
  const solicitud = ent.ayuda || (ent.monto?.parcial ? `Pagar solo una parte (${sinPunto(ent.monto.texto)})` : a ? `Pagar el ${a.fecha}` : ent.fecha ? `Pagar el ${ent.fecha.texto}` : null)

  let acuerdo = 'No aplica.'
  if (a?.estado === 'registrado') acuerdo = `Compromiso ${a.id} registrado con la confirmación del socio: pago de ${usd} el ${a.fecha}, sin recargo.${a.cambio ? ` Reemplaza la fecha anterior (${a.anterior}).` : ''}`
  else if (a) acuerdo = `Propuesta para el ${a.fecha}: ${a.estado === 'escalado' ? 'no se registró, la revisa un asesor' : 'el socio no la confirmó y no se registró'}.${vigente ? ` Sigue vigente el compromiso ${vigente.id} del ${vigente.fecha}.` : ''}`

  const resultado =
    sis.identidad === 'equivocado'
      ? { tono: 'neutro', titulo: 'Contacto equivocado', detalle: 'No se compartió ningún dato de la cuenta.' }
      : sis.identidad === 'fallida'
        ? { tono: 'alerta', titulo: 'Identidad no verificada', detalle: 'No se compartieron datos. Un asesor contactará al socio.' }
        : sis.derivado
          ? { tono: 'alerta', titulo: 'Pasa a un asesor', detalle: `${sis.derivado.pedido}.${vigente ? ` Sigue vigente el compromiso del ${vigente.fecha}.` : ''}` }
          : vigente
            ? { tono: 'ok', titulo: a.estado === 'registrado' ? 'Compromiso registrado' : 'Compromiso vigente sin cambios', detalle: `${usd} el ${vigente.fecha}, sin recargo.` }
            : { tono: 'alerta', titulo: 'Sin acuerdo', detalle: a ? `La propuesta para el ${a.fecha} no se confirmó: no se registró nada.` : 'La llamada terminó antes de llegar a un acuerdo.' }

  const humano =
    sis.identidad === 'equivocado'
      ? 'No. Solo corresponde actualizar el teléfono de contacto.'
      : sis.derivado
        ? `Sí: ${sis.derivado.pedido}.`
        : vigente
          ? 'No. El compromiso cumple la regla configurada.'
          : 'Sí: la llamada terminó sin acuerdo ni derivación.'
  return {
    motivo: `Cobranza preventiva: cuota ${caso.numeroCuota} con ${caso.diasMora} días de atraso.`,
    confirmada: confirmada.length ? confirmada : ['Nada: no se llegó a verificar la identidad.'],
    solicitud: solicitud || 'Ninguna registrada.',
    acuerdo,
    estadoAcuerdo: a?.estado ?? null,
    resultado,
    acciones,
    seguimiento: sis.seguimiento || 'Ninguno programado.',
    humano,
    duracion,
  }
}
