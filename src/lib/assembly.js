/**
 * Transcripción en vivo con AssemblyAI (streaming v3, español).
 * El navegador pide un token temporal a TOKEN_URL (la clave real nunca llega aquí),
 * abre el WebSocket y envía el micrófono en PCM de 16 kHz.
 *
 * TOKEN_URL es la Lambda de tokens de la demo TreeHouse (lee la clave de SSM y solo admite
 * los orígenes crpozo.github.io y localhost:5173). Es una URL pública, no un secreto;
 * se puede cambiar con VITE_ASSEMBLY_TOKEN_URL.
 */
export const TOKEN_URL = import.meta.env.VITE_ASSEMBLY_TOKEN_URL || 'https://u36duk7d77uu74apegzzf2rj6a0bijag.lambda-url.us-east-1.on.aws/api/voice-token'
export const VOZ_REAL = Boolean(TOKEN_URL) && typeof navigator !== 'undefined' && !!navigator.mediaDevices?.getUserMedia

const WS = 'wss://streaming.assemblyai.com/v3/ws'
const RATE = 16000
const CHUNK = RATE / 10 // 100 ms por envío

// Procesador de audio: entrega las muestras del micrófono al hilo principal.
const WORKLET = `registerProcessor('mic-pcm', class extends AudioWorkletProcessor {
  process(inputs) { const c = inputs[0][0]; if (c) this.port.postMessage(c.slice(0)); return true }
})`

/**
 * Escucha el micrófono hasta que la persona termina de hablar, se llama a `stop()` o pasan `maxMs`.
 * `onText(texto)` recibe la transcripción a medida que avanza; `onState` recibe 'conectando' | 'escuchando'.
 * Devuelve { done: Promise<{ texto, segundos }>, stop() }.
 */
export function escuchar({ onText, onState, maxMs = 25000 } = {}) {
  let ws, ctx, stream, timer, closed = false
  let finish
  const turnos = new Map()
  const inicio = { t: 0 }
  const texto = () => [...turnos.entries()].sort((a, b) => a[0] - b[0]).map(([, t]) => t).join(' ').trim()

  const limpiar = () => {
    clearTimeout(timer)
    stream?.getTracks().forEach((t) => t.stop())
    ctx?.close().catch(() => {})
    if (ws && ws.readyState <= 1) ws.close()
  }
  const terminar = () => {
    if (closed) return
    closed = true
    limpiar()
    finish({ texto: texto(), segundos: inicio.t ? Math.max(1, Math.round((Date.now() - inicio.t) / 1000)) : 0 })
  }
  // Pide a AssemblyAI que cierre la sesión y espera su último texto antes de terminar.
  const stop = () => {
    if (closed) return
    stream?.getTracks().forEach((t) => t.stop())
    if (ws?.readyState === 1) {
      ws.send(JSON.stringify({ type: 'Terminate' }))
      setTimeout(terminar, 1500)
    } else terminar()
  }

  const done = new Promise((resolve, reject) => {
    finish = resolve
    ;(async () => {
      onState?.('conectando')
      stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true } })
      const r = await fetch(TOKEN_URL, { method: 'POST' })
      if (!r.ok) throw new Error(`No se pudo obtener el token (${r.status})`)
      const { token } = await r.json()
      if (closed) return

      const q = new URLSearchParams({ token, sample_rate: String(RATE), encoding: 'pcm_s16le', speech_model: 'universal-3-6-pro', language_codes: '["es"]' })
      ws = new WebSocket(`${WS}?${q}`)
      ws.binaryType = 'arraybuffer'
      ws.onerror = () => !closed && (limpiar(), (closed = true), reject(new Error('No se pudo conectar con el servicio de voz')))
      ws.onclose = () => terminar()
      ws.onmessage = (e) => {
        const m = JSON.parse(e.data)
        if (m.type === 'Turn') {
          turnos.set(m.turn_order, m.transcript)
          onText?.(texto())
          // Una nota de voz es una sola intervención: al cerrar el turno, se termina.
          if (m.end_of_turn && m.transcript.trim()) stop()
        } else if (m.type === 'Termination') terminar()
        else if (m.type === 'Error') (limpiar(), (closed = true), reject(new Error(m.error || 'Error del servicio de voz')))
      }
      await new Promise((ok) => (ws.onopen = ok))

      ctx = new AudioContext({ sampleRate: RATE })
      await ctx.audioWorklet.addModule(URL.createObjectURL(new Blob([WORKLET], { type: 'application/javascript' })))
      const node = new AudioWorkletNode(ctx, 'mic-pcm')
      let buf = new Int16Array(CHUNK)
      let n = 0
      node.port.onmessage = ({ data }) => {
        for (let i = 0; i < data.length; i++) {
          const s = Math.max(-1, Math.min(1, data[i]))
          buf[n++] = s < 0 ? s * 0x8000 : s * 0x7fff
          if (n === CHUNK) {
            if (ws.readyState === 1) ws.send(buf.buffer)
            buf = new Int16Array(CHUNK)
            n = 0
          }
        }
      }
      ctx.createMediaStreamSource(stream).connect(node)
      inicio.t = Date.now()
      onState?.('escuchando')
      timer = setTimeout(stop, maxMs)
    })().catch((e) => {
      if (closed) return
      closed = true
      limpiar()
      reject(e)
    })
  })

  return { done, stop }
}
