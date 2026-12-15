import { useState } from 'react'
import { AlertTriangle, ArrowRight, BadgeCheck, Check, Lock, ScanLine, X } from 'lucide-react'
import AgentHeader from '../components/Pipeline.jsx'
import CoreWindow from '../components/CoreWindow.jsx'
import Phone from '../components/Phone.jsx'
import CreditDoc from '../components/CreditDocs.jsx'
import { Approval, Pill } from '../components/ui.jsx'
import { useAgent } from '../agent/AgentContext.jsx'
import { useCountUp } from '../lib/useCountUp.js'
import { CALCULADOS, CAMPOS, CHAT, DOCUMENTOS, ETAPAS, IMPACTO, REQUISITOS, SCORES, SOLICITUD, planillaDisponible } from '../data/credit.js'
import { fmtUSD } from '../lib/format.js'

const campo = (id) => CAMPOS.find((c) => c.id === id)
const CON_PLANILLA = planillaDisponible(REQUISITOS)
const CORE_TABS = [{ id: 'exp', label: 'Expediente' }, { id: 'sco', label: 'Scoring' }, { id: 'gar', label: 'Garantías' }, { id: 'his', label: 'Historial' }]

export default function CreditTab() {
  const [chat, setChat] = useState(CHAT.inicial)
  const [typing, setTyping] = useState(null)
  const [doc, setDoc] = useState('cedula')
  const [scan, setScan] = useState(false)
  const [cajas, setCajas] = useState({})
  const [inspeccion, setInspeccion] = useState(false)
  const [valores, setValores] = useState({})
  const [listos, setListos] = useState({})
  const [scores, setScores] = useState({})
  const [pidiendo, setPidiendo] = useState(false)
  const [decision, setDecision] = useState(null)
  const agent = useAgent('credito', { needs: 'forms' })

  const play = () => {
    setChat(CHAT.inicial)
    setTyping(null)
    setDoc('cedula')
    setScan(false)
    setCajas({})
    setInspeccion(false)
    setValores({})
    setListos({})
    setScores({})
    setPidiendo(false)
    setDecision(null)
    agent.start(async (a) => {
      const escribir = async (id, etiqueta = 'escribiendo', origen) => {
        const c = campo(id)
        if (origen) a.transfer(origen, `campo-${id}`)
        await a.go(`campo-${id}`, etiqueta)
        await a.click()
        await a.type(c.valor, (v) => setValores((s) => ({ ...s, [id]: v })), 380)
        setListos((s) => ({ ...s, [id]: true }))
      }

      await a.stage(1, 'Recibiendo los documentos del socio por WhatsApp…')
      await a.go('telefono', 'leyendo chat')
      setTyping('out')
      await a.wait(700)
      for (const m of CHAT.adjuntos) {
        setChat((c) => [...c, m])
        await a.wait(420)
      }
      setTyping('in')
      await a.wait(800)
      setTyping(null)
      setChat((c) => [...c, CHAT.recibido])
      await a.wait(500)

      for (const d of DOCUMENTOS) {
        const planilla = d.id === 'planilla'
        if (planilla && !CON_PLANILLA) {
          await a.stage(2, 'Planilla no disponible: falta código dactilar o autorización de datos')
          await a.go('doc-planilla', 'sin acceso')
          setDoc(d.id)
          await a.wait(1200)
          continue
        }
        await a.stage(2, planilla ? 'Código dactilar y autorización de datos verificados: consultando la planilla…' : `Leyendo ${d.nombre}…`)
        await a.go(`doc-${d.id}`, planilla ? 'consultando' : 'abriendo')
        await a.click()
        setDoc(d.id)
        setScan(true)
        await a.wait(850)
        // Los primeros datos se muestran con detalle; el resto se completa más rápido y sin ir y venir.
        await a.serie(d.campos, async (id, i, breve) => {
          const c = campo(id)
          a.say(breve ? `Completando ${c.label.toLowerCase()} desde el documento…` : `${c.label} leído con ${c.conf}% de certeza`)
          if (!breve) await a.go(`det-${id}`, 'detectando')
          setCajas((s) => ({ ...s, [id]: true }))
          await a.wait(260)
          await escribir(id, 'escribiendo', `det-${id}`)
        }, d.id === DOCUMENTOS[0].id ? 2 : 1)
        setScan(false)
      }
      a.say('Calculando cuota y capacidad de pago…')
      await a.serie(CALCULADOS, (id) => escribir(id, 'calculando'), 1)

      await a.stage(3, 'Calculando Scoring Dual: buró y comportamiento transaccional…')
      await a.go('scoring', 'calculando')
      setScores({ buro: SCORES.buro.valor })
      await a.wait(800)
      setScores({ buro: SCORES.buro.valor, ia: SCORES.ia.valor })
      await a.wait(1000)

      await a.stage(4, 'Registrando la propuesta en el sistema…')
      a.hide()
      await a.wait(450)
      if (a.perms().auto) {
        setDecision('auto')
        setChat((c) => [...c, CHAT.aprobado])
        a.done('Preaprobación ejecutada sin revisión humana')
      } else {
        setPidiendo(true)
        a.awaiting()
      }
    })
  }

  const decidir = (d) => {
    setDecision(d)
    if (d === 'approved') setChat((c) => [...c, CHAT.aprobado])
    agent.finish(d === 'approved' ? 'Preaprobado con tu firma · el socio ya fue notificado' : 'Preaprobación rechazada · nada se registró')
  }

  const elegirDoc = (id) => {
    if (agent.running) return
    setDoc(id)
    setInspeccion(true)
  }

  const ctx = { campo, requisitos: REQUISITOS, shown: (id) => cajas[id] || (inspeccion && !agent.running) }
  const detectados = CAMPOS.filter((c) => c.doc === doc && ctx.shown(c.id)).length

  return (
    <div className="space-y-4">
      <AgentHeader
        agent={agent}
        onPlay={play}
        title="Solicitud de microcrédito"
        description={
          <>
            {SOLICITUD.socio} · Socio N.º <span className="num">{SOLICITUD.numeroSocio}</span>{' '}
            {REQUISITOS.autorizacionDatos.vigente && (
              <Pill tone="green" icon={BadgeCheck} className="mx-0.5 align-middle">
                Autorización de datos vigente
              </Pill>
            )}{' '}
            · {SOLICITUD.producto} · <span className="num">{fmtUSD(SOLICITUD.monto)}</span> a <span className="num">{SOLICITUD.plazo}</span> meses
          </>
        }
        stages={ETAPAS}
        impact={IMPACTO}
      />

      <div className="grid items-start gap-4 md:grid-cols-[216px_minmax(0,1fr)] xl:grid-cols-[216px_minmax(0,320px)_minmax(0,1fr)] min-[1500px]:grid-cols-[216px_minmax(0,430px)_minmax(0,1fr)]">
        <div data-agent="telefono" className={`rounded-[36px] ${agent.on('telefono') ? 'agent-focus !rounded-[36px]' : ''}`}>
          <Phone name="Carlos Mendoza" initials="CM" status="socio · en línea" messages={chat} typing={typing} className="h-[452px] max-w-[216px]" />
        </div>

        <section data-zona="Documentos del socio" className="min-w-0 overflow-hidden rounded-xl border border-line bg-white">
          <div className="flex items-center justify-between gap-2 border-b border-line px-3 py-2">
            <p className="flex items-center gap-1.5 text-[14.5px] font-semibold text-ink">
              <ScanLine size={14} strokeWidth={1.75} aria-hidden /> Documentos del socio
            </p>
            <p className="num text-[12.5px] text-muted">{detectados ? `${detectados} datos detectados` : 'Clic para inspeccionar'}</p>
          </div>
          <div className="flex gap-1 border-b border-line bg-subtle p-1.5" role="tablist" aria-label="Documentos">
            {DOCUMENTOS.map((d) => (
              <button
                key={d.id}
                role="tab"
                aria-selected={d.id === doc}
                data-agent={`doc-${d.id}`}
                onClick={() => elegirDoc(d.id)}
                className={`flex-auto whitespace-nowrap rounded-md px-2 py-1.5 text-[13px] font-medium transition-colors ${d.id === doc ? 'bg-white text-ink shadow-sm' : 'text-muted hover:text-ink'}`}
              >
                {d.id === 'planilla' && !CON_PLANILLA && <Lock size={10} className="mr-1 inline align-[-1px]" aria-hidden />}
                {d.nombre}
              </button>
            ))}
          </div>
          {doc === 'planilla' && (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-line px-3 py-1.5 text-[12.5px] text-zinc-700" aria-label="Requisitos para usar la planilla">
              <span className="text-[11px] uppercase tracking-wider text-muted">Requisitos</span>
              <Requisito ok={Boolean(REQUISITOS.codigoDactilar)}>
                Código dactilar {REQUISITOS.codigoDactilar && <span className="num font-medium text-ink">{REQUISITOS.codigoDactilar}</span>}
              </Requisito>
              <Requisito ok={Boolean(REQUISITOS.autorizacionDatos?.vigente)}>
                Autorización de datos {REQUISITOS.autorizacionDatos?.vigente && <span className="num text-muted">· {REQUISITOS.autorizacionDatos.fecha}</span>}
              </Requisito>
            </div>
          )}
          <div className="relative overflow-hidden bg-zinc-100 px-3 pb-4 pt-5">
            <div key={doc} className="animate-rise mx-auto max-w-[440px]">
              <CreditDoc doc={doc} ctx={ctx} />
            </div>
            {scan && <span className="scan-line" aria-hidden />}
          </div>
        </section>

        <CoreWindow className="md:col-span-2 xl:col-span-1" url={`core.coacpolitecnica.fin.ec/credito/${SOLICITUD.id}`} tabs={CORE_TABS} active="exp">
          <div className="grid grid-cols-6 gap-x-3 gap-y-2 p-3.5">
            {CAMPOS.map((c) => {
              const activo = agent.on(`campo-${c.id}`)
              const listo = listos[c.id]
              const alerta = listo && c.alerta
              return (
                <div key={c.id} className={c.ancho === 2 ? 'col-span-6' : c.fila3 ? 'col-span-2' : 'col-span-3'}>
                  <div className="flex items-center justify-between gap-2">
                    <label htmlFor={`in-${c.id}`} className="whitespace-nowrap text-[13px] font-medium text-muted">
                      {c.label}
                    </label>
                    {listo && (
                      <button
                        type="button"
                        onClick={() => c.doc && elegirDoc(c.doc)}
                        className={`animate-rise num flex shrink-0 items-center gap-1 text-[12px] ${c.doc ? 'text-muted hover:text-ink' : 'cursor-default text-muted'}`}
                        title={c.doc ? 'Ver en el documento origen' : undefined}
                      >
                        {c.n && <span className={`grid h-3.5 w-3.5 place-items-center rounded-sm text-[10px] font-semibold text-white ${c.alerta ? 'bg-amber-600' : 'bg-brand'}`}>{c.n}</span>}
                        {c.conf ? `${c.conf}%` : c.nota}
                      </button>
                    )}
                  </div>
                  <input
                    id={`in-${c.id}`}
                    data-agent={`campo-${c.id}`}
                    value={valores[c.id] ?? ''}
                    onChange={(e) => setValores((s) => ({ ...s, [c.id]: e.target.value }))}
                    placeholder="—"
                    autoComplete="off"
                    className={`mt-1 h-9 w-full rounded-md border px-2.5 text-[14.5px] text-ink transition-colors duration-200 placeholder:text-zinc-300 focus:border-zinc-400 focus:outline-none ${c.mono ? 'num' : ''} ${
                      activo ? 'agent-focus border-brand' : alerta ? 'border-amber-400 bg-amber-50/60' : 'border-zinc-200 bg-white'
                    }`}
                  />
                  {alerta && (
                    <p className="animate-rise mt-1 flex items-start gap-1 text-[13px] leading-snug text-amber-800">
                      <AlertTriangle size={12} className="mt-px shrink-0" aria-hidden /> {c.alerta}
                    </p>
                  )}
                </div>
              )
            })}
          </div>

          <div data-agent="scoring" className={`mx-3.5 grid grid-cols-2 gap-4 rounded-lg border border-zinc-200 p-3 ${agent.on('scoring') ? 'agent-focus border-brand' : ''}`}>
            <Score data={SCORES.buro} valor={scores.buro} color="bg-amber-500" />
            <Score data={SCORES.ia} valor={scores.ia} color="bg-emerald-600" />
            {scores.ia && (
              <p className="animate-rise col-span-2 -mt-1 flex flex-wrap items-center gap-1.5 border-t border-zinc-200 pt-2 text-[13px] font-medium">
                <span className="rounded-md bg-amber-50 px-1.5 py-0.5 text-amber-800">Rechazado en buró</span>
                <ArrowRight size={12} className="text-zinc-400" aria-hidden />
                <span className="rounded-md bg-emerald-50 px-1.5 py-0.5 text-emerald-700">Rescatable con flujo real</span>
              </p>
            )}
          </div>

          <div className="p-3.5">
            {pidiendo || decision ? (
              <Approval
                description="Preaprobar Micro acumulación simple ($4,500) con solicitud de respaldo de dirección."
                decision={decision}
                onApprove={() => decidir('approved')}
                onReject={() => decidir('rejected')}
                done="Preaprobado. Se pidió al socio el respaldo de dirección por WhatsApp."
              />
            ) : (
              <p className="rounded-lg border border-dashed border-zinc-200 px-3 py-2.5 text-center text-[13.5px] text-muted">La decisión se habilita cuando el agente termina. Nada se registra sin tu aprobación.</p>
            )}
          </div>
        </CoreWindow>
      </div>
    </div>
  )
}

function Requisito({ ok, children }) {
  return (
    <span className="flex items-center gap-1 whitespace-nowrap">
      {ok ? <Check size={12} strokeWidth={2.5} className="text-emerald-600" aria-label="Cumple" /> : <X size={12} strokeWidth={2.5} className="text-red-600" aria-label="Falta" />}
      {children}
    </span>
  )
}

function Score({ data, valor, color }) {
  const n = useCountUp(valor ?? 0, 650)
  const pct = valor ? ((valor - SCORES.min) / (SCORES.max - SCORES.min)) * 100 : 0
  return (
    <div className="min-w-0">
      <div className="flex items-baseline justify-between gap-2">
        <p className="whitespace-nowrap text-[13px] font-medium text-muted">{data.label}</p>
        <p className={`num text-[20px] font-semibold leading-none ${valor ? 'text-ink' : 'text-zinc-300'}`}>{valor ? n : '—'}</p>
      </div>
      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-zinc-100">
        <div className={`h-full rounded-full ${color} transition-[width] duration-700 ease-out`} style={{ width: `${pct}%` }} />
      </div>
      <p className={`mt-1 text-[12.5px] ${valor ? 'text-zinc-600' : 'text-zinc-300'}`}>{valor ? data.nota : 'Sin calcular'}</p>
    </div>
  )
}
