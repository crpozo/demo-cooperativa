import { useEffect, useRef, useState } from 'react'
import { BadgeCheck, Check, Clock, Mic, Square } from 'lucide-react'
import AgentHeader from '../components/Pipeline.jsx'
import CoreWindow from '../components/CoreWindow.jsx'
import Phone from '../components/Phone.jsx'
import Qr from '../components/Qr.jsx'
import { Approval, Stamp, SubTabs } from '../components/ui.jsx'
import { useAgent, useAgentShell } from '../agent/AgentContext.jsx'
import { COBRANZA as C, VISTAS, VOZ as V } from '../data/collections.js'
import { VOZ_REAL, escuchar } from '../lib/assembly.js'

export default function CollectionsTab({ view, onView }) {
  const selector = <SubTabs options={VISTAS} value={view} onChange={onView} />
  return (
    <>
      <div className={view === 'preventiva' ? 'animate-rise' : 'hidden'}>
        <Preventiva selector={selector} />
      </div>
      <div className={view === 'voz' ? 'animate-rise' : 'hidden'}>
        <NotaDeVoz selector={selector} />
      </div>
    </>
  )
}

const CORE_COB = [{ id: 'car', label: 'Cartera' }, { id: 'his', label: 'Historial de pagos' }, { id: 'pol', label: 'Políticas' }]

function Preventiva({ selector }) {
  const [msgs, setMsgs] = useState([])
  const [composer, setComposer] = useState('')
  const [typing, setTyping] = useState(null)
  const [cuotas, setCuotas] = useState(0)
  const [politica, setPolitica] = useState(false)
  const [acuerdo, setAcuerdo] = useState({})
  const [compromiso, setCompromiso] = useState(false)
  const [pidiendo, setPidiendo] = useState(false)
  const [decision, setDecision] = useState(null)
  const agent = useAgent('cobranza-preventiva', { needs: 'forms' })
  const { emitir } = useAgentShell()
  const voz = (patch) => setMsgs((m) => m.map((x) => (x.id === 'voz' ? { ...x, ...patch } : x)))
  const confirmar = () => setMsgs((m) => [...m, { id: 'ok', from: 'out', text: C.confirmacion, time: '10:16' }])

  const play = () => {
    setMsgs([])
    setComposer('')
    setTyping(null)
    setCuotas(0)
    setPolitica(false)
    setAcuerdo({})
    setCompromiso(false)
    setPidiendo(false)
    setDecision(null)
    agent.start(async (a) => {
      await a.stage(1, `Cuota vencida hace 8 días: ${C.socio} · ${C.cuota}`)
      await a.go('mora', 'detectando mora')
      await a.wait(900)

      await a.stage(2, 'Escribiendo un mensaje empático por WhatsApp…')
      await a.go('redactor-cob', 'escribiendo')
      await a.click()
      await a.type(C.saludo, setComposer, 1700)
      await a.wait(250)
      setComposer('')
      setMsgs([{ id: 'hola', from: 'out', text: C.saludo, time: '10:14' }])
      await a.wait(500)
      setTyping('in')
      a.say('El socio responde con una nota de voz…')
      await a.wait(1100)
      setTyping(null)
      setMsgs((m) => [...m, { id: 'voz', from: 'in', kind: 'voice', dur: '0:07', playing: true, transcript: '', time: '10:15' }])
      await a.go('telefono-cob', 'transcribiendo')
      await a.type(C.voz, (t) => voz({ transcript: t }), 1900)
      voz({ playing: false })

      await a.stage(3, 'Revisando el historial de pagos y la política de tolerancia…')
      await a.go('historial', 'revisando pagos')
      for (let i = 1; i <= 12; i++) {
        setCuotas(i)
        await a.wait(95)
      }
      await a.observar('politica', 'verificando política', 450)
      setPolitica(true)
      a.resultado('politica')
      await a.evidencia(650)

      await a.stage(4, 'Calculando el acuerdo de pago para el viernes…')
      await a.serie(C.acuerdo, async (f) => {
        await a.go(`ac-${f.id}`, 'calculando')
        await a.click()
        await a.type(f.valor, (v) => setAcuerdo((s) => ({ ...s, [f.id]: v })), 340)
      })
      await a.actuar('compromiso', 'preparando el acuerdo')
      setCompromiso(true)
      a.resultado('compromiso')
      await a.wait(700)
      a.hide()
      if (a.perms().auto) {
        setDecision('auto')
        confirmar()
        a.done('Acuerdo registrado sin revisión humana')
      } else {
        setPidiendo(true)
        a.awaiting()
      }
    })
  }

  const decidir = (d) => {
    setDecision(d)
    if (d === 'approved') confirmar()
    agent.finish(d === 'approved' ? 'Acuerdo aprobado · compromiso registrado y socio notificado' : 'Caso derivado a un gestor de cobranza')
  }
  const aprobado = decision === 'approved' || decision === 'auto'

  return (
    <div className="space-y-4">
      <AgentHeader agent={agent} onPlay={play} extra={selector} title="Cobranza preventiva" description={`${C.socio} · microcrédito ${C.operacion} · día 8 de mora`} stages={C.etapas} impact={C.impacto} />

      <div className="grid items-start gap-4 md:grid-cols-[236px_minmax(0,1fr)] xl:grid-cols-[236px_minmax(0,1fr)_minmax(0,292px)]">
        <div data-agent="telefono-cob" className={agent.on('telefono-cob') ? 'agent-focus !rounded-[36px]' : ''}>
          <Phone name={C.socio} initials="JP" status="socio · en línea" messages={msgs} typing={typing} composer={composer} composerAgentId="redactor-cob" className="h-[480px] max-w-[236px]">
            {!msgs.length && !composer && <p className="mx-auto mt-6 max-w-[85%] text-center text-[12px] leading-snug text-zinc-500">El agente contactará al socio con un mensaje empático, no con una llamada de cobro.</p>}
          </Phone>
        </div>

        <CoreWindow url={`core.coacpolitecnica.fin.ec/cobranza/${C.operacion}`} tabs={CORE_COB} active="his">
          <dl data-agent="mora" className={`grid grid-cols-2 gap-x-4 gap-y-2 border-b border-zinc-200 px-3.5 py-3 sm:grid-cols-4 ${agent.on('mora') ? 'agent-focus' : ''}`}>
            {C.resumen.map((r) => (
              <div key={r.k}>
                <dt className="whitespace-nowrap text-[12.5px] font-medium text-muted">{r.k}</dt>
                <dd className={`num text-[16px] font-semibold ${r.alerta ? 'text-amber-700' : 'text-ink'}`}>{r.v}</dd>
              </div>
            ))}
          </dl>

          <div data-agent="historial" className={`border-b border-zinc-200 px-3.5 py-3 ${agent.on('historial') ? 'agent-focus' : ''}`}>
            <div className="flex items-baseline justify-between gap-3">
              <p className="text-[14px] font-semibold text-ink">Historial de pagos</p>
              <p className="text-[13px] text-zinc-600">{cuotas >= 12 ? <span className="animate-rise"><span className="num font-semibold text-ink">11 de 12</span> cuotas puntuales</span> : 'Sin revisar'}</p>
            </div>
            <ol className="mt-2 grid grid-cols-12 gap-1" aria-label="Cuotas pagadas">
              {Array.from({ length: 12 }, (_, i) => {
                const visto = cuotas > i
                const tarde = i === 11
                return (
                  <li key={i} className={`grid h-9 place-items-center rounded-md border text-[11.5px] transition-colors duration-200 ${!visto ? 'border-zinc-200 bg-zinc-50 text-zinc-300' : tarde ? 'border-amber-300 bg-amber-50 text-amber-700' : 'border-emerald-200 bg-emerald-50 text-emerald-700'}`}>
                    {visto ? tarde ? <Clock size={12} aria-label="Cuota 12 con 8 días de atraso" /> : <Check size={12} strokeWidth={3} aria-label={`Cuota ${i + 1} puntual`} /> : <span className="num">{i + 1}</span>}
                  </li>
                )
              })}
            </ol>
          </div>

          <div data-agent="politica" className={`flex items-start justify-between gap-3 border-b border-zinc-200 px-3.5 py-3 ${agent.on('politica') ? 'agent-focus' : ''}`}>
            <div className="min-w-0">
              <p className="text-[14px] font-semibold text-ink">Política de tolerancia</p>
              <p className="mt-0.5 text-[13.5px] leading-snug text-zinc-600">{C.politica}</p>
              <p className="mt-0.5 text-[11px] uppercase tracking-wider text-muted">Manual de cobranza Sec. 4.1 · referencia ilustrativa</p>
            </div>
            {politica ? (
              <span className="animate-rise flex shrink-0 items-center gap-1 rounded-md bg-emerald-50 px-1.5 py-0.5 text-[13px] font-medium text-emerald-700">
                <Check size={12} strokeWidth={3} aria-hidden /> Cumple
              </span>
            ) : (
              <span className="shrink-0 text-[13px] text-zinc-300">Pendiente</span>
            )}
          </div>

          <div className="grid gap-3 px-3.5 py-3 sm:grid-cols-3">
            {C.acuerdo.map((f) => (
              <div key={f.id}>
                <label htmlFor={`ac-${f.id}`} className="whitespace-nowrap text-[13px] font-medium text-muted">
                  {f.label}
                </label>
                <input
                  id={`ac-${f.id}`}
                  data-agent={`ac-${f.id}`}
                  value={acuerdo[f.id] ?? ''}
                  onChange={(e) => setAcuerdo((s) => ({ ...s, [f.id]: e.target.value }))}
                  placeholder="—"
                  className={`mt-1 h-9 w-full rounded-md border px-2.5 text-[14px] text-ink placeholder:text-zinc-300 focus:border-zinc-400 focus:outline-none ${f.mono ? 'num' : ''} ${agent.on(`ac-${f.id}`) ? 'agent-focus border-brand' : 'border-zinc-200'}`}
                />
              </div>
            ))}
          </div>
        </CoreWindow>

        <div className="space-y-3 md:col-span-2 xl:col-span-1">
          <article data-agent="compromiso" className={`overflow-hidden rounded-xl border bg-white shadow-[0_12px_32px_-18px_rgba(9,9,11,0.3)] ${agent.on('compromiso') ? 'agent-focus border-brand' : 'border-zinc-300/80'}`}>
            <header className="flex items-start justify-between gap-3 border-b-2 border-ink px-4 py-2.5">
              <div>
                <p className="text-[11px] uppercase tracking-[0.06em] text-muted">COAC Politécnica · Cobranza</p>
                <h2 className="text-[16px] font-semibold text-ink">Compromiso de pago</h2>
              </div>
              <p className="num whitespace-nowrap text-[13px] font-semibold text-ink">CP-2026-1184</p>
            </header>
            {compromiso ? (
              <dl className="animate-rise space-y-2 px-4 py-3 text-[14px]">
                {[
                  ['Socio', C.socio],
                  ['Pagará', `${C.cuota} el viernes 18/12/2026`],
                  ['Recargo moratorio', '$0.00 (exonerado por historial)'],
                  ['Evidencia', 'Nota de voz 0:07 transcrita'],
                ].map(([k, v]) => (
                  <div key={k}>
                    <dt className="text-[11px] uppercase tracking-wider text-muted">{k}</dt>
                    <dd className="font-medium text-ink">{v}</dd>
                  </div>
                ))}
              </dl>
            ) : (
              <p className="px-4 py-8 text-center text-[13.5px] text-muted">El compromiso aparece aquí cuando el agente calcula el acuerdo.</p>
            )}
            <footer className="flex min-h-[44px] items-center justify-between gap-3 border-t border-zinc-200 bg-subtle px-4 py-2">
              <p className="text-[12.5px] text-muted">Canal: WhatsApp</p>
              {compromiso && (decision === 'rejected' ? <Stamp tone="red">Derivado a gestor</Stamp> : <Stamp tone={aprobado ? 'green' : 'amber'}>{aprobado ? 'Registrado' : 'Propuesto'}</Stamp>)}
            </footer>
          </article>

          {(pidiendo || decision) && (
            <Approval
              description="Registrar el acuerdo de pago para el viernes 18/12 sin recargo moratorio y confirmarlo al socio."
              approveLabel="Aprobar acuerdo"
              rejectLabel="Derivar a gestor"
              decision={decision}
              onApprove={() => decidir('approved')}
              onReject={() => decidir('rejected')}
              done="Acuerdo registrado. El socio recibió la confirmación por WhatsApp (envío simulado)."
              rejected="Derivado a un gestor de cobranza. El agente no registró el acuerdo."
            />
          )}
        </div>
      </div>
    </div>
  )
}

const CORE_VOZ = [{ id: 'soc', label: 'Socio' }, { id: 'pro', label: 'Productos' }, { id: 'cer', label: 'Certificados' }]

function NotaDeVoz({ selector }) {
  const [msgs, setMsgs] = useState([])
  const [typing, setTyping] = useState(null)
  const [otp, setOtp] = useState('')
  const [verificada, setVerificada] = useState(false)
  const [filas, setFilas] = useState(0)
  const [cert, setCert] = useState(null) // { texto, firmado, emitido }
  const [vivo, setVivo] = useState(null) // null | 'conectando' | 'escuchando' (micrófono real)
  const [aviso, setAviso] = useState('')
  const sesion = useRef(null)
  const agent = useAgent('cobranza-voz', { needs: 'forms' })
  const voz = (patch) => setMsgs((m) => m.map((x) => (x.id === 'voz' ? { ...x, ...patch } : x)))

  useEffect(() => () => sesion.current?.stop(), [])

  /** `real`: la nota de voz se graba con el micrófono y la transcribe AssemblyAI en vivo. */
  const play = (real = false) => {
    sesion.current?.stop()
    setVivo(null)
    setAviso('')
    setMsgs([])
    setTyping(null)
    setOtp('')
    setVerificada(false)
    setFilas(0)
    setCert(null)
    agent.start(async (a) => {
      await a.stage(1, real ? 'Hable ahora, como si enviara una nota de voz. El agente escribe lo que usted dice…' : 'Escuchando y transcribiendo la nota de voz de la socia…')
      setMsgs([{ id: 'voz', from: 'out', kind: 'voice', dur: real ? '0:00' : '0:12', playing: true, transcript: '', time: '15:02' }])
      await a.go('telefono-voz', real ? 'escuchando' : 'transcribiendo')
      let dicho = null
      if (real) {
        a.hide()
        // Evento real: el micrófono y la transcripción son una integración en vivo, no simulada.
        emitir('cobranza-voz', { tipo: 'herramienta', n: 1, vivo: true, nombre: 'voz.transcribir_en_vivo', texto: 'Micrófono abierto: transcripción en tiempo real' })
        try {
          sesion.current = escuchar({ onText: (t) => voz({ transcript: t }), onState: setVivo })
          dicho = await sesion.current.done
        } catch (e) {
          setAviso(e?.name === 'NotAllowedError' ? 'El navegador no dio permiso para usar el micrófono.' : 'No se pudo conectar con el servicio de voz.')
        }
        sesion.current = null
        setVivo(null)
      }
      if (dicho?.texto) {
        emitir('cobranza-voz', { tipo: 'herramienta', n: 1, vivo: true, nombre: 'voz.transcribir_en_vivo', texto: `Transcripción recibida (${dicho.segundos} s de audio)` })
        voz({ playing: false, transcript: dicho.texto, dur: `0:${String(Math.min(dicho.segundos, 59)).padStart(2, '0')}` })
        await a.wait(600)
      } else {
        if (real) a.say('No se escuchó nada por el micrófono: el agente usa la nota de voz de ejemplo…')
        voz({ dur: '0:12' })
        await a.type(V.voz, (t) => voz({ transcript: t }), 2400)
        voz({ playing: false })
      }

      await a.stage(2, 'Validando la identidad con un código de verificación…')
      setTyping('in')
      await a.wait(700)
      setTyping(null)
      setMsgs((m) => [...m, { id: 'pide', from: 'in', text: V.pideOtp, time: '15:02' }])
      await a.wait(900)
      setMsgs((m) => [...m, { id: 'otp', from: 'out', text: V.otp, time: '15:03' }])
      await a.go('otp', 'validando el código')
      await a.type(V.otp, setOtp, 600)
      await a.wait(250)
      setVerificada(true)
      await a.wait(500)

      await a.stage(3, 'Consultando sus productos en el sistema…')
      for (let i = 1; i <= V.posicion.length; i++) {
        await a.go(`pos-${i - 1}`, 'consultando')
        setFilas(i)
        await a.wait(280)
      }

      await a.stage(4, 'Generando el certificado bancario…')
      setCert({ texto: '' })
      await a.go('cert-texto', 'redactando')
      await a.type(V.certificado, (t) => setCert((c) => ({ ...c, texto: t })), 1700)
      await a.go('cert-firma', 'firmando')
      await a.click()
      setCert((c) => ({ ...c, firmado: true }))
      await a.wait(500)
      setCert((c) => ({ ...c, emitido: true }))
      await a.wait(500)
      await a.go('telefono-voz', 'enviando')
      setMsgs((m) => [...m, { id: 'doc', from: 'in', kind: 'doc', preview: 'Certificado bancario', label: 'Certificado.pdf', text: V.respuesta, time: '15:03' }])
      await a.wait(500)
      a.done('Certificado emitido y enviado por WhatsApp (envío simulado) · identidad verificada con un código')
    })
  }

  return (
    <div className="space-y-4">
      <AgentHeader agent={agent} onPlay={() => play(false)} extra={selector} title="Atención por nota de voz" description={`${V.socia} · 71 años · inclusión financiera sin apps ni formularios`} stages={V.etapas} impact={V.impacto} />

      <div className="grid items-start gap-4 md:grid-cols-[236px_minmax(0,1fr)] xl:grid-cols-[236px_minmax(0,1fr)_minmax(0,300px)]">
        <div>
          <div data-agent="telefono-voz" className={agent.on('telefono-voz') ? 'agent-focus !rounded-[36px]' : ''}>
            <Phone name="Coop. Politécnica" initials="CP" status="cuenta oficial" messages={msgs} typing={typing} scrollKey={vivo} className="h-[480px] max-w-[236px]">
              {!msgs.length && <p className="mx-auto mt-6 max-w-[85%] text-center text-[12px] leading-snug text-zinc-500">La socia no escribe: solo envía una nota de voz, como a un familiar.</p>}
              {vivo && (
                <div className="animate-rise space-y-1.5 pt-1 text-center">
                  <p className="flex items-center justify-center gap-1.5 text-[12.5px] font-medium text-red-700">
                    <span className="h-2 w-2 animate-pulse-dot rounded-full bg-red-600" aria-hidden />
                    {vivo === 'escuchando' ? 'Grabando: hable ahora' : 'Preparando el micrófono…'}
                  </p>
                  {vivo === 'escuchando' && (
                    <button type="button" onClick={() => sesion.current?.stop()} className="mx-auto flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-[12.5px] font-medium text-ink shadow-sm transition-colors hover:bg-zinc-50">
                      <Square size={10} fill="currentColor" aria-hidden /> Terminé de hablar
                    </button>
                  )}
                </div>
              )}
            </Phone>
          </div>
          {VOZ_REAL && (
            <div className="mx-auto mt-3 max-w-[236px] text-center">
              <button
                type="button"
                onClick={() => play(true)}
                disabled={agent.running || !!agent.blocked}
                className="inline-flex h-9 w-full items-center justify-center gap-2 rounded-lg border border-brand bg-white px-3 text-[14.5px] font-medium text-brand transition-colors hover:bg-brand-tint disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Mic size={14} aria-hidden /> Probar con mi voz
              </button>
              <p className="mt-1.5 text-[12.5px] leading-snug text-muted">{aviso || 'Diga, por ejemplo: «Buenas tardes, necesito mi certificado bancario».'}</p>
            </div>
          )}
        </div>

        <CoreWindow url="core.coacpolitecnica.fin.ec/socios/20418/posicion" tabs={CORE_VOZ} active="soc">
          <div data-agent="otp" className={`flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 px-3.5 py-3 ${agent.on('otp') ? 'agent-focus' : ''}`}>
            <div>
              <p className="text-[14px] font-semibold text-ink">Validación de identidad</p>
              <p className="text-[13px] text-zinc-600">Código de un solo uso enviado por SMS</p>
            </div>
            <div className="flex items-center gap-3">
              <div className="flex gap-1" aria-label="Código de verificación">
                {Array.from({ length: 6 }, (_, i) => (
                  <span key={i} className={`num grid h-8 w-7 place-items-center rounded-md border text-[16px] font-semibold ${otp[i] ? (verificada ? 'border-emerald-300 bg-emerald-50 text-emerald-700' : 'border-brand text-ink') : 'border-zinc-200 text-zinc-300'}`}>
                    {otp[i] ?? '·'}
                  </span>
                ))}
              </div>
              {verificada && (
                <span className="animate-rise flex items-center gap-1 text-[13.5px] font-medium text-emerald-700">
                  <BadgeCheck size={14} aria-hidden /> Verificada
                </span>
              )}
            </div>
          </div>
          <ul>
            {V.posicion.map((p, i) => (
              <li key={p.k} data-agent={`pos-${i}`} className={`flex items-center justify-between gap-4 border-b border-zinc-100 px-3.5 py-3 last:border-0 ${agent.on(`pos-${i}`) ? 'agent-focus' : ''}`}>
                <div className="min-w-0">
                  <p className="text-[14px] font-medium text-ink">{p.k}</p>
                  <p className="text-[13px] text-muted">{filas > i ? p.nota : 'Requiere identidad verificada'}</p>
                </div>
                {filas > i ? <p className="animate-rise num whitespace-nowrap text-[17px] font-semibold text-ink">{p.v}</p> : <span className="h-4 w-20 rounded bg-zinc-100" />}
              </li>
            ))}
          </ul>
          <p className="border-t border-zinc-200 bg-subtle px-3.5 py-2 text-[13px] text-muted">Trámite de autoservicio: la identidad verificada con un código reemplaza la aprobación de un funcionario.</p>
        </CoreWindow>

        <article className="overflow-hidden rounded-xl border border-zinc-300/80 bg-white shadow-[0_12px_32px_-18px_rgba(9,9,11,0.3)] md:col-span-2 xl:col-span-1">
          <header className="flex items-center justify-between gap-3 border-b-2 border-brand px-4 py-3">
            <div className="flex items-center gap-2.5">
              <span className="grid h-8 w-8 place-items-center rounded-lg bg-brand text-[16px] font-bold text-white">P</span>
              <div className="leading-tight">
                <p className="text-[14px] font-semibold text-ink">COAC Politécnica</p>
                <p className="text-[11.5px] text-muted">Ahorro y Crédito · Seg. 2</p>
              </div>
            </div>
            <p className="num shrink-0 whitespace-nowrap text-right text-[12px] text-muted">
              CB-2026-08841
              <br />
              11/12/2026
            </p>
          </header>
          <div className="px-4 py-3">
            <h2 className="text-center text-[14.5px] font-semibold uppercase tracking-[0.14em] text-ink">Certificado bancario</h2>
            <div data-agent="cert-texto" className={`mt-2.5 min-h-[108px] rounded-md ${agent.on('cert-texto') ? 'agent-focus' : ''}`}>
              {cert ? (
                <p className={`text-[14px] leading-relaxed text-ink ${agent.on('cert-texto') ? 'caret' : ''}`}>{cert.texto}</p>
              ) : (
                <div className="space-y-2 pt-1" aria-label="Pendiente">
                  {[100, 94, 98, 60].map((w) => (
                    <span key={w} className="block h-2.5 rounded bg-zinc-100" style={{ width: `${w}%` }} />
                  ))}
                </div>
              )}
            </div>
            <p className="mt-2 text-[13px] text-zinc-600">Quito, 11 de diciembre de 2026.</p>
          </div>
          <footer className="flex items-end justify-between gap-3 border-t border-zinc-200 bg-subtle px-4 py-3">
            <div data-agent="cert-firma" className={`min-w-0 rounded-md ${agent.on('cert-firma') ? 'agent-focus' : ''}`}>
              <div className={cert?.firmado ? '' : 'opacity-25'}>
                <Qr size={52} />
              </div>
              <p className={`mt-1 flex items-center gap-1 text-[12px] font-medium ${cert?.firmado ? 'text-emerald-700' : 'text-zinc-400'}`}>
                <BadgeCheck size={12} aria-hidden /> {cert?.firmado ? 'Firma electrónica verificada' : 'Sin firmar'}
              </p>
            </div>
            {cert?.emitido ? <Stamp tone="green">Emitido</Stamp> : <p className="text-[11.5px] uppercase tracking-wider text-muted">Documento simulado</p>}
          </footer>
        </article>
      </div>
    </div>
  )
}
