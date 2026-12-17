// Servicio de la demo en vivo: envía la campaña y las respuestas del agente por WhatsApp
// y lee las respuestas del socio de demostración. No modifica slack-prod: solo lee los
// mensajes que su receptor ya guarda en la tabla de mensajes.
import { timingSafeEqual } from 'node:crypto'
// El SDK viene con el runtime de Lambda; se carga al usarlo para poder probar el resto en local.
let aws
const sdk = async () => {
  if (!aws) {
    const [{ SSMClient, GetParameterCommand }, { DynamoDBClient, QueryCommand }] = await Promise.all([import('@aws-sdk/client-ssm'), import('@aws-sdk/client-dynamodb')])
    aws = { ssm: new SSMClient({}), ddb: new DynamoDBClient({}), GetParameterCommand, QueryCommand }
  }
  return aws
}
const GRAPH = `https://graph.facebook.com/${process.env.META_GRAPH_VERSION || 'v25.0'}`

const cache = new Map()
async function parametro(nombre, secreto = false) {
  const c = cache.get(nombre)
  if (c && c.hasta > Date.now()) return c.valor
  const { ssm, GetParameterCommand } = await sdk()
  const r = await ssm.send(new GetParameterCommand({ Name: nombre, WithDecryption: secreto }))
  const valor = (r.Parameter?.Value ?? '').trim()
  cache.set(nombre, { valor, hasta: Date.now() + 60_000 })
  return valor
}

const respuesta = (status, cuerpo) => ({ statusCode: status, headers: { 'content-type': 'application/json' }, body: JSON.stringify(cuerpo) })
const falla = (status, mensaje) => respuesta(status, { error: mensaje })

/** Celular en formato internacional sin signos. Acepta 099 123 4567 (Ecuador) o +593 99 123 4567. */
export function normalizar(telefono) {
  let d = String(telefono ?? '').replace(/\D/g, '')
  if (/^0\d{9}$/.test(d)) d = `593${d.slice(1)}`
  return /^\d{8,15}$/.test(d) ? d : null
}

const lista = (valor) => new Set((valor ?? '').split(/[\s,;]+/).map(normalizar).filter(Boolean))
const vinculados = (valor) => new Set((valor ?? '').split(/[\s,;]+/).map((p) => p.slice(p.lastIndexOf('=') + 1).replace(/\D/g, '')).filter(Boolean))

function pinValido(recibido, esperado) {
  const a = Buffer.from(String(recibido ?? ''))
  const b = Buffer.from(esperado)
  return esperado.length >= 6 && a.length === b.length && timingSafeEqual(a, b)
}

// Límite de envíos por instancia: protege contra un bucle en la página.
const envios = []
function cupo() {
  const ahora = Date.now()
  while (envios.length && envios[0] < ahora - 10 * 60_000) envios.shift()
  if (envios.length >= 60) return false
  envios.push(ahora)
  return true
}

async function graph(ruta, cuerpo, token) {
  const r = await fetch(`${GRAPH}/${ruta}`, {
    method: cuerpo ? 'POST' : 'GET',
    headers: { authorization: `Bearer ${token}`, ...(cuerpo && { 'content-type': 'application/json' }) },
    body: cuerpo ? JSON.stringify(cuerpo) : undefined,
  })
  const j = await r.json().catch(() => ({}))
  if (!r.ok || j.error) {
    const e = new Error(j.error?.error_user_msg || j.error?.message || `Meta respondió ${r.status}`)
    e.codigo = j.error?.code
    throw e
  }
  return j
}

async function config() {
  const [token, numero, waba, permitidos, linked] = await Promise.all([
    parametro(process.env.TOKEN_PARAMETER, true),
    parametro(process.env.PHONE_NUMBER_ID_PARAMETER),
    parametro(process.env.WABA_ID_PARAMETER),
    parametro(process.env.PERMITIDOS_PARAMETER),
    parametro(process.env.LINKED_PHONES_PARAMETER, true).catch(() => ''),
  ])
  return { token, numero, waba, permitidos: lista(permitidos), vinculados: vinculados(linked) }
}

/** Revisa que el celular esté autorizado para la demo y no esté vinculado a la app interna. */
function destino(cfg, telefono) {
  const to = normalizar(telefono)
  if (!to) return { error: 'Escribe un celular válido.' }
  if (!cfg.permitidos.has(to)) return { error: 'Ese celular no está autorizado para la demo.' }
  if (cfg.vinculados.has(to)) return { error: 'Ese celular está vinculado a la app interna; usa otro para la demo.' }
  return { to }
}

async function estado(cfg) {
  const j = await graph(`${cfg.waba}/message_templates?name=${process.env.PLANTILLA}&fields=name,status`, null, cfg.token)
  const p = (j.data ?? []).find((t) => t.name === process.env.PLANTILLA)
  return { plantilla: p?.status ?? 'NO_EXISTE', autorizados: [...cfg.permitidos].map((t) => `•••${t.slice(-4)}`) }
}

const TEXTO_CAMPANA = (nombre) =>
  `Hola, ${nombre}.\n\n¿Estás pensando en comprar un vehículo?\n\nCon nuestro crédito vehicular puedes conocer cuánto pagarías cada mes.\n\n¿Te gustaría realizar una simulación?\n\nResponde con el número:\n1. Me interesa\n2. Conocer otros productos\n3. No recibir promociones\n\n_Demostración de MindfulTech · datos ficticios_`

/** Mensajes que llegaron de ese celular en las últimas 24 horas (ventana en la que se permite escribir sin plantilla). */
async function escribioHace24h(cfg, to) {
  const { ddb, QueryCommand } = await sdk()
  const r = await ddb.send(new QueryCommand({
    TableName: process.env.TABLA_MENSAJES,
    KeyConditionExpression: 'channelId = :c AND sk > :s',
    ExpressionAttributeValues: { ':c': { S: `wa_${cfg.numero}_${to}` }, ':s': { S: String(Date.now() - 23.5 * 3600_000) } },
  }))
  return (r.Items ?? []).some((i) => i.whatsapp?.M?.direction?.S === 'in')
}

async function campana(cfg, { telefono, nombre }) {
  const d = destino(cfg, telefono)
  if (d.error) return falla(400, d.error)
  if (!cupo()) return falla(429, 'Demasiados envíos seguidos. Espera unos minutos.')
  const desde = Date.now()
  const saludo = String(nombre || 'Andrés').slice(0, 40)
  // Mientras Meta no apruebe la plantilla, la campaña va como foto con texto: solo se permite si el
  // celular escribió al número en las últimas 24 horas.
  const { plantilla } = await estado(cfg)
  if (plantilla !== 'APPROVED') {
    if (!(await escribioHace24h(cfg, d.to))) {
      return falla(409, `La plantilla aún no está aprobada por Meta. Escribe «Hola» desde el celular al número de la demo (+${process.env.NUMERO_VISIBLE ?? ''}) y vuelve a enviar.`.replace(' (+)', ''))
    }
    const j = await graph(`${cfg.numero}/messages`, { messaging_product: 'whatsapp', to: d.to, type: 'image', image: { link: process.env.IMAGEN, caption: TEXTO_CAMPANA(saludo) } }, cfg.token)
    return respuesta(200, { id: j.messages?.[0]?.id, desde, sinPlantilla: true })
  }
  const j = await graph(`${cfg.numero}/messages`, {
    messaging_product: 'whatsapp',
    to: d.to,
    type: 'template',
    template: {
      name: process.env.PLANTILLA,
      language: { code: 'es' },
      components: [
        { type: 'header', parameters: [{ type: 'image', image: { link: process.env.IMAGEN } }] },
        { type: 'body', parameters: [{ type: 'text', text: saludo }] },
      ],
    },
  }, cfg.token)
  return respuesta(200, { id: j.messages?.[0]?.id, desde })
}

async function mensaje(cfg, { telefono, texto }) {
  const d = destino(cfg, telefono)
  if (d.error) return falla(400, d.error)
  const cuerpo = String(texto ?? '').trim().slice(0, 4000)
  if (!cuerpo) return falla(400, 'El mensaje está vacío.')
  if (!cupo()) return falla(429, 'Demasiados envíos seguidos. Espera unos minutos.')
  const j = await graph(`${cfg.numero}/messages`, { messaging_product: 'whatsapp', to: d.to, type: 'text', text: { body: cuerpo, preview_url: false } }, cfg.token)
  return respuesta(200, { id: j.messages?.[0]?.id })
}

/** Respuestas del celular desde `desde` (milisegundos), tal como las guardó el receptor de slack-prod. */
async function entrantes(cfg, { telefono, desde }) {
  const d = destino(cfg, telefono)
  if (d.error) return falla(400, d.error)
  const { ddb, QueryCommand } = await sdk()
  const r = await ddb.send(new QueryCommand({
    TableName: process.env.TABLA_MENSAJES,
    KeyConditionExpression: 'channelId = :c AND sk > :s',
    ExpressionAttributeValues: { ':c': { S: `wa_${cfg.numero}_${d.to}` }, ':s': { S: String(Number(desde) || Date.now() - 60_000) } },
    Limit: 50,
  }))
  const mensajes = (r.Items ?? [])
    .filter((i) => i.whatsapp?.M?.direction?.S === 'in')
    .map((i) => {
      const tipo = i.whatsapp.M.type?.S ?? 'text'
      return { id: i.whatsapp.M.wamid?.S ?? i.sk.S, sk: i.sk.S, tipo, texto: tipo === 'text' ? i.text?.S ?? '' : '', en: Number(i.createdAt?.N) || 0 }
    })
  return respuesta(200, { mensajes })
}

export async function handler(evento) {
  const metodo = evento.requestContext?.http?.method
  const ruta = evento.rawPath ?? '/'
  try {
    const pin = await parametro(process.env.PIN_PARAMETER, true)
    if (!pinValido(evento.headers?.['x-pin'], pin)) return falla(401, 'PIN incorrecto.')
    const cfg = await config()
    const cuerpo = evento.body ? JSON.parse(evento.isBase64Encoded ? Buffer.from(evento.body, 'base64').toString('utf8') : evento.body) : {}
    if (metodo === 'GET' && ruta === '/estado') return respuesta(200, await estado(cfg))
    if (metodo === 'GET' && ruta === '/entrantes') return await entrantes(cfg, evento.queryStringParameters ?? {})
    if (metodo === 'POST' && ruta === '/campana') return await campana(cfg, cuerpo)
    if (metodo === 'POST' && ruta === '/mensaje') return await mensaje(cfg, cuerpo)
    return falla(404, 'Ruta desconocida.')
  } catch (e) {
    console.error('demo whatsapp', ruta, e.codigo, e.message)
    return falla(502, e.codigo === 131047 ? 'Pasaron más de 24 horas desde la última respuesta; envía la campaña de nuevo.' : e.message)
  }
}
