import { useEffect, useRef, useState } from 'react'
import { AlertTriangle, Check, CircleDashed, Loader2, Lock, Play, UserCheck, X } from 'lucide-react'
import { TOKEN_URL } from '../lib/assembly.js'
import { SAMPLE_RATE, TOOLS, VOICE, VOICE_WS_URL } from '../voice/callConfig.js'
import { fmtUSD } from '../lib/format.js'

export const reloj = (ms) => {
  const s = Math.max(0, Math.floor(ms / 1000))
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`
}

/* ───────────── Onda de audio: dibuja niveles reales, nunca animación de relleno ───────────── */

/** `leer()` devuelve { mic, out } entre 0 y 1. Sin `leer` (simulación o sin llamada) la línea queda plana. */
export function Onda({ leer, silenciado }) {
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
      g.fillStyle = '#DFE4EA'
      g.fillRect(0, medio - 0.5, w, 1)
      if (leer) {
        for (let i = 0; i < N; i++) {
          const agente = out[i] >= mic[i]
          const v = Math.max(out[i], mic[i])
          if (v < 0.015) continue
          const alto = Math.max(2, Math.min(1, v * 1.6) * (h - 6))
          g.fillStyle = agente ? '#0c5795' : '#059669'
          g.fillRect(i * paso + 1, medio - alto / 2, Math.max(2, paso - 2), alto)
        }
      }
      raf = requestAnimationFrame(pintar)
    }
    pintar()
    return () => cancelAnimationFrame(raf)
  }, [leer, silenciado])
  return <canvas ref={ref} className="block h-[64px] w-full" role="img" aria-label={leer ? 'Nivel de audio de la llamada en tiempo real' : 'Sin audio'} data-onda={leer ? 'real' : 'plana'} />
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
          <li>En el servicio: transcripción, detección de turnos, respuesta y voz «{VOICE}»</li>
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

/* ───────────── Área 3 · Sistema de cobranza simulado ───────────── */

const marco = 'border border-[#9aa7b4] bg-white'
const cab = 'flex items-center justify-between gap-2 border-b border-[#aab4be] bg-[#d5dbe1] px-2.5 py-1 text-[12.5px] font-semibold text-[#33404d]'

function Bloque({ id, titulo, estado, foco, children }) {
  const activo = foco === id
  return (
    <section data-bloque={id} data-estado={estado} className={`${marco} transition-shadow duration-300 ${activo ? 'relative z-[1] shadow-[0_0_0_3px_#0c5795]' : ''}`}>
      <h3 className={cab}>
        <span>{titulo}</span>
        <span className={`font-medium ${estado === 'hecho' ? 'text-emerald-800' : estado === 'curso' ? 'text-[#0c5795]' : estado === 'alerta' ? 'text-amber-800' : 'text-[#7a8794]'}`}>
          {activo ? 'Agente trabajando aquí' : estado === 'hecho' ? 'Listo' : estado === 'curso' ? 'En preparación' : estado === 'alerta' ? 'Requiere a una persona' : 'En espera'}
        </span>
      </h3>
      <div className="px-2.5 py-2 text-[14px] leading-snug text-[#101820]">{children}</div>
    </section>
  )
}

const Dato = ({ k, v }) => (
  <div className="flex justify-between gap-3 py-[1px]">
    <dt className="text-[#55626f]">{k}</dt>
    <dd className="num text-right font-medium">{v}</dd>
  </div>
)

export function SistemaCobranza({ sis, ent, caso, foco }) {
  const verificada = sis.identidad === 'verificada'
  const borrador = verificada && !sis.acuerdo && ent.fecha && !sis.derivado
  return (
    <section data-sistema className="overflow-hidden rounded-lg border border-[#6b7a89] bg-[#e7ebef]">
      <div className="flex items-center justify-between gap-3 bg-[#1f3a5c] px-3 py-1.5 text-white">
        <p className="truncate text-[13.5px] font-semibold">Sistema de cobranza</p>
        <p className="shrink-0 text-[12px] text-white/70">Entorno simulado</p>
      </div>
      <div className="grid gap-2 p-2 lg:grid-cols-3 xl:grid-cols-1">
        <Bloque id="perfil" titulo="Perfil del socio" estado={verificada ? 'hecho' : sis.identidad === 'equivocado' || sis.identidad === 'fallida' ? 'alerta' : 'espera'} foco={foco}>
          {verificada ? (
            <dl className="animate-rise">
              <Dato k="Socio" v={caso.socio} />
              <Dato k="Operación" v={caso.operacion} />
              <Dato k="Cuota vencida" v={`${caso.numeroCuota} · ${fmtUSD(caso.cuota, true)}`} />
              <Dato k="Atraso" v={`${caso.diasMora} días`} />
            </dl>
          ) : (
            <p className="flex items-start gap-2 text-[#55626f]">
              <Lock size={14} className="mt-0.5 shrink-0" aria-hidden />
              {sis.identidad === 'equivocado' ? 'Contestó otra persona. El perfil no se abrió.' : sis.identidad === 'fallida' ? 'Identidad sin verificar. El perfil no se abrió.' : 'Bloqueado hasta verificar la identidad del socio.'}
            </p>
          )}
        </Bloque>

        <Bloque id="historial" titulo="Historial de pagos" estado={sis.historial ? 'hecho' : 'espera'} foco={foco}>
          {sis.historial ? (
            <div className="animate-rise">
              <div className="flex flex-wrap gap-1" aria-label={`${caso.puntuales} cuotas puntuales y una vencida`}>
                {Array.from({ length: caso.puntuales + 1 }, (_, i) => (
                  <span key={i} className={`num grid h-6 w-6 place-items-center text-[11.5px] font-semibold text-white ${i < caso.puntuales ? 'bg-emerald-600' : 'bg-amber-500'}`}>
                    {i + 1}
                  </span>
                ))}
              </div>
              <p className="mt-1.5 text-[#55626f]">
                {caso.puntuales} cuotas pagadas a tiempo. La {caso.puntuales + 1} está vencida.
              </p>
            </div>
          ) : (
            <p className="text-[#7a8794]">Se consulta cuando el socio propone una fecha.</p>
          )}
        </Bloque>

        <Bloque id="regla" titulo="Regla configurada" estado={sis.historial ? 'hecho' : 'espera'} foco={foco}>
          <p className={sis.historial ? '' : 'text-[#7a8794]'}>{caso.politica}</p>
          {sis.historial && (
            <p className="animate-rise mt-1 flex items-start gap-1.5 font-medium text-emerald-800">
              <Check size={14} strokeWidth={3} className="mt-0.5 shrink-0" aria-hidden /> Cumple. Fecha máxima: {caso.limite}.
            </p>
          )}
        </Bloque>

        <Bloque id="compromiso" titulo="Compromiso de pago" estado={sis.acuerdo ? 'hecho' : borrador ? 'curso' : 'espera'} foco={foco}>
          {sis.acuerdo ? (
            <dl className="animate-rise" key={sis.acuerdo.fecha}>
              <Dato k="N.º" v={sis.acuerdo.id} />
              <Dato k="Paga el" v={sis.acuerdo.fecha} />
              <Dato k="Monto" v={fmtUSD(caso.cuota, true)} />
              <Dato k="Recargo" v="$0.00" />
              {sis.acuerdo.cambio && <p className="mt-1 text-[13px] text-[#55626f]">Fecha actualizada a pedido del socio.</p>}
            </dl>
          ) : borrador ? (
            <div className="animate-rise" key={ent.fecha.texto}>
              <dl>
                <Dato k="Fecha propuesta" v={ent.fecha.texto} />
                <Dato k="Monto" v={ent.monto?.texto ?? 'Por confirmar'} />
              </dl>
              <p className={`mt-1 text-[13px] ${ent.fecha.dentro && !ent.monto?.parcial ? 'text-[#55626f]' : 'font-medium text-amber-800'}`}>
                {ent.monto?.parcial ? 'Un pago parcial no lo puede aprobar el agente.' : ent.fecha.dentro ? 'Borrador. Aún no está registrado.' : 'Fuera de la regla: no se puede registrar.'}
              </p>
            </div>
          ) : (
            <p className="text-[#7a8794]">Sin compromiso. Se registra solo cuando el socio acepta una fecha permitida.</p>
          )}
        </Bloque>

        <Bloque id="notas" titulo="Notas del caso" estado={sis.notas.length ? 'hecho' : 'espera'} foco={foco}>
          {sis.notas.length ? (
            <ul className="space-y-1">
              {sis.notas.map((n, i) => (
                <li key={i} className="animate-rise border-l-2 border-[#9aa7b4] pl-2">
                  {n}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-[#7a8794]">Sin notas todavía.</p>
          )}
        </Bloque>

        <Bloque id="seguimiento" titulo="Seguimiento" estado={sis.derivado ? 'alerta' : sis.seguimiento ? 'hecho' : 'espera'} foco={foco}>
          {sis.derivado && (
            <p className="animate-rise mb-1 flex items-start gap-1.5 font-semibold text-amber-900" role="status">
              <UserCheck size={15} className="mt-0.5 shrink-0" aria-hidden /> Pasa a un asesor: {sis.derivado.pedido}
            </p>
          )}
          {sis.seguimiento ? <p className="animate-rise">{sis.seguimiento}</p> : <p className="text-[#7a8794]">Nada programado.</p>}
        </Bloque>
      </div>
      <p className="border-t border-[#aab4be] bg-[#d5dbe1] px-3 py-1 text-[12px] text-[#33404d]">Datos ficticios. Nada se registra en sistemas reales ni se contacta a socios reales.</p>
    </section>
  )
}

/* ───────────── Resumen y línea de tiempo al terminar ───────────── */

export function ResumenLlamada({ resumen, eventos, simulada }) {
  const [paso, setPaso] = useState(-1) // índice del evento resaltado al reproducir
  const lista = useRef(null)
  useEffect(() => {
    if (paso < 0) return
    lista.current?.children[paso]?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
    if (paso >= eventos.length - 1) {
      const t = setTimeout(() => setPaso(-1), 1400)
      return () => clearTimeout(t)
    }
    const t = setTimeout(() => setPaso((p) => p + 1), 750)
    return () => clearTimeout(t)
  }, [paso, eventos.length])

  const filas = [
    ['Motivo de la llamada', resumen.motivo],
    ['Información confirmada', resumen.confirmada],
    ['Solicitud del socio', resumen.solicitud],
    ['Acuerdo propuesto', resumen.acuerdo],
    ['Acciones realizadas', resumen.acciones.length ? resumen.acciones : 'Ninguna.'],
    ['Seguimiento pendiente', resumen.seguimiento],
    ['Intervención humana requerida', resumen.humano],
    ['Duración', resumen.duracion],
  ]
  return (
    <section className="animate-rise grid items-start gap-4 rounded-xl border border-line bg-white p-5 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]" data-resumen>
      <div className="min-w-0">
        <h2 className="text-[20px] font-semibold text-ink">Resumen de la llamada</h2>
        <p className="mt-0.5 text-[14px] text-muted">{simulada ? 'Simulación guiada: no hubo voz real.' : 'Llamada con voz real sobre datos ficticios.'} No se guardó el audio.</p>
        <dl className="mt-3 divide-y divide-line">
          {filas.map(([k, v]) => (
            <div key={k} className="grid grid-cols-[minmax(0,190px)_minmax(0,1fr)] gap-3 py-2.5">
              <dt className="text-[14.5px] text-muted">{k}</dt>
              <dd className="text-[15.5px] leading-snug text-ink">
                {Array.isArray(v) ? (
                  <ul className="space-y-0.5">
                    {v.map((x) => (
                      <li key={x}>{x}</li>
                    ))}
                  </ul>
                ) : (
                  v
                )}
              </dd>
            </div>
          ))}
        </dl>
      </div>
      <div className="min-w-0">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-[17px] font-semibold text-ink">Línea de tiempo</h3>
          <button type="button" onClick={() => setPaso(0)} disabled={paso >= 0 || !eventos.length} className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line px-3 text-[14px] font-medium text-ink transition-colors hover:bg-subtle disabled:opacity-40">
            <Play size={14} aria-hidden /> {paso >= 0 ? 'Reproduciendo…' : 'Reproducir'}
          </button>
        </div>
        <ol ref={lista} className="mt-2 max-h-[380px] divide-y divide-line overflow-y-auto rounded-lg border border-line" data-linea-tiempo>
          {eventos.map((e, i) => (
            <li key={i} className={`grid grid-cols-[52px_minmax(0,1fr)] gap-2 px-3 py-2 transition-colors duration-200 ${i === paso ? 'bg-brand-tint' : ''}`} aria-current={i === paso || undefined}>
              <span className="num text-[13px] leading-[22px] text-muted">{reloj(e.t)}</span>
              <span className="min-w-0">
                <span className={`block text-[12px] font-semibold uppercase tracking-[0.05em] ${e.tipo === 'sistema' ? 'text-brand' : e.tipo === 'aviso' ? 'text-amber-700' : 'text-muted'}`}>{e.quien}</span>
                <span className="block text-[14.5px] leading-snug text-ink">{e.texto}</span>
              </span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
