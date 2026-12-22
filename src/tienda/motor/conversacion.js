import { compararPlazos, cuotaFrancesa, montoParaCuota, pct, plazoParaPresupuesto, simularAhorro, simularCredito, simularInversion, tasaVista, usd } from '../calc/finanzas.js'
import { CONSULTE, normalizar, producto } from '../datos/catalogo.js'
import { DPF, VIGENCIA } from '../datos/tasas.js'
import { primerNombre, semilla } from '../datos/socios.js'
import { ASESORES, personalizar } from './campana.js'
import { archivoCotizacion, detalleCotizacion, nombreVehiculo, tieneCotizacion } from './cotizacion.js'

/**
 * Conversación comercial simulada. Es un intérprete determinista de español (no un modelo de IA):
 * reconoce intenciones y cifras frecuentes, y cuando no entiende lo dice en lugar de inventar.
 * Función pura: `avanzar(estado, entrada)` devuelve el estado siguiente.
 */

/* ───────── Números escritos con palabras (para notas de voz) ───────── */
const NUM = { cero: 0, un: 1, uno: 1, una: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10, once: 11, doce: 12, trece: 13, catorce: 14, quince: 15, dieciseis: 16, diecisiete: 17, dieciocho: 18, diecinueve: 19, veinte: 20, veintiun: 21, veintiuno: 21, veintidos: 22, veintitres: 23, veinticuatro: 24, veinticinco: 25, veintiseis: 26, veintisiete: 27, veintiocho: 28, veintinueve: 29, treinta: 30, cuarenta: 40, cincuenta: 50, sesenta: 60, setenta: 70, ochenta: 80, noventa: 90, cien: 100, ciento: 100, doscientos: 200, trescientos: 300, cuatrocientos: 400, quinientos: 500, seiscientos: 600, setecientos: 700, ochocientos: 800, novecientos: 900 }
const AMBIGUO = new Set(['un', 'uno', 'una'])

/** «veintidós mil dólares» → «22000 dolares». Trabaja sobre texto ya normalizado. */
export function palabrasANumeros(t) {
  const tok = t.split(/(\s+)/)
  const out = []
  let total = 0
  let cur = 0
  let activo = false
  const cerrar = () => {
    if (activo) out.push(String(total + cur), ' ')
    total = 0
    cur = 0
    activo = false
  }
  const sig = (i) => tok.slice(i + 1).find((x) => x.trim())
  for (let i = 0; i < tok.length; i++) {
    const w = tok[i]
    if (!w.trim()) {
      if (!activo) out.push(w)
      continue
    }
    const limpio = w.replace(/[.,;:!?]+$/, '')
    const cola = w.slice(limpio.length)
    if (limpio in NUM && !(AMBIGUO.has(limpio) && !activo && !/^(mil|ano|anos|mes|meses|dia|dias)\b/.test(sig(i) ?? ''))) {
      cur += NUM[limpio]
      activo = true
    } else if (limpio === 'mil' && !activo && /^\d+$/.test(out.filter((x) => x.trim()).at(-1) ?? '')) {
      // «20 mil»: la cifra ya venía en dígitos.
      while (!out.at(-1).trim()) out.pop()
      total = Number(out.pop()) * 1000
      activo = true
    } else if (limpio === 'mil') {
      total += (cur || 1) * 1000
      cur = 0
      activo = true
    } else if (limpio === 'y' && activo && (sig(i) ?? '').replace(/[.,;:!?]+$/, '') in NUM) {
      continue
    } else {
      cerrar()
      out.push(w)
      continue
    }
    if (cola) {
      cerrar()
      out.pop()
      out.push(cola, ' ')
    }
  }
  cerrar()
  return out.join('').replace(/\s+/g, ' ').trim()
}

const valor = (s, mil) => {
  const v = /^\d{1,3}([.,]\d{3})+$/.test(s) ? Number(s.replace(/[.,]/g, '')) : Number(s.replace(',', '.'))
  return mil ? v * 1000 : v
}

/** Extrae cifras y las clasifica por las palabras que las rodean. */
export function extraerDatos(texto) {
  const t = palabrasANumeros(normalizar(texto))
  const d = {}
  const sueltos = []
  const re = /\$?\s?(\d{1,3}(?:[.,]\d{3})+|\d+(?:[.,]\d{1,2})?)(\s?(?:mil|k)\b)?/g
  let m
  while ((m = re.exec(t))) {
    const n = valor(m[1], !!m[2])
    const antes = t.slice(Math.max(0, m.index - 34), m.index)
    const despues = t.slice(m.index + m[0].length, m.index + m[0].length + 30)
    if (/^\s*(mes|meses)\b/.test(despues)) d.plazo = n
    else if (/^\s*(ano|anos)\b/.test(despues)) d.plazo = n * 12
    else if (/^\s*dias?\b/.test(despues)) d.dias = n
    else if (/^\s*(dolares\s*)?(de |como |para la |para )?(entrada|ahorrad|inicial|cuota inicial)/.test(despues) || /(entrada|abono inicial)( es)?( de)?\s*$/.test(antes)) d.entrada = n
    else if (/(cuota|pagar|pago|mensual(es)?|maximo|menos de|hasta|aportar|aporte|ahorrar|depositar)( de| unos| como)?\s*$/.test(antes) || /^\s*(dolares\s*)?(mensual|al mes|por mes|cada mes)/.test(despues)) d.presupuesto = n
    else if (n >= 100 && d.monto == null) d.monto = n
    else sueltos.push(n)
    if (!/^\s*(mes|meses|ano|anos|dias?)\b/.test(despues)) d.numero ??= n
    if (m[0].trim().startsWith('$')) d.dinero ??= n
  }
  if (d.numero == null && sueltos.length) d.numero = sueltos[0]
  if (/(sin|no tengo|no cuento con) (una )?entrada/.test(t)) d.entrada = 0
  return d
}

const INTENTOS_PRODUCTO = [
  [/(asegurar|un seguro|el seguro|seguro (de|para|del)|seguros)/, 'seguro'],
  [/\b(casas?|departamentos?|depa|vivienda|terreno|inmueble|inmobiliario|hipotecario)\b/, 'cred-inmobiliario'],
  [/\b(carros?|autos?|automovil|vehiculos?|vehicular|camioneta|kia|suv|camion)\b/, 'cred-vehicular'],
  [/\b(negocio|emprendimiento|panaderia|local|taller|horno|mercaderia|maquinaria|microcredito)\b/, 'micro-minorista'],
  [/\b(computadora|laptop|portatil)\b/, 'cred-pc'],
  [/\b(solar|paneles|ecologico)\b/, 'cred-ecologico'],
  [/(invertir|inversion|plazo fijo|poliza|cuanto (podria|puedo) ganar|no voy a (utilizar|usar|necesitar)|rendimiento)/, 'inv-dpf'],
  [/(ahorrar|\bahorro\b|plan de ahorro|cuenta de ahorro)/, 'ahorro'],
]

/** Interpreta un mensaje libre del socio. Nunca completa lo que no reconoce. */
export function interpretar(texto, ctx = {}) {
  const t = normalizar(texto)
  const c = { datos: extraerDatos(texto) }
  for (const [re, id] of INTENTOS_PRODUCTO) {
    if (!re.test(t)) continue
    if (id === 'seguro') {
      c.seguro = /(casa|hogar|vivienda|departamento)/.test(t) ? 'seg-hogar' : /(carro|auto|vehiculo)/.test(t) ? 'seg-vehicular' : /vida/.test(t) ? 'seg-vida' : /(salud|medic)/.test(t) ? 'seg-salud' : producto(ctx.productoId)?.cruzada?.startsWith('seg-') ? producto(ctx.productoId).cruzada : 'seg-vida'
    } else if (id === 'ahorro') {
      c.producto = /(escolar|colegio|escuela|hij[oa]|clases|utiles)/.test(t) ? 'aho-escolar' : /navidad|diciembre/.test(t) ? 'aho-navidad' : /(jubil|retiro)/.test(t) ? 'aho-jubilacion' : /\bnin[oa]s?\b/.test(t) ? 'aho-buhito' : 'aho-ideal'
    } else if (id === 'cred-vehicular' && /(negocio|trabajo|reparto|productivo)/.test(t)) c.producto = 'cred-vehicular-productivo'
    else c.producto = id
    break
  }
  if (/(no (quiero |deseo )?recibir|no me (escriban|envien)|dejen de (escribir|enviar)|dar(me)? de baja|no mas (mensajes|promociones))/.test(t)) c.intento = 'baja'
  else if (/(ya no me interesa|no me interesa|no,? gracias|no por ahora|ahora no|en otro momento)/.test(t)) c.intento = 'desinteres'
  else if (/(hablar con (una persona|un asesor|una asesora|alguien|un humano)|que me (llamen|contacten)|un asesor|una persona real)/.test(t)) c.intento = 'asesor'
  else if (/(clave|contrasena|\bpin\b|codigo de (seguridad|verificacion)|\botp\b|numero de (cuenta|tarjeta|cedula)|mi cedula es)/.test(t)) c.intento = 'sensible'
  else if (/(requisit|documentos|papeles|que necesito)/.test(t)) c.intento = 'requisitos'
  else if (/(compar|opciones|alternativas)/.test(t)) c.intento = 'comparar'
  else if (/(descargar|pdf|enviame la simulacion)/.test(t)) c.intento = 'descargar'
  else if (/(un ejemplo|con un ejemplo|ejemplo)/.test(t)) c.intento = 'ejemplo'
  else if (/^(si|claro|de acuerdo|dale|ok|okay|autorizo|acepto|por favor|listo|bueno|me interesa)\b/.test(t)) c.intento = 'si'
  else if (/^no\b/.test(t)) c.intento = 'no'
  else if (/^(hola|buenos dias|buenas)/.test(t)) c.intento = 'saludo'
  return c
}

/* ───────── Estado ───────── */
const hora = (e) => {
  const min = 14 + e.mensajes.length
  return `${String(10 + Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`
}

/** Abre una conversación. Con `campana` empieza con el mensaje promocional personalizado. */
export function iniciar({ id, socio, productoId = null, campana = null, sugerencia = null }) {
  const e = { id, socio: { n: socio.n, nombre: socio.nombre, apellido: socio.apellido }, campanaId: campana?.id ?? null, productoId, datos: {}, sim: null, guardadas: [], espera: null, pide: null, autorizacion: null, oportunidad: null, cotizaciones: [], baja: false, sinInteres: false, cruzadaOfrecida: false, mensajes: [], acciones: [], dia: 0, sugerencia }
  if (campana) {
    e.mensajes.push({ de: 'agente', tipo: 'campana', img: campana.img, titular: campana.titular, texto: personalizar(campana.mensaje, socio), botones: campana.respuestas.map((r) => ({ id: /no recibir/i.test(r) ? 'baja' : /otros/i.test(r) ? 'otros' : /asesor/i.test(r) ? 'asesor' : 'empezar', texto: r })), hora: '10:14' })
    e.acciones.push({ rol: 'Agente de campañas', texto: `Envió la campaña personalizada a ${socio.nombre}.`, tras: 0 })
  }
  return e
}

const BOTONES_MENU = [
  { id: 'prod:cred-vehicular', texto: 'Crédito vehicular' },
  { id: 'prod:cred-inmobiliario', texto: 'Crédito para vivienda' },
  { id: 'prod:micro-minorista', texto: 'Microcrédito' },
  { id: 'prod:aho-ideal', texto: 'Ahorros' },
  { id: 'prod:inv-dpf', texto: 'Plazo fijo' },
  { id: 'prod:seg-vida', texto: 'Seguros' },
]
const BOTONES_SIM = [
  { id: 'solicitud', texto: 'Iniciar solicitud' },
  { id: 'modificar', texto: 'Modificar simulación' },
  { id: 'asesor', texto: 'Hablar con un asesor' },
  { id: 'requisitos', texto: 'Ver requisitos' },
  { id: 'descargar', texto: 'Descargar simulación (PDF)' },
]
const nombreCorto = (p) => p.nombre.toLowerCase()
const meses = (n) => (n % 12 === 0 && n >= 60 ? `${n} meses (${n / 12} años)` : `${n} meses`)

/** Avanza la conversación con un texto libre (`{ texto }`) o un botón (`{ boton, texto }`). */
export function avanzar(estado, entrada) {
  const e = { ...estado, datos: { ...estado.datos }, mensajes: [...estado.mensajes], acciones: [...estado.acciones], guardadas: [...estado.guardadas], cotizaciones: [...estado.cotizaciones] }
  const nombre = e.socio.nombre.split(' ')[0]
  const di = (texto, extra = {}) => e.mensajes.push({ de: 'agente', tipo: 'texto', texto, hora: hora(e), ...extra })
  const accion = (rol, texto, extra = {}) => e.acciones.push({ rol, texto, tras: e.mensajes.length, ...extra })
  e.mensajes.push({ de: 'socio', tipo: entrada.voz ? 'voz' : 'texto', texto: entrada.texto, hora: hora(e), ...(entrada.voz ? { duracion: entrada.voz } : {}) })
  e.sugerencia = null
  if (e.baja) {
    di('Tu número ya no recibe promociones de la Cooperativa. Si necesitas ayuda, puedes escribir a nuestros canales de atención.')
    return e
  }

  let c
  if (entrada.boton) {
    const [k, v] = entrada.boton.split(':')
    c = { datos: {} }
    if (k === 'prod') c.producto = v
    else if (k === 'plazo') c.datos.plazo = Number(v)
    else if (k === 'dias') c.datos.dias = Number(v)
    else if (k === 'aporte') c.datos.presupuesto = Number(v)
    else if (k === 'entrada') c.datos.entrada = Number(v)
    else if (k === 'aut') c.intento = v
    else if (k === 'cruzada') c.intento = v
    else if (k === 'faq') c.faq = Number(v)
    else c.intento = k
  } else c = interpretar(entrada.texto, e)

  /* Cierres y seguridad: siempre primero. */
  if (c.intento === 'baja') {
    e.baja = true
    e.espera = null
    di(`Entendido, ${nombre}. No volverás a recibir promociones de la Cooperativa por este medio. Gracias por avisarnos.`)
    accion('Agente de atención', 'Registró la baja: el socio no recibirá más promociones.', { crm: true })
    return e
  }
  if (c.intento === 'sensible') {
    di('Por tu seguridad, no compartas claves, códigos, números de cuenta ni documentos por este chat. La Cooperativa nunca te los pedirá por WhatsApp. Si un trámite requiere documentos, el asesor te indicará un canal seguro.')
    accion('Agente de atención', 'Detuvo el envío de datos sensibles y recordó el canal seguro.')
    return e
  }
  if (c.intento === 'desinteres' && !e.espera) {
    e.sinInteres = true
    di(`De acuerdo, ${nombre}. Gracias por tu tiempo. Si más adelante quieres retomar la consulta, aquí estaremos.`, { botones: [{ id: 'baja', texto: 'No recibir promociones' }] })
    accion('Agente comercial', 'Cerró la conversación sin interés. No se programa seguimiento.', { crm: true })
    return e
  }

  /* Cotizador de PoliMarket: el socio ya eligió su vehículo, así que recibe la cotización de inmediato. */
  if (c.intento === 'cotizar') {
    e.espera = null
    e.pendiente = null
    const q = registrarCotizacion(e, producto('seg-vehicular'), entrada.vehiculo)
    accion('Agente comercial', 'Preparó la cotización referencial del seguro vehicular.', { crm: true, campos: [['Referencia', q.ref]] })
    return entregarCotizacion(e, q, `Listo, ${nombre}. Preparé la cotización referencial del seguro para tu ${nombreVehiculo(entrada.vehiculo)}.`, di)
  }

  /* Respuestas a una pregunta pendiente del agente. */
  if (e.espera === 'autorizacion' && (c.intento === 'si' || c.intento === 'no' || c.intento === 'desinteres')) {
    e.espera = null
    if (c.intento === 'si') return autorizar(e, nombre, di, accion)
    e.autorizacion = 'no'
    di('De acuerdo, no compartiré tu información con ningún asesor. Tu simulación queda disponible en este chat por si deseas retomarla.')
    accion('Agente comercial', 'El socio no autorizó el contacto. No se creó ninguna oportunidad.')
    return e
  }
  if (e.espera === 'cruzada' && (c.intento === 'si' || c.intento === 'no' || c.intento === 'desinteres')) {
    e.espera = null
    const x = producto(e.pendiente)
    e.pendiente = null
    if (c.intento !== 'si') {
      di('Perfecto, no hay problema. Es totalmente opcional.')
      return e
    }
    if (x.flujo === 'seguro') return cotizar(e, x, nombre, di, accion)
    c = { producto: x.id, datos: {} }
  }
  if (e.espera === 'cotizacion' && (c.intento === 'si' || c.intento === 'no' || c.intento === 'desinteres')) {
    e.espera = null
    const x = producto(e.pendiente)
    e.pendiente = null
    if (c.intento === 'si') return cotizar(e, x, nombre, di, accion)
    di('De acuerdo, no compartiré tus datos. Si cambias de opinión, solo dímelo.')
    return e
  }

  /* Seguro mencionado dentro de otra conversación: es un servicio aparte y opcional. */
  if (c.seguro && (e.productoId == null || producto(e.productoId).flujo !== 'seguro' || c.seguro !== e.productoId)) {
    if (e.productoId == null) c.producto = c.seguro
    else return ofrecerSeguro(e, producto(c.seguro), di, accion)
  }

  /* Cambio de producto: se conserva la simulación anterior. */
  if (c.producto && c.producto !== e.productoId) {
    const anterior = e.productoId && producto(e.productoId)
    const nuevo = producto(c.producto)
    if (anterior && e.sim) {
      e.guardadas.push({ productoId: anterior.id, sim: e.sim, datos: e.datos })
      di(`Claro, ${nombre}. Guardé tu simulación de ${nombreCorto(anterior)} para que no se pierda y pasamos a ${nombreCorto(nuevo)}.`)
      accion('Agente comercial', `Reconoció el cambio de interés: de ${nombreCorto(anterior)} a ${nombreCorto(nuevo)}. Conservó la simulación anterior.`)
    } else accion('Agente de atención', `Identificó interés en ${nombreCorto(nuevo)}.`)
    e.productoId = nuevo.id
    e.datos = {}
    e.sim = null
    e.pide = null
    e.espera = null
    e.presentado = false
  }
  if (c.intento === 'otros' || (!e.productoId && !c.producto)) {
    if (c.intento === 'asesor') return pedirAutorizacion(e, 'asesor', di, accion)
    const saludo = c.intento === 'saludo' || c.intento === 'otros' || c.intento === 'si'
    di(saludo ? `Con gusto, ${nombre}. ¿Sobre qué te gustaría conocer?` : 'No logré entender tu mensaje y prefiero no darte una respuesta equivocada. Puedo ayudarte con estas opciones:', { botones: BOTONES_MENU })
    if (!saludo) accion('Agente de atención', 'No pudo interpretar el mensaje: ofreció opciones en lugar de suponer.')
    return e
  }

  const p = producto(e.productoId)
  if (c.intento === 'manana' || c.intento === 'tarde') {
    di(`Perfecto, ${nombre}. Le indicaré al asesor que prefieres que te contacte en la ${c.intento === 'manana' ? 'mañana' : 'tarde'}.`)
    accion('Agente de seguimiento', 'Anotó la franja de contacto preferida en la oportunidad.', { crm: true })
    return e
  }
  /* «PDF» o «mi cotización»: se entrega el último documento preparado, sin volver a ofrecer el seguro. */
  const pideDocumento = c.intento === 'descargar' || c.intento === 'verCotizacion' || (!entrada.boton && /(cotizacion|proforma)/.test(normalizar(entrada.texto)))
  if (pideDocumento && entrada.boton !== 'descargar') {
    const previo = e.mensajes.findLast((m) => m.sim || m.cotizacion || (m.ref && e.cotizaciones.some((q) => q.ref === m.ref)))
    const q = e.cotizaciones.at(-1)
    if (q && tieneCotizacion(q.productoId) && (c.intento === 'verCotizacion' || !previo?.sim)) {
      accion('Agente comercial', 'Reenvió la cotización en PDF.')
      return entregarCotizacion(e, q, `Claro, ${nombre}. Aquí tienes tu cotización en PDF.`, di)
    }
    if (p.flujo === 'seguro') {
      e.espera = 'cotizacion'
      e.pendiente = p.id
      di(`Todavía no he preparado tu cotización del ${nombreCorto(p)}. ¿Me autorizas a compartir tus datos de contacto${p.proveedor ? ` con ${p.proveedor}` : ''} para prepararla y enviártela en PDF?`, { botones: BOTONES_COTIZAR })
      return e
    }
  }
  const vacio = !c.producto && !c.seguro && c.faq == null && (!c.intento || c.intento === 'no') && Object.keys(c.datos).length === 0
  if (vacio) {
    di('No logré entender tu mensaje y prefiero no darte una respuesta equivocada. ¿Cómo deseas continuar?', { botones: [...(e.sim ? [{ id: 'modificar', texto: 'Modificar simulación' }] : []), { id: 'asesor', texto: 'Hablar con un asesor' }, { id: 'otros', texto: 'Conocer otros productos' }] })
    accion('Agente de atención', 'No pudo interpretar el mensaje: ofreció opciones en lugar de suponer.')
    return e
  }
  if (c.intento === 'asesor' || c.intento === 'solicitud') return pedirAutorizacion(e, c.intento, di, accion)
  if (c.intento === 'requisitos') {
    di(`Los requisitos de ${nombreCorto(p)} no están publicados en el tarifario, así que prefiero no darte una lista incompleta. Un asesor puede confirmártelos. Por tu seguridad, no envíes documentos por este chat: si hacen falta, se entregan por un canal seguro.`, { botones: [{ id: 'asesor', texto: 'Hablar con un asesor' }] })
    accion('Agente de atención', 'Explicó que los requisitos los confirma un asesor y que los documentos van por canal seguro.')
    return e
  }
  if (c.intento === 'descargar' && e.sim) {
    di('Aquí tienes tu simulación ilustrativa en PDF.', { tipo: 'doc', archivo: `Simulación · ${p.nombre}.pdf`, botones: [{ id: 'asesor', texto: 'Hablar con un asesor' }, { id: 'otros', texto: 'Conocer otros productos' }] })
    accion('Agente de simulaciones', 'Preparó el documento de la simulación.')
    return e
  }
  if (c.intento === 'modificar') {
    e.pide = null
    di(p.flujo === 'credito' ? `Claro. Dime qué deseas cambiar: ${p.activo ? 'el precio, la entrada, ' : 'el monto, '}el plazo o la cuota mensual que prefieres. Por ejemplo: «${p.activo ? 'tengo $7.000 de entrada' : 'necesito $3.000'}» o «mejor a 48 meses».` : 'Claro. Dime el nuevo valor y recalculo.')
    return e
  }
  if (c.faq != null && p.faq[c.faq]) {
    di(p.faq[c.faq][1], { botones: botonesInfo(p) })
    return e
  }

  if (p.flujo === 'credito') return flujoCredito(e, p, c, nombre, di, accion)
  if (p.flujo === 'ahorro') return flujoAhorro(e, p, c, nombre, di, accion)
  if (p.flujo === 'inversion') return flujoInversion(e, p, c, nombre, di, accion)
  if (p.flujo === 'seguro') {
    const q = !c.producto && e.cotizaciones.findLast((x) => x.productoId === p.id)
    if (!q) return ofrecerSeguro(e, p, di, accion)
    di(`Tu solicitud de cotización del ${nombreCorto(p)} ya está registrada con la referencia ${q.ref}. ¿Qué deseas hacer?`, { botones: [...(tieneCotizacion(p.id) ? [{ id: 'verCotizacion', texto: 'Ver cotización (PDF)' }] : []), ...BOTONES_TRAS_COTIZAR] })
    return e
  }
  return flujoInfo(e, p, c, nombre, di, accion)
}

const botonesInfo = (p) => [...p.faq.slice(0, 2).map((f, i) => ({ id: `faq:${i}`, texto: f[0] })), ...(p.asesor ? [{ id: 'asesor', texto: 'Hablar con un asesor' }] : []), { id: 'otros', texto: 'Conocer otros productos' }]

function flujoInfo(e, p, c, nombre, di, accion) {
  if (e.presentado && !c.producto && c.intento !== 'empezar' && c.intento !== 'si') {
    di(`Sobre ${nombreCorto(p)} solo puedo compartirte la información publicada. Para cualquier otro detalle, lo mejor es que te atienda un asesor.`, { botones: botonesInfo(p) })
    accion('Agente de atención', 'No encontró el dato en la información publicada: ofreció derivar a un asesor.')
    return e
  }
  e.presentado = true
  const cond = p.condiciones.length ? ` Condiciones publicadas: ${p.condiciones.map(([k, v]) => `${k.toLowerCase()}: ${v}`).join('; ')}.` : ''
  di(`Te cuento sobre ${p.nombre}, ${nombre}. ${p.util}${cond}${p.aviso ? ` ${p.aviso}` : ''}`, { tipo: 'producto', productoId: p.id, botones: botonesInfo(p) })
  accion('Agente de atención', `Respondió con la información publicada de ${nombreCorto(p)}.`)
  return e
}

function flujoCredito(e, p, c, nombre, di, accion) {
  const d = e.datos
  const antes = { ...d }
  const n = c.datos
  // Un número suelto responde a lo último que preguntó el agente.
  if (e.pide && n.numero != null && n[e.pide === 'aporte' ? 'presupuesto' : e.pide] == null && Object.keys(n).filter((k) => k !== 'numero' && k !== 'monto').length === 0) {
    if (e.pide === 'plazo') n.plazo = n.numero <= 10 ? n.numero * 12 : n.numero
    else n[e.pide] = n.numero
    if (e.pide !== 'monto' && e.pide !== 'precio') delete n.monto
  }
  if (p.activo) {
    if (n.monto != null) d.precio = n.monto
    if (n.entrada != null) d.entrada = n.entrada
    if (n.precio != null) d.precio = n.precio
  } else if (n.monto != null) d.monto = n.monto
  if (n.presupuesto != null) {
    d.presupuesto = n.presupuesto
    if (n.plazo == null) d.plazo = null
  }
  if (n.plazo != null) d.plazo = n.plazo
  const tasa = p.tasa ?? simularInversion({ monto: 5000, dias: 181 }).tasa + p.margenDpf
  const tope = p.activo === 'inmueble' ? 300 : 96
  // «Calcular con un ejemplo»: muestra el cálculo completo con valores de referencia y sigue el flujo.
  const ejemplo = c.intento === 'ejemplo'
  if (ejemplo) {
    const ej = p.activo === 'inmueble' ? { precio: 80000, entrada: 20000, plazo: 180 } : p.activo ? { precio: 20000, entrada: 5000, plazo: 60 } : { monto: 5000, plazo: 24 }
    if (p.activo) {
      d.precio = ej.precio
      d.entrada = ej.entrada
    } else d.monto = ej.monto
    d.plazo = p.plazos.includes(ej.plazo) ? ej.plazo : Math.max(...p.plazos.filter((m) => m <= ej.plazo), Math.min(...p.plazos))
    d.presupuesto = null
  }

  let pre = ''
  if (!e.presentado) {
    e.presentado = true
    if (!e.mensajes.some((m) => m.tipo === 'campana')) pre = `${p.familia === 'Negocios' && !p.activo ? 'Para tu negocio contamos con el microcrédito' : `Contamos con el ${nombreCorto(p)}`}, con ${p.tasa != null ? `una tasa nominal anual referencial del ${pct(p.tasa)}` : `una tasa de ${p.tasaTexto}`} (tarifario de ${VIGENCIA.periodo}).${p.id.startsWith('micro-') ? ' La modalidad que corresponde la define el asesor según tu negocio.' : ''} `
  }
  const diBase = di
  di = (t, x) => {
    diBase(pre + t, x)
    pre = ''
  }
  const cambioMonto = (p.activo && ((n.monto != null && n.monto !== antes.precio) || (n.entrada != null && n.entrada !== antes.entrada))) || (!p.activo && n.monto != null && n.monto !== antes.monto)
  if (cambioMonto && d.presupuesto != null && n.plazo == null && d.plazo != null) d.plazo = null
  const financiado = p.activo ? (d.precio != null && d.entrada != null ? d.precio - d.entrada : null) : d.monto ?? null
  if (p.activo && d.precio == null) {
    e.pide = 'precio'
    di(`Para calcular tu cuota necesito dos datos: ¿cuál es el precio aproximado del ${p.activo} y con cuánto cuentas de entrada? Si prefieres, te muestro primero un ejemplo.`, { botones: [{ id: 'ejemplo', texto: 'Calcular la cuota con un ejemplo' }] })
    return e
  }
  if (p.activo && d.entrada == null) {
    e.pide = 'entrada'
    di(`Anotado: ${p.activo} de ${usd(d.precio)}. ¿Con cuánto cuentas de entrada? Si no tienes, escribe 0.`)
    accion('Agente comercial', `Registró el precio del ${p.activo}.`, { campos: [[`Precio del ${p.activo}`, usd(d.precio)]] })
    return e
  }
  if (!p.activo && d.monto == null) {
    e.pide = 'monto'
    di('¿Qué monto necesitas financiar? Si prefieres, te muestro primero un ejemplo.', { botones: [{ id: 'ejemplo', texto: 'Calcular la cuota con un ejemplo' }] })
    return e
  }
  if (!(financiado > 0)) {
    d.entrada = antes.entrada ?? null
    e.pide = 'entrada'
    di(`La entrada no puede ser igual o mayor que el precio del ${p.activo} (${usd(d.precio)}). ¿Me confirmas el valor de la entrada?`)
    return e
  }
  const campos = p.activo
    ? [
        [`Precio del ${p.activo}`, usd(d.precio)],
        ['Entrada', usd(d.entrada)],
        ['Monto a financiar', usd(financiado)],
      ]
    : [['Monto a financiar', usd(financiado)]]
  if (cambioMonto) accion('Agente comercial', antes.precio == null && antes.monto == null ? 'Calculó el monto que necesita financiar.' : 'Actualizó los datos y recalculó el monto a financiar.', { campos })

  if (c.intento === 'comparar') {
    const filas = compararPlazos({ monto: financiado, tasa, plazos: p.plazos })
    e.pide = 'plazo'
    di(`Estas son las opciones para financiar ${usd(financiado)} con la tasa referencial del ${pct(tasa)}:`, {
      tipo: 'comparacion',
      filas: filas.map((f) => ({ etiqueta: meses(f.meses), cuota: f.cuota, interes: f.interesTotal, total: f.totalPagar })),
      nota: 'Plazos ilustrativos. No incluye seguros, impuestos ni otros cargos.',
      botones: p.plazos.map((m) => ({ id: `plazo:${m}`, texto: `${m} meses` })),
    })
    accion('Agente de simulaciones', `Comparó ${p.plazos.length} alternativas de pago.`)
    return e
  }
  if (d.plazo != null && !(d.plazo >= 3 && d.plazo <= tope)) {
    d.plazo = antes.plazo ?? null
    e.pide = 'plazo'
    di(`Ese plazo está fuera de lo que puedo simular (de 3 a ${tope} meses). ¿Qué plazo prefieres?`, { botones: p.plazos.map((m) => ({ id: `plazo:${m}`, texto: `${m} meses` })) })
    return e
  }
  let intro = null
  if (d.plazo == null && d.presupuesto != null) {
    const cabe = plazoParaPresupuesto({ monto: financiado, tasa, plazos: p.plazos, presupuesto: d.presupuesto })
    const largo = Math.max(...p.plazos)
    if (cabe == null) {
      const cuotaLarga = cuotaFrancesa(financiado, tasa, largo)
      const maximo = Math.floor(montoParaCuota(d.presupuesto, tasa, largo) / 100) * 100
      const botones = [{ id: `plazo:${largo}`, texto: `Ver ${largo} meses` }, { id: 'asesor', texto: 'Hablar con un asesor' }]
      let sugerencia = ''
      if (p.activo && maximo > 0 && d.precio - maximo < d.precio) {
        const nuevaEntrada = d.precio - maximo
        sugerencia = ` Para llegar a ${usd(d.presupuesto)} en ${largo} meses tendrías que financiar hasta ${usd(maximo)}, es decir, una entrada de unos ${usd(nuevaEntrada)}.`
        botones.unshift({ id: `entrada:${nuevaEntrada}`, texto: `Probar con ${usd(nuevaEntrada)} de entrada` })
      }
      e.pide = 'plazo'
      di(`Con ${usd(d.presupuesto)} al mes, ninguna de las opciones ilustrativas (${p.plazos.join(', ')} meses) alcanza: la más baja es ${usd(cuotaLarga, 2)} a ${largo} meses.${sugerencia}`, { botones })
      accion('Agente de simulaciones', 'Evaluó el presupuesto mensual: ninguna alternativa cabe y propuso cómo ajustarla.')
      return e
    }
    d.plazo = cabe
    const anterior = [...p.plazos].sort((a, b) => a - b).filter((m) => m < cabe).pop()
    intro = `Con un presupuesto de ${usd(d.presupuesto)} al mes, la opción que se ajusta es ${cabe} meses: cuota estimada de ${usd(cuotaFrancesa(financiado, tasa, cabe), 2)}.${anterior ? ` A ${anterior} meses la cuota sería de ${usd(cuotaFrancesa(financiado, tasa, anterior), 2)}, por encima de tu presupuesto.` : ''}`
    accion('Agente de simulaciones', `Evaluó las alternativas frente al presupuesto de ${usd(d.presupuesto)} al mes.`)
  }
  if (d.plazo == null) {
    e.pide = 'plazo'
    di(`Perfecto, ${nombre}. Necesitarías financiar ${usd(financiado)}. ¿En cuánto tiempo te gustaría pagarlo?`, { botones: [...p.plazos.map((m) => ({ id: `plazo:${m}`, texto: `${m} meses` })), { id: 'comparar', texto: 'Comparar opciones' }] })
    return e
  }
  e.pide = null
  const s = simularCredito({ monto: financiado, tasa, meses: d.plazo })
  e.sim = { tipo: 'credito', productoId: p.id, precio: d.precio ?? null, entrada: d.entrada ?? null, financiado, meses: d.plazo, tasa, cuota: s.cuota, interesTotal: s.interesTotal, totalPagar: s.totalPagar, presupuesto: d.presupuesto ?? null }
  const excede = d.presupuesto != null && s.cuota > d.presupuesto + 0.005
  if (ejemplo) {
    const base = p.activo ? `un ${p.activo} de ${usd(d.precio)} con ${usd(d.entrada)} de entrada` : `un crédito de ${usd(financiado)}`
    di(`Te muestro un ejemplo, ${nombre}: ${base}, a ${d.plazo} meses. Si tu caso es distinto, escríbeme tus valores y lo recalculo.`, {
      tipo: 'sim',
      sim: e.sim,
      botones: [{ id: 'modificar', texto: 'Calcular con mis datos' }, { id: 'comparar', texto: 'Comparar plazos' }, { id: 'solicitud', texto: 'Iniciar solicitud' }, { id: 'descargar', texto: 'Descargar simulación (PDF)' }],
    })
    accion('Agente de simulaciones', 'Mostró un ejemplo de cálculo de la cuota con valores de referencia.', { campos: [...campos, ['Plazo', `${d.plazo} meses`], ['Cuota estimada', usd(s.cuota, 2)]] })
    return e
  }
  di(intro ?? (excede ? `A ${d.plazo} meses la cuota estimada es de ${usd(s.cuota, 2)}, por encima de los ${usd(d.presupuesto)} que mencionaste.` : `Listo, ${nombre}. Esta es tu simulación ilustrativa a ${d.plazo} meses:`), { tipo: 'sim', sim: e.sim, botones: BOTONES_SIM })
  accion('Agente de simulaciones', 'Preparó una simulación personalizada.', { campos: [...campos, ['Plazo', `${d.plazo} meses`], ['Cuota estimada', usd(s.cuota, 2)]] })
  return e
}

function flujoAhorro(e, p, c, nombre, di, accion) {
  const d = e.datos
  const n = c.datos
  const aporte = n.presupuesto ?? (e.pide === 'aporte' ? n.numero ?? n.monto : null)
  if (aporte != null) d.aporte = aporte
  if (n.plazo != null && !p.plazo) d.plazo = n.plazo
  const opciones = [...new Set([p.aporteMin ?? 10, 25, 50, 100].filter((x) => x >= (p.aporteMin ?? 0)))].slice(0, 4)
  const botonesAporte = opciones.map((x) => ({ id: `aporte:${x}`, texto: `${usd(x, Number.isInteger(x) ? 0 : 2)} al mes` }))
  if (!e.presentado) {
    e.presentado = true
    if (d.aporte == null) {
      e.pide = 'aporte'
      di(`Buena decisión, ${nombre}. ${p.nombre} paga una tasa referencial ${p.tablaVista ? `según tu saldo (${p.tasaTexto.toLowerCase()})` : `del ${pct(p.tasa)} anual`}${p.plazo ? ` a ${p.plazo} meses` : ''}.${p.apertura != null ? ` Abres con ${usd(p.apertura)}${p.aporteMin ? ` y aportas desde ${usd(p.aporteMin, Number.isInteger(p.aporteMin) ? 0 : 2)} al mes` : ''}.` : ''} ¿Cuánto te gustaría aportar cada mes?`, { tipo: 'producto', productoId: p.id, botones: botonesAporte })
      accion('Agente comercial', `Presentó ${p.nombre} con sus condiciones publicadas.`)
      return e
    }
  }
  if (d.aporte == null) {
    e.pide = 'aporte'
    di('¿Cuánto te gustaría aportar cada mes?', { botones: botonesAporte })
    return e
  }
  if (p.aporteMin && d.aporte < p.aporteMin) {
    const min = p.aporteMin
    d.aporte = null
    e.pide = 'aporte'
    di(`${p.nombre} requiere un aporte mínimo de ${usd(min, Number.isInteger(min) ? 0 : 2)} al mes. ¿Con qué valor deseas simular?`, { botones: botonesAporte })
    return e
  }
  e.pide = 'aporte'
  const primera = !(e.sim?.tipo === 'ahorro' && e.sim.productoId === p.id)
  const mesesPlan = p.plazo ?? d.plazo ?? 12
  const s = simularAhorro({ inicial: p.apertura ?? 0, aporte: d.aporte, meses: mesesPlan, tasa: p.tablaVista ? tasaVista : p.tasa })
  e.sim = { tipo: 'ahorro', productoId: p.id, inicial: p.apertura ?? 0, aporte: d.aporte, meses: mesesPlan, tasa: p.tablaVista ? null : p.tasa, aportado: s.aportado, interes: s.interes, saldoFinal: s.saldoFinal }
  di(`Aportando ${usd(d.aporte, Number.isInteger(d.aporte) ? 0 : 2)} al mes durante ${mesesPlan} meses${p.plazo ? '' : ' (plazo ilustrativo)'} reunirías aproximadamente ${usd(s.saldoFinal, 2)}.`, {
    tipo: 'sim',
    sim: e.sim,
    botones: [...(primera ? botonesAporte.filter((b) => b.id !== `aporte:${d.aporte}`).slice(0, 2) : []), { id: 'descargar', texto: 'Descargar simulación (PDF)' }, { id: 'asesor', texto: 'Hablar con un asesor' }, ...(primera ? [] : [{ id: 'otros', texto: 'Conocer otros productos' }])],
  })
  accion('Agente de simulaciones', 'Calculó el saldo estimado del plan de ahorro.', { campos: [['Aporte mensual', usd(d.aporte, 2)], ['Plazo', `${mesesPlan} meses`], ['Saldo estimado', usd(s.saldoFinal, 2)]] })
  ofrecerCruzada(e, p, di)
  return e
}

function flujoInversion(e, p, c, nombre, di, accion) {
  const d = e.datos
  const n = c.datos
  if (n.monto != null) d.monto = n.monto
  else if (n.dinero != null) d.monto = n.dinero
  else if (e.pide === 'monto' && n.numero != null) d.monto = n.numero
  if (n.dias != null) d.dias = n.dias
  else if (n.plazo != null) d.dias = n.plazo * 30
  else if (e.pide === 'dias' && n.numero != null && n.dinero == null) d.dias = n.numero
  e.presentado = true
  const botonesDias = [91, 181, 361].map((x) => ({ id: `dias:${x}`, texto: `${x} días` }))
  if (d.monto == null) {
    e.pide = 'monto'
    di(`Con gusto, ${nombre}. En el depósito a plazo fijo la tasa depende del monto y del plazo; se invierte desde $${DPF.minimo} y ${DPF.plazoMinimo} días. ¿Cuánto te gustaría invertir?`, { tipo: 'producto', productoId: p.id })
    return e
  }
  if (d.dias == null) {
    e.pide = 'dias'
    di(`Anotado: ${usd(d.monto)}. ¿Por cuánto tiempo deseas invertirlo?`, { botones: botonesDias })
    accion('Agente comercial', 'Registró el monto a invertir.', { campos: [['Monto a invertir', usd(d.monto)]] })
    return e
  }
  if (c.intento === 'comparar') {
    // Una sola comparación de los plazos publicados: no vuelve a ofrecer los mismos botones.
    e.pide = null
    const filas = DPF.plazos.filter((x) => [91, 181, 361].includes(x) || x === d.dias).map((x) => ({ x, s: simularInversion({ monto: d.monto, dias: x }) })).filter((f) => f.s)
    di(`Así rinden ${usd(d.monto)} según el plazo:`, {
      tipo: 'comparacion',
      columnas: ['Tasa', 'Interés'],
      filas: filas.map((f) => ({ etiqueta: `${f.x} días`, texto1: pct(f.s.tasa), texto2: usd(f.s.interes, 2) })),
      nota: 'Tasas referenciales del tarifario vigente. Interés bruto, antes de impuestos.',
      botones: [{ id: 'asesor', texto: 'Hablar con un asesor' }, { id: 'descargar', texto: 'Descargar simulación (PDF)' }, { id: 'otros', texto: 'Conocer otros productos' }],
    })
    accion('Agente de simulaciones', 'Comparó los plazos publicados del depósito a plazo fijo.')
    return e
  }
  const s = simularInversion(d)
  if (!s) {
    const cual = d.monto < DPF.minimo ? 'monto' : 'dias'
    d[cual] = null
    e.pide = cual
    di(`No tengo una tasa publicada para ese caso: el depósito a plazo fijo parte de $${DPF.minimo} y ${DPF.plazoMinimo} días. ¿Me indicas otro ${cual === 'monto' ? 'monto' : 'plazo'}?`, cual === 'dias' ? { botones: botonesDias } : {})
    accion('Agente de simulaciones', 'No encontró una tasa publicada para ese caso y evitó extrapolar.')
    return e
  }
  e.pide = 'dias'
  const primera = !(e.sim?.tipo === 'inversion')
  e.sim = { tipo: 'inversion', productoId: p.id, monto: d.monto, dias: d.dias, tasa: s.tasa, interes: s.interes, total: s.total }
  const umbral = DPF.plazos.find((x) => x > d.dias && x - d.dias <= 5)
  const mejora = umbral && simularInversion({ monto: d.monto, dias: umbral })
  di(`Con ${usd(d.monto)} a ${d.dias} días, la tasa referencial es del ${pct(s.tasa)} anual y el interés estimado es de ${usd(s.interes, 2)}.${mejora ? ` Un dato útil: desde ${umbral} días la tasa referencial sube a ${pct(mejora.tasa)}.` : ''}`, {
    tipo: 'sim',
    sim: e.sim,
    botones: [...(primera ? [{ id: 'comparar', texto: 'Comparar plazos' }] : []), { id: 'descargar', texto: 'Descargar simulación (PDF)' }, { id: 'asesor', texto: 'Hablar con un asesor' }, ...(primera ? [] : [{ id: 'otros', texto: 'Conocer otros productos' }])],
  })
  accion('Agente de simulaciones', 'Buscó la tasa en la matriz de plazo fijo y calculó el interés estimado.', { campos: [['Monto a invertir', usd(d.monto)], ['Plazo', `${d.dias} días`], ['Tasa referencial', pct(s.tasa)], ['Interés estimado', usd(s.interes, 2)]] })
  return e
}

const BOTONES_COTIZAR = [{ id: 'aut:si', texto: 'Sí, pedir cotización' }, { id: 'aut:no', texto: 'No, gracias' }]
const BOTONES_TRAS_COTIZAR = [{ id: 'asesor', texto: 'Hablar con un asesor' }, { id: 'otros', texto: 'Conocer otros productos' }]

function ofrecerSeguro(e, x, di, accion) {
  e.espera = 'cotizacion'
  e.pendiente = x.id
  di(`${x.nombre}: ${x.util} ${x.proveedor ? `Este servicio lo presta ${x.proveedor}, aliado de la Cooperativa; la Cooperativa no emite el seguro y las coberturas y primas las define el proveedor.` : CONSULTE} Es opcional. ¿Me autorizas a compartir tus datos de contacto para que te preparen una cotización?`, {
    tipo: 'producto',
    productoId: x.id,
    botones: BOTONES_COTIZAR,
  })
  accion('Agente comercial', `Explicó el ${nombreCorto(x)}${x.proveedor ? ` de ${x.proveedor}` : ''} y pidió autorización para cotizar.`)
  return e
}

function ofrecerCruzada(e, p, di) {
  if (e.cruzadaOfrecida || !p.cruzada) return
  const x = producto(p.cruzada)
  e.cruzadaOfrecida = true
  e.espera = 'cruzada'
  e.pendiente = x.id
  di(x.flujo === 'seguro' ? `Si lo deseas, también puedo pedir que ${x.proveedor} te cotice el ${nombreCorto(x)}. Es opcional y no condiciona tu crédito.` : `Si te interesa, también puedo mostrarte el ${nombreCorto(x)} para el dinero que no vayas a usar. Es opcional.`, { botones: [{ id: 'cruzada:si', texto: x.flujo === 'seguro' ? 'Sí, cotizar' : 'Sí, mostrar' }, { id: 'cruzada:no', texto: 'No, gracias' }] })
}

function pedirAutorizacion(e, motivo, di, accion) {
  e.espera = 'autorizacion'
  e.motivo = motivo
  di(e.sim ? 'Para continuar necesito tu autorización. ¿Me permites compartir esta simulación y tus datos de contacto con un asesor de la Cooperativa para que se comunique contigo?' : '¿Me autorizas a compartir tu consulta y tus datos de contacto con un asesor de la Cooperativa para que se comunique contigo?', { botones: [{ id: 'aut:si', texto: 'Sí, autorizo' }, { id: 'aut:no', texto: 'No por ahora' }] })
  accion('Agente comercial', 'Solicitó autorización para contactar al socio.')
  return e
}

const referencia = (pref, e, extra = '') => `${pref}-2026-${String((semilla(e.id, e.socio.n, extra) % 9000) + 1000)}`

function autorizar(e, nombre, di, accion) {
  const p = e.productoId && producto(e.productoId)
  e.autorizacion = 'si'
  const asesor = ASESORES[semilla(e.id, 'asesor') % ASESORES.length]
  e.oportunidad = { ref: referencia('OP', e), asesor, productoId: p?.id ?? null, sim: e.sim, motivo: e.motivo }
  accion('Agente comercial', 'Registró una oportunidad comercial con la conversación y la simulación adjuntas.', { crm: true, campos: [['Referencia', e.oportunidad.ref], ['Producto', p?.nombre ?? 'Consulta general']] })
  accion('Agente comercial', `Asignó el caso a ${asesor}.`, { crm: true, rolFinal: 'Asesor humano' })
  di(`Listo, ${nombre}. Registré tu solicitud de contacto con la referencia ${e.oportunidad.ref}. ${asesor}, de nuestro equipo de asesores, se comunicará contigo.${p?.flujo === 'credito' ? ' Recuerda que esta simulación no es una aprobación de crédito: el análisis lo realiza la Cooperativa.' : ''}`, { tipo: 'confirmacion', ref: e.oportunidad.ref, asesor })
  if (p) ofrecerCruzada(e, p, di)
  return e
}

/** Guarda la cotización; repetir la misma no la duplica. */
function registrarCotizacion(e, x, vehiculo) {
  const ref = referencia('COT', e, vehiculo ? `${x.id}-${Object.values(vehiculo).join('-')}` : x.id)
  const q = { ref, productoId: x.id, ...(vehiculo ? { vehiculo } : {}), ...(e.socio.n >= 0 ? { cliente: `${e.socio.nombre} ${e.socio.apellido}` } : {}) }
  e.cotizaciones = [...e.cotizaciones.filter((y) => y.ref !== ref), q]
  return q
}

/** Envía la cotización como documento: el chat muestra la vista previa y permite descargarla. */
function entregarCotizacion(e, q, texto, di) {
  const mejor = detalleCotizacion(q).opciones.reduce((a, b) => (b.anual < a.anual ? b : a))
  di(`${texto} La prima más baja es la de ${mejor.nombre}: ${usd(mejor.anual)} al año o 12 cuotas de ${usd(mejor.mensual, 2)}.`, { tipo: 'doc', archivo: archivoCotizacion(q), cotizacion: q, botones: BOTONES_TRAS_COTIZAR })
  return e
}

function cotizar(e, x, nombre, di, accion) {
  const q = registrarCotizacion(e, x)
  const { ref } = q
  di(`Listo, ${nombre}. Registré tu solicitud de cotización del ${nombreCorto(x)} con la referencia ${ref}.${x.proveedor ? ` Un asesor de ${x.proveedor} te contactará.` : ''} No tiene costo ni compromiso.`, { tipo: 'confirmacion', ref })
  accion('Agente comercial', `Registró la solicitud de cotización del ${nombreCorto(x)}.`, { crm: true, campos: [['Referencia', ref]] })
  if (tieneCotizacion(x.id)) entregarCotizacion(e, q, 'Mientras tanto, aquí tienes una cotización referencial en PDF.', di)
  return e
}

/**
 * Seguimiento del día siguiente. Solo escribe a quien mostró interés y no pidió la baja;
 * devuelve también el motivo cuando decide no escribir.
 */
export function diaSiguiente(estado) {
  const e = { ...estado, mensajes: [...estado.mensajes], acciones: [...estado.acciones], dia: estado.dia + 1 }
  const nombre = e.socio.nombre.split(' ')[0]
  const nota = (texto) => e.acciones.push({ rol: 'Agente de seguimiento', texto, tras: e.mensajes.length })
  const p = e.productoId && producto(e.productoId)
  if (e.baja) nota('No envió seguimiento: el socio pidió no recibir promociones.')
  else if (e.sinInteres) nota('No envió seguimiento: el socio indicó que no le interesa.')
  else if (e.autorizacion === 'no') nota('No envió seguimiento: el socio no autorizó el contacto.')
  else if (!e.mensajes.some((m) => m.de === 'socio')) nota('No envió seguimiento: el socio todavía no ha respondido a la campaña.')
  else {
    e.mensajes.push({ de: 'sistema', tipo: 'dia', texto: 'Al día siguiente' })
    const texto = e.oportunidad
      ? `Hola, ${nombre}. Te recordamos que ${e.oportunidad.asesor} tiene tu solicitud ${e.oportunidad.ref} y se comunicará contigo. ¿Prefieres que te contacte en la mañana o en la tarde?`
      : e.sim
        ? `Hola, ${nombre}. Ayer preparamos tu simulación de ${nombreCorto(p)}. ¿Te gustaría que un asesor la revise contigo, o prefieres ajustarla?`
        : `Hola, ${nombre}. Ayer quedó pendiente tu consulta${p ? ` sobre ${nombreCorto(p)}` : ''}. ¿Deseas retomarla?`
    const botones = e.oportunidad ? [{ id: 'manana', texto: 'En la mañana' }, { id: 'tarde', texto: 'En la tarde' }] : e.sim ? [{ id: 'asesor', texto: 'Hablar con un asesor' }, { id: 'modificar', texto: 'Modificar simulación' }, { id: 'baja', texto: 'No recibir promociones' }] : [{ id: 'empezar', texto: 'Retomar' }, { id: 'baja', texto: 'No recibir promociones' }]
    e.mensajes.push({ de: 'agente', tipo: 'texto', texto, botones, hora: '09:05' })
    nota(e.oportunidad ? 'Envió un recordatorio de la solicitud en curso.' : 'Retomó la conversación con quien mostró interés.')
  }
  return e
}

/** Guion de la demostración principal (Andrés Torres, crédito vehicular). */
export const GUION_ANDRES = [
  { texto: 'Me interesa. Estoy viendo un Kia de $20.000 y tengo $5.000 de entrada.' },
  { boton: 'comparar', texto: 'Comparar opciones' },
  { texto: 'Quisiera pagar máximo $350 mensuales.' },
  { boton: 'solicitud', texto: 'Iniciar solicitud' },
  { boton: 'aut:si', texto: 'Sí, autorizo' },
]
export const NOTA_DE_VOZ = { texto: 'Tengo seis mil dólares de entrada y quiero un carro de veintidós mil dólares para pagarlo en cinco años.', duracion: '0:09' }

/** Escenarios adicionales: cada uno con su socio ficticio y un primer mensaje sugerido. */
export const ESCENARIOS = [
  { id: 'vivienda', socio: 4, titulo: 'Vivienda', sugerencia: 'Quiero comprar un departamento de $95.000 y tengo $25.000 ahorrados.' },
  { id: 'inversion', socio: 5, titulo: 'Plazo fijo', sugerencia: 'Tengo $5.000 que no voy a utilizar durante seis meses. ¿Cuánto podría ganar?' },
  { id: 'escolar', socio: 6, titulo: 'Ahorro escolar', sugerencia: 'Quiero ahorrar para el próximo año escolar de mi hijo.' },
  { id: 'negocio', socio: 7, titulo: 'Microempresa', sugerencia: 'Tengo una panadería y necesito comprar un horno de $4.000.' },
  { id: 'seguro', socio: 3, titulo: 'Seguro vehicular', productoId: 'cred-vehicular', sugerencia: 'También quisiera asegurar el carro.' },
]
