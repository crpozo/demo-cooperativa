import { usd } from '../calc/finanzas.js'

/**
 * Demo en vivo: la persona de la demo escribe desde su celular autorizado al número de WhatsApp,
 * lo que escribe entra a la conversación y cada respuesta del agente sale por WhatsApp real. El servicio (servicio-whatsapp/)
 * guarda el token de Meta; la página solo conoce su dirección y el PIN que escribe el presentador.
 */
export const URL_SERVICIO = (import.meta.env?.VITE_DEMO_WHATSAPP_URL ?? '').replace(/\/$/, '')

/** Muestra el modo «En vivo» en Conversaciones. Oculto hasta probarlo de punta a punta con el celular de la demo. */
export const VIVO_VISIBLE = false

const CLAVE = 'coac.vivo.v1'
export const VIVO_INICIAL = { pin: '', telefono: '', nombre: 'Andrés' }

export function leerVivo() {
  try {
    return { ...VIVO_INICIAL, ...JSON.parse(localStorage.getItem(CLAVE) ?? '{}') }
  } catch {
    return { ...VIVO_INICIAL }
  }
}
export const guardarVivo = (v) => localStorage.setItem(CLAVE, JSON.stringify(v))
export const vivoListo = (v) => Boolean(URL_SERVICIO && v?.pin && v?.telefono)

export async function llamar(v, ruta, cuerpo) {
  if (!URL_SERVICIO) throw new Error('El servicio de WhatsApp no está configurado.')
  const r = await fetch(`${URL_SERVICIO}${ruta}`, {
    method: cuerpo ? 'POST' : 'GET',
    headers: { 'x-pin': v.pin, ...(cuerpo && { 'content-type': 'application/json' }) },
    body: cuerpo ? JSON.stringify(cuerpo) : undefined,
  })
  const j = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(j.error ?? `El servicio respondió ${r.status}.`)
  return j
}

export const enviarOferta = (v) => llamar(v, '/oferta', { telefono: v.telefono, nombre: v.nombre })
export const enviarTexto = (v, texto) => llamar(v, '/mensaje', { telefono: v.telefono, texto })
export const estadoServicio = (v) => llamar(v, `/estado?telefono=${encodeURIComponent(v.telefono)}`)

/** Oferta que ve la persona cuando escribe al número de la demo (en WhatsApp va con opciones numeradas). */
export const ofertaVivo = (nombre = 'Andrés') =>
  `Hola, ${nombre}. Gracias por escribir a Cooperativa Politécnica.\n\n¿Estás pensando en comprar un vehículo?\n\nCon nuestro crédito vehicular puedes conocer cuánto pagarías cada mes.\n\n¿Te gustaría realizar una simulación?`
export const entrantes = (v, desde) => llamar(v, `/entrantes?telefono=${encodeURIComponent(v.telefono)}&desde=${encodeURIComponent(desde)}`)

/**
 * Un mensaje del agente en texto de WhatsApp. Las respuestas rápidas van numeradas: el receptor de
 * mensajes guarda el texto que escribe el socio, pero no cuál botón tocó.
 */
export function textoWhatsApp(m) {
  const partes = []
  if (m.tipo === 'doc') partes.push(`📄 ${m.archivo ?? m.texto}\nEl comprobante queda disponible en la oportunidad registrada.`)
  else if (m.texto) partes.push(m.texto)
  if (m.tipo === 'comparacion' && m.filas?.length) {
    partes.push(m.filas.map((f) => `• ${f.etiqueta}: *${usd(f.cuota, 2)}*`).join('\n'))
    if (m.nota) partes.push(`_${m.nota}_`)
  }
  if (m.tipo === 'confirmacion' && m.ref) partes.push(`Referencia: *${m.ref}*`)
  if (m.botones?.length) partes.push(`Responde con el número:\n${m.botones.map((b, i) => `${i + 1}. ${b.texto}`).join('\n')}`)
  return partes.join('\n\n')
}

const llano = (t) => String(t ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9$ ]/g, ' ').replace(/\s+/g, ' ').trim()

/**
 * Lo que escribió el socio, como entrada del guion. Un número o el texto exacto de una opción
 * equivale a tocar ese botón; el botón de la plantilla llega sin texto y es «Me interesa».
 */
export function entradaDesde(msg, botones = []) {
  if (msg.tipo === 'button' || msg.tipo === 'interactive') {
    const b = botones[0]
    return b ? { boton: b.id, texto: b.texto } : { texto: 'Me interesa' }
  }
  const texto = String(msg.texto ?? '').trim()
  if (!texto) return null
  const n = /^\s*(\d)\s*[.)]?\s*$/.exec(texto)?.[1]
  const porNumero = n ? botones[Number(n) - 1] : null
  const porTexto = botones.find((b) => llano(b.texto) === llano(texto))
  const b = porNumero ?? porTexto
  return b ? { boton: b.id, texto: b.texto } : { texto }
}
