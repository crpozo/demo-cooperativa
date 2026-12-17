// Corre el servicio de la demo en esta computadora, con la sesión de AWS de la terminal.
// Sirve para probar sin desplegar la Lambda. Uso: npm run whatsapp-local
import { createServer } from 'node:http'
import { handler } from './index.mjs'

const PUERTO = 8787
const ORIGENES = ['http://localhost:5173', 'http://127.0.0.1:5173']
Object.assign(process.env, {
  AWS_REGION: process.env.AWS_REGION ?? 'us-east-1',
  TOKEN_PARAMETER: '/mindfultech/meta/system-user-token',
  PHONE_NUMBER_ID_PARAMETER: '/slack/prod/whatsapp-phone-number-id',
  WABA_ID_PARAMETER: '/slack/prod/whatsapp-waba-id',
  LINKED_PHONES_PARAMETER: '/mindfultech/meta/linked-phones',
  PIN_PARAMETER: '/coop-demo/whatsapp/pin',
  PERMITIDOS_PARAMETER: '/coop-demo/whatsapp/permitidos',
  TABLA_MENSAJES: 'slack-prod-messages',
  PLANTILLA: 'coop_politecnica_vehiculo_en_vivo',
  IMAGEN: 'https://crpozo.github.io/demo-cooperativa/tienda/vehiculo-campana.jpg',
  NUMERO_VISIBLE: '14406911446',
  META_GRAPH_VERSION: 'v25.0',
})

createServer(async (req, res) => {
  const origen = req.headers.origin
  if (ORIGENES.includes(origen)) {
    res.setHeader('access-control-allow-origin', origen)
    res.setHeader('access-control-allow-headers', 'content-type, x-pin')
    res.setHeader('access-control-allow-methods', 'GET, POST')
  }
  if (req.method === 'OPTIONS') return res.writeHead(204).end()
  let body = ''
  for await (const c of req) body += c
  const url = new URL(req.url, `http://localhost:${PUERTO}`)
  const r = await handler({
    requestContext: { http: { method: req.method } },
    rawPath: url.pathname,
    headers: Object.fromEntries(Object.entries(req.headers).map(([k, v]) => [k.toLowerCase(), v])),
    queryStringParameters: Object.fromEntries(url.searchParams),
    body: body || undefined,
  })
  if (req.method === 'POST') console.log(new Date().toLocaleTimeString(), req.method, url.pathname, r.statusCode)
  res.writeHead(r.statusCode, r.headers).end(r.body)
}).listen(PUERTO, '127.0.0.1', () => console.log(`Servicio de WhatsApp de la demo en http://localhost:${PUERTO}`))
