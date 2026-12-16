import { useEffect, useRef, useState } from 'react'
import { AlertTriangle, Check, CircleDashed, Loader2, X } from 'lucide-react'
import { TOKEN_URL } from '../lib/assembly.js'
import { SAMPLE_RATE, TOOLS, VOICE_WS_URL, vozElegida } from '../voice/callConfig.js'

export const reloj = (ms) => {
  const s = Math.max(0, Math.floor(ms / 1000))
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`
}

/* ───────────── Onda de audio: dibuja niveles reales, nunca animación de relleno ───────────── */

/** `leer()` devuelve { mic, out } entre 0 y 1. Sin `leer` (simulación o sin llamada) la línea queda plana. */
export function Onda({ leer, silenciado, className = 'h-[64px]', fondo = '#DFE4EA', agente = '#0c5795', socio = '#059669' }) {
  const ref = useRef(null)
  useEffect(() => {
    const canvas = ref.current
    const g = canvas.getContext('2d')
    const N = 72
    const mic = new Array(N).fill(0)
    const out = new Array(N).fill(0)
    let raf
    let cuadro = 0
    const pintar = () => {
      const dpr = window.devicePixelRatio || 1
      const w = canvas.clientWidth
      const h = canvas.clientHeight
      if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
        canvas.width = w * dpr
        canvas.height = h * dpr
      }
      g.setTransform(dpr, 0, 0, dpr, 0, 0)
      g.clearRect(0, 0, w, h)
      if (leer && cuadro++ % 3 === 0) {
        const l = leer()
        mic.push(silenciado ? 0 : l.mic)
        out.push(l.out)
        mic.shift()
        out.shift()
      }
      const paso = w / N
      const medio = h / 2
      g.fillStyle = fondo
      g.fillRect(0, medio - 0.5, w, 1)
      if (leer) {
        for (let i = 0; i < N; i++) {
          const deAgente = out[i] >= mic[i]
          const v = Math.max(out[i], mic[i])
          if (v < 0.015) continue
          const alto = Math.max(2, Math.min(1, v * 1.6) * (h - 4))
          g.fillStyle = deAgente ? agente : socio
          g.fillRect(i * paso + 1, medio - alto / 2, Math.max(2, paso - 2), alto)
        }
      }
      raf = requestAnimationFrame(pintar)
    }
    pintar()
    return () => cancelAnimationFrame(raf)
  }, [leer, silenciado, fondo, agente, socio])
  return <canvas ref={ref} className={`block w-full ${className}`} role="img" aria-label={leer ? 'Nivel de audio de la llamada en tiempo real' : 'Sin audio'} data-onda={leer ? 'real' : 'plana'} />
}

/* ───────────── Diagnóstico previo ───────────── */

const PRUEBAS = [
  { id: 'permiso', label: 'Permiso del micrófono' },
  { id: 'entrada', label: 'Entrada de audio' },
  { id: 'servicio', label: 'Servicio de la demostración' },
  { id: 'voz', label: 'Conexión de voz disponible' },
  { id: 'salida', label: 'Salida de audio' },
]
const ICONO = { ok: Check, aviso: AlertTriangle, falla: X, probando: Loader2, pendiente: CircleDashed }
const TONO = { ok: 'text-emerald-600', aviso: 'text-amber-600', falla: 'text-red-600', probando: 'text-brand', pendiente: 'text-zinc-300' }

/** Comprueba, a pedido, lo que la llamada real necesita. No abre ninguna sesión de voz. */
export function useDiagnostico() {
  const [res, setRes] = useState({})
  const [corriendo, setCorriendo] = useState(false)
  const [tecnico, setTecnico] = useState([])
  const poner = (id, estado, detalle) => setRes((r) => ({ ...r, [id]: { estado, detalle } }))

  const correr = async () => {
    setCorriendo(true)
    setRes(Object.fromEntries(PRUEBAS.map((p) => [p.id, { estado: 'probando' }])))
    const tec = []

    // 1 y 2 · Micrófono: permiso y señal real durante un segundo y medio.
    let ctx
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true } })
      poner('permiso', 'ok', 'Concedido en este navegador.')
      ctx = new AudioContext()
      await ctx.resume()
      const an = ctx.createAnalyser()
      an.fftSize = 512
      ctx.createMediaStreamSource(stream).connect(an)
      const buf = new Float32Array(an.fftSize)
      let pico = 0
      const fin = Date.now() + 1500
      while (Date.now() < fin) {
        an.getFloatTimeDomainData(buf)
        for (const v of buf) pico = Math.max(pico, Math.abs(v))
        await new Promise((r) => setTimeout(r, 60))
      }
      const nombre = stream.getAudioTracks()[0]?.label || 'Micrófono predeterminado'
      stream.getTracks().forEach((t) => t.stop())
      tec.push(`Micrófono: ${nombre} · pico ${pico.toFixed(3)} · ${ctx.sampleRate} Hz`)
      poner('entrada', pico > 0.01 ? 'ok' : 'aviso', pico > 0.01 ? `Se detecta sonido en «${nombre}».` : `No se detecta sonido en «${nombre}». Hable cerca del micrófono o revise que no esté silenciado.`)
    } catch (e) {
      const negado = e?.name === 'NotAllowedError' || e?.name === 'SecurityError'
      poner('permiso', 'falla', negado ? 'El navegador no dio permiso. Actívelo en el candado de la barra de direcciones.' : 'No se pudo pedir el permiso.')
      poner('entrada', 'falla', e?.name === 'NotFoundError' ? 'No hay ningún micrófono conectado.' : 'Sin acceso al micrófono.')
      tec.push(`getUserMedia: ${e?.name || 'error'} ${e?.message || ''}`)
    }

    // 3 y 4 · El servicio de la demo entrega una autorización temporal para la voz.
    try {
      const t0 = performance.now()
      const r = await fetch(TOKEN_URL)
      const body = await r.json().catch(() => ({}))
      tec.push(`Servicio de tokens: HTTP ${r.status} en ${Math.round(performance.now() - t0)} ms`)
      poner('servicio', 'ok', 'Responde correctamente.')
      if (r.ok && body.token) poner('voz', 'ok', 'Autorización temporal obtenida. La conexión se abre al iniciar la llamada.')
      else {
        poner('voz', 'falla', 'El servicio de voz no entregó autorización.')
        tec.push(`Token: ${body.error || 'sin token en la respuesta'}`)
      }
    } catch (e) {
      poner('servicio', 'falla', 'No responde. Revise la conexión a internet.')
      poner('voz', 'falla', 'Sin el servicio no se puede abrir la llamada.')
      tec.push(`fetch: ${e?.message || 'falló'}`)
    }

    // 5 · Salida: un tono breve y real para que el presentador confirme que se escucha.
    try {
      ctx = ctx || new AudioContext()
      await ctx.resume()
      const osc = ctx.createOscillator()
      const gan = ctx.createGain()
      osc.frequency.value = 523
      gan.gain.setValueAtTime(0.0001, ctx.currentTime)
      gan.gain.exponentialRampToValueAtTime(0.12, ctx.currentTime + 0.04)
      gan.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.45)
      osc.connect(gan).connect(ctx.destination)
      osc.start()
      osc.stop(ctx.currentTime + 0.5)
      await new Promise((r) => setTimeout(r, 560))
      tec.push(`Salida: AudioContext ${ctx.state}, ${ctx.destination.maxChannelCount} canales`)
      poner('salida', ctx.state === 'running' ? 'aviso' : 'falla', ctx.state === 'running' ? 'Se reprodujo un tono de prueba. Si no lo escuchó, suba el volumen.' : 'El navegador tiene el audio bloqueado.')
    } catch (e) {
      poner('salida', 'falla', 'No se pudo reproducir el tono de prueba.')
      tec.push(`Salida: ${e?.message || 'falló'}`)
    }
    ctx?.close().catch(() => {})
    setTecnico(tec)
    setCorriendo(false)
  }

  const hecho = PRUEBAS.every((p) => res[p.id] && res[p.id].estado !== 'probando')
  const apto = hecho && ['permiso', 'entrada', 'servicio', 'voz'].every((id) => res[id].estado !== 'falla')
  return { res, corriendo, correr, hecho, apto, tecnico }
}

export function Diagnostico({ d, errorTecnico }) {
  return (
    <div data-diagnostico>
      <ul className="divide-y divide-line">
        {PRUEBAS.map((p) => {
          const r = d.res[p.id] ?? { estado: 'pendiente' }
          const Icono = ICONO[r.estado]
          return (
            <li key={p.id} className="flex items-start gap-2.5 py-2" data-prueba={p.id} data-estado={r.estado}>
              <Icono size={17} strokeWidth={2.25} className={`mt-0.5 shrink-0 ${TONO[r.estado]} ${r.estado === 'probando' ? 'animate-spin' : ''}`} aria-hidden />
              <div className="min-w-0">
                <p className="text-[15px] font-medium text-ink">{p.label}</p>
                {r.detalle && <p className="text-[13.5px] leading-snug text-muted">{r.detalle}</p>}
              </div>
            </li>
          )
        })}
      </ul>
      <details className="mt-1 text-[13px] text-muted">
        <summary className="cursor-pointer select-none py-1 font-medium hover:text-ink">Detalle técnico</summary>
        <ul className="num mt-1 space-y-0.5 rounded-lg bg-subtle px-3 py-2 leading-snug">
          <li>Proveedor de voz: AssemblyAI Voice Agent API ({new URL(VOICE_WS_URL).host})</li>
          <li>En el servicio: transcripción, detección de turnos, respuesta y voz «{vozElegida()}»</li>
          <li>En el navegador: captura a {SAMPLE_RATE / 1000} kHz PCM16, reproducción e interrupciones</li>
          <li>Autorización: token temporal de {new URL(TOKEN_URL).host.split('.')[0].slice(0, 8)}… (la clave no llega al navegador)</li>
          <li>Herramientas: {TOOLS.map((t) => t.name).join(', ')}</li>
          {d.tecnico.map((t) => (
            <li key={t}>{t}</li>
          ))}
          {errorTecnico && <li className="text-red-700">Último error: {errorTecnico}</li>}
        </ul>
      </details>
    </div>
  )
}
