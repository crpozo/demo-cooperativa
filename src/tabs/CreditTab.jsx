import { useState } from 'react'
import { AlertTriangle, Check, FileText, Loader2, Play } from 'lucide-react'
import { AgentTag, Approval, Button, Card, CardHeader, Focus, PageHeader, Pill } from '../components/ui.jsx'
import { useAgent } from '../agent/AgentContext.jsx'
import { useCountUp } from '../lib/useCountUp.js'
import { CALCULADOS, CAMPOS, DOCUMENTOS, SCORES, SOLICITUD } from '../data/credit.js'
import { fmtUSD } from '../lib/format.js'

const campo = (id) => CAMPOS.find((c) => c.id === id)
const DESCRIPCION = 'Preaprobar Micro acumulación simple ($4,500) con solicitud de respaldo de dirección.'

export default function CreditTab() {
  const [valores, setValores] = useState({})
  const [listos, setListos] = useState({})
  const [docs, setDocs] = useState({})
  const [scores, setScores] = useState({})
  const [pidiendo, setPidiendo] = useState(false)
  const [decision, setDecision] = useState(null)
  const agent = useAgent('credito', { total: 6, needs: 'forms', play })
  const trabajando = agent.phase === 'running'

  function play() {
    setValores({})
    setListos({})
    setDocs({})
    setScores({})
    setPidiendo(false)
    setDecision(null)
    agent.start(async (a) => {
      const llenar = async (id, etiqueta) => {
        const c = campo(id)
        a.say(`Llenando campo: ${c.label}…`)
        a.focus(`campo-${id}`, etiqueta)
        await a.type(c.valor, (v) => setValores((s) => ({ ...s, [id]: v })), 340)
        setListos((s) => ({ ...s, [id]: true }))
        await a.wait(110)
      }
      for (const [i, d] of DOCUMENTOS.entries()) {
        a.step(i + 1, `Leyendo ${d.archivo}…`)
        a.focus(`doc-${d.id}`, 'Leyendo…')
        setDocs((s) => ({ ...s, [d.id]: 'leyendo' }))
        await a.wait(700)
        for (const id of d.campos) await llenar(id, 'Agente escribiendo…')
        setDocs((s) => ({ ...s, [d.id]: 'leido' }))
      }
      a.step(4, 'Calculando cuota y capacidad de pago…')
      for (const id of CALCULADOS) await llenar(id, 'Calculando…')

      a.step(5, 'Actualizando Scoring Dual…')
      a.focus('scoring', 'Calculando…')
      await a.wait(350)
      setScores({ buro: SCORES.buro.valor })
      await a.wait(750)
      setScores({ buro: SCORES.buro.valor, ia: SCORES.ia.valor })
      await a.wait(950)

      a.step(6, 'Preparando solicitud de aprobación…')
      a.focus(null)
      await a.wait(350)
      if (a.perms().auto) {
        setDecision('auto')
        a.done('Preaprobación ejecutada sin revisión humana')
      } else {
        setPidiendo(true)
        a.awaiting()
      }
    })
  }

  const decidir = (d) => {
    setDecision(d)
    agent.finish(d === 'approved' ? 'Preaprobación registrada con tu firma' : 'Preaprobación rechazada')
  }

  const completos = Object.keys(listos).length
  return (
    <div className="space-y-6">
      <PageHeader
        title="Solicitud de microcrédito"
        description={
          <>
            <span className="num">{SOLICITUD.id}</span> · {SOLICITUD.producto} · <span className="num">{fmtUSD(SOLICITUD.monto)}</span> a{' '}
            <span className="num">{SOLICITUD.plazo}</span> meses
          </>
        }
        right={
          <Button icon={Play} onClick={play} loading={trabajando} disabled={!agent.perms.forms}>
            {trabajando ? 'Agente trabajando' : completos ? 'Ejecutar de nuevo' : 'Ejecutar agente'}
          </Button>
        }
      />

      <div className="grid gap-5 lg:grid-cols-[270px_minmax(0,1fr)]">
        <div className="space-y-5">
          <Card>
            <CardHeader title="Documentos recibidos" description="Enviados por WhatsApp" />
            <ul className="grid grid-cols-3 gap-3 p-4 lg:grid-cols-1">
              {DOCUMENTOS.map((d) => {
                const estado = docs[d.id]
                return (
                  <li key={d.id}>
                    <Focus active={agent.on(`doc-${d.id}`)} label={agent.focus?.label} className="flex flex-col gap-3 border border-zinc-200 p-3 lg:flex-row lg:items-center">
                      <Miniatura leyendo={estado === 'leyendo'} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[13px] font-medium text-ink">{d.nombre}</p>
                        <p className="num hidden truncate text-[11px] text-muted lg:block">{d.archivo}</p>
                        <p className="mt-1 flex items-center gap-1 text-[11.5px] font-medium">
                          {estado === 'leido' ? (
                            <span className="flex items-center gap-1 text-emerald-700">
                              <Check size={12} strokeWidth={2.5} aria-hidden /> Leído
                            </span>
                          ) : estado === 'leyendo' ? (
                            <span className="flex items-center gap-1 text-blue-700">
                              <Loader2 size={12} className="animate-spin" aria-hidden /> Leyendo
                            </span>
                          ) : (
                            <span className="text-muted">Recibido</span>
                          )}
                        </p>
                      </div>
                    </Focus>
                  </li>
                )
              })}
            </ul>
          </Card>

          <Focus active={agent.on('scoring')} label={agent.focus?.label} className="rounded-xl">
            <Card className={agent.on('scoring') ? '!border-blue-600 !bg-transparent' : ''}>
              <CardHeader title="Scoring dual" description="Buró frente a comportamiento real" />
              <div className="space-y-5 p-4">
                <Score data={SCORES.buro} valor={scores.buro} color="bg-amber-500" />
                <Score data={SCORES.ia} valor={scores.ia} color="bg-emerald-600" />
              </div>
            </Card>
          </Focus>
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader
              title="Expediente del socio"
              description="Formulario de solicitud · el agente lo completa desde los documentos"
              right={
                <Pill tone={completos === CAMPOS.length ? 'green' : 'neutral'} icon={completos === CAMPOS.length ? Check : undefined}>
                  <span className="num">
                    {completos}/{CAMPOS.length}
                  </span>{' '}
                  campos
                </Pill>
              }
            />
            <div className="grid gap-x-4 gap-y-4 p-5 sm:grid-cols-2">
              {CAMPOS.map((c) => {
                const activo = agent.on(`campo-${c.id}`)
                const listo = listos[c.id]
                const alerta = listo && c.alerta
                return (
                  <div key={c.id} className={c.ancho === 2 ? 'sm:col-span-2' : ''}>
                    <div className="flex items-baseline justify-between gap-2">
                      <label htmlFor={`in-${c.id}`} className="label">
                        {c.label}
                      </label>
                      {listo && <span className="animate-rise truncate text-[11px] text-muted">{c.fuente}</span>}
                    </div>
                    <div className={`relative mt-1.5 rounded-lg ${activo ? 'agent-focus' : ''}`}>
                      <input
                        id={`in-${c.id}`}
                        value={valores[c.id] ?? ''}
                        onChange={(e) => setValores((s) => ({ ...s, [c.id]: e.target.value }))}
                        placeholder="Pendiente"
                        autoComplete="off"
                        className={`h-9 w-full rounded-lg border px-3 text-[13.5px] text-ink transition-colors duration-200 placeholder:text-zinc-300 focus:border-zinc-400 focus:outline-none ${c.mono ? 'num' : ''} ${
                          activo ? 'border-blue-600 bg-blue-50/30' : alerta ? 'border-amber-400 bg-amber-50/50' : 'border-zinc-200 bg-white'
                        }`}
                      />
                      {activo && <AgentTag>{agent.focus.label}</AgentTag>}
                    </div>
                    {alerta && (
                      <p className="animate-rise mt-1.5 flex items-start gap-1.5 text-[12px] leading-snug text-amber-800">
                        <AlertTriangle size={13} className="mt-px shrink-0" aria-hidden /> {c.alerta}
                      </p>
                    )}
                  </div>
                )
              })}
            </div>
          </Card>

          {(pidiendo || decision) && (
            <Approval
              description={DESCRIPCION}
              decision={decision}
              onApprove={() => decidir('approved')}
              onReject={() => decidir('rejected')}
              done="Preaprobado. Se pidió al socio el respaldo de dirección por WhatsApp."
            />
          )}
        </div>
      </div>
    </div>
  )
}

function Miniatura({ leyendo }) {
  return (
    <span className={`relative grid h-14 w-11 shrink-0 content-start gap-1 overflow-hidden rounded-md border bg-white p-1.5 ${leyendo ? 'border-blue-300' : 'border-zinc-200'}`} aria-hidden>
      <FileText size={12} strokeWidth={1.75} className="text-zinc-400" />
      <span className="h-[3px] w-full rounded bg-zinc-200" />
      <span className="h-[3px] w-4/5 rounded bg-zinc-200" />
      <span className="h-[3px] w-full rounded bg-zinc-200" />
      <span className="h-[3px] w-3/5 rounded bg-zinc-200" />
    </span>
  )
}

function Score({ data, valor, color }) {
  const n = useCountUp(valor ?? 0, 650)
  const pct = valor ? ((valor - SCORES.min) / (SCORES.max - SCORES.min)) * 100 : 0
  return (
    <div>
      <div className="flex items-baseline justify-between gap-2">
        <p className="label">{data.label}</p>
        <p className={`num text-[20px] font-semibold leading-none ${valor ? 'text-ink' : 'text-zinc-300'}`}>{valor ? n : '—'}</p>
      </div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-zinc-100">
        <div className={`h-full rounded-full ${color} transition-[width] duration-700 ease-out`} style={{ width: `${pct}%` }} />
      </div>
      <p className={`mt-1.5 text-[11.5px] leading-snug ${valor ? 'text-zinc-600' : 'text-zinc-300'}`}>{valor ? data.nota : 'Sin calcular'}</p>
    </div>
  )
}
