/**
 * Lambda (Function URL) que emite tokens temporales de AssemblyAI para la demo.
 * La clave real vive en SSM y nunca sale de AWS: el navegador solo recibe un token
 * que caduca en 60 s y abre una sesión de streaming de 90 s como máximo.
 *
 * Variables de entorno: PARAM (nombre del parámetro SSM), ORIGINS (orígenes permitidos, separados por coma).
 */
import { GetParameterCommand, SSMClient } from '@aws-sdk/client-ssm'

const ssm = new SSMClient({})
let key

export const handler = async (event) => {
  const origin = event.headers?.origin ?? ''
  const allowed = (process.env.ORIGINS ?? '').split(',').map((s) => s.trim())
  if (!allowed.includes(origin)) return { statusCode: 403, body: JSON.stringify({ error: 'origen no permitido' }) }

  key ??= (await ssm.send(new GetParameterCommand({ Name: process.env.PARAM, WithDecryption: true }))).Parameter.Value
  const r = await fetch('https://token.assemblyai.com/v1/token', {
    method: 'POST',
    headers: { authorization: key, 'content-type': 'application/json' },
    body: JSON.stringify({ product: 'streaming', expires_in_seconds: 60, max_session_duration_seconds: 90 }),
  })
  return { statusCode: r.status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' }, body: await r.text() }
}
