import { useEffect, useRef, useState } from 'react'
import { BookOpen, Check, Flag, Play, Search } from 'lucide-react'
import { AgentTag, Approval, Button, Card, CardHeader, Focus, PageHeader, Pill } from '../components/ui.jsx'
import { useAgent } from '../agent/AgentContext.jsx'
import { ALERTA, MOVIMIENTOS, NOTA_CITA, PREGUNTAS, ROII_BORRADOR } from '../data/compliance.js'
import { fmtUSD } from '../lib/format.js'

const COLS = 'grid grid-cols-[72px_56px_minmax(150px,1.2fr)_minmax(140px,1fr)_104px_190px] items-center gap-x-3 px-5'

export default function ComplianceTab() {
  const [estados, setEstados] = useState({}) // id → 'ok' | 'alerta'
  const [roii, setRoii] = useState(null)
  const [pidiendo, setPidiendo] = useState(false)
  const [decision, setDecision] = useState(null)
  const agent = useAgent('cumplimiento', { total: 5, needs: 'tables', play })
  const trabajando = agent.phase === 'running'
  const detectados = Object.values(estados).filter((e) => e === 'alerta').length

  function play() {
    setEstados({})
    setRoii(null)
    setPidiendo(false)
    setDecision(null)
    agent.start(async (a) => {
      a.step(1, `Cargando movimientos de la cuenta ••4471…`)
      a.focus('tabla', 'Cargando…')
      await a.wait(700)

      a.step(2, 'Escaneando movimientos uno por uno…')
      for (const m of MOVIMIENTOS) {
        a.focus(`fila-${m.id}`, 'Verificando…')
        a.say(`Verificando ${m.detalle.toLowerCase()} · ${m.fecha} ${m.hora}…`)
        await a.wait(m.sospechoso ? 430 : 260)
        setEstados((s) => ({ ...s, [m.id]: m.sospechoso ? 'alerta' : 'ok' }))
      }

      a.step(3, 'Comparando con el perfil transaccional de 12 meses…')
      a.focus('resumen', 'Calculando…')
      await a.wait(1100)

      a.step(4, 'Redactando borrador ROII para la UAFE…')
      setRoii('')
      a.focus('roii', 'Agente escribiendo…')
      await a.wait(250)
      await a.type(ROII_BORRADOR, setRoii, 2800)

      a.step(5, 'Preparando solicitud de aprobación…')
      a.focus(null)
      await a.wait(300)
      if (a.perms().auto) {
        setDecision('auto')
        a.done('Borrador enviado al Oficial sin revisión previa')
      } else {
        setPidiendo(true)
        a.awaiting()
      }
    })
  }

  const decidir = (d) => {
    setDecision(d)
    agent.finish(d === 'approved' ? 'Borrador ROII enviado al Oficial de Cumplimiento' : 'Envío rechazado · borrador conservado')
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Monitoreo transaccional"
        description={`${ALERTA.socio} · ${ALERTA.cuenta} · Alerta ${ALERTA.id}`}
        right={
          <Button icon={Play} onClick={play} loading={trabajando} disabled={!agent.perms.tables}>
            {trabajando ? 'Agente trabajando' : detectados ? 'Ejecutar de nuevo' : 'Ejecutar agente'}
          </Button>
        }
      />

      <Focus active={agent.on('tabla')} label={agent.focus?.label} className="rounded-xl">
        <Card className={agent.on('tabla') ? '!border-blue-600' : ''}>
          <CardHeader
            title="Movimientos recientes"
            description="Del 8 al 12 de diciembre de 2026"
            right={
              detectados > 0 && (
                <Focus active={agent.on('resumen')} label={agent.focus?.label} className="px-1 py-0.5">
                  <p className="animate-rise flex flex-wrap items-center gap-x-3 gap-y-1 text-[12.5px] text-zinc-600">
                    <span>
                      <span className="num font-semibold text-ink">{detectados}</span> depósitos señalados
                    </span>
                    <span>
                      <span className="num font-semibold text-ink">{fmtUSD(detectados * 1850)}</span> en 48 h
                    </span>
                    {detectados === 6 && (
                      <span>
                        <span className="num font-semibold text-red-700">7.9×</span> su perfil mensual ({fmtUSD(ALERTA.perfilMensual)})
                      </span>
                    )}
                  </p>
                </Focus>
              )
            }
          />
          <div className="overflow-x-auto">
            <div className="min-w-[780px]" role="table" aria-label="Movimientos recientes">
              <div className={`${COLS} border-b border-zinc-200/80 bg-subtle py-2 font-mono text-[10.5px] font-medium uppercase tracking-[0.08em] text-muted`} role="row">
                <span>Fecha</span>
                <span>Hora</span>
                <span>Detalle</span>
                <span>Canal</span>
                <span className="text-right">Monto</span>
                <span>Revisión del agente</span>
              </div>
              {MOVIMIENTOS.map((m) => {
                const activo = agent.on(`fila-${m.id}`)
                const e = estados[m.id]
                return (
                  <div
                    key={m.id}
                    role="row"
                    className={`${COLS} relative border-b border-zinc-100 py-2.5 text-[13px] transition-colors duration-200 last:border-0 ${
                      activo ? 'agent-focus z-10 rounded-lg bg-blue-50/40' : e === 'alerta' ? 'bg-red-50/50' : ''
                    }`}
                  >
                    <span className="num text-zinc-600">{m.fecha}</span>
                    <span className="num text-zinc-600">{m.hora}</span>
                    <span className="truncate font-medium text-ink">{m.detalle}</span>
                    <span className="truncate text-zinc-600">{m.canal}</span>
                    <span className={`num text-right ${m.monto < 0 ? 'text-zinc-600' : 'text-ink'}`}>
                      {m.monto < 0 ? '−' : '+'}
                      {fmtUSD(Math.abs(m.monto), true)}
                    </span>
                    <span>
                      {e === 'alerta' ? (
                        <Pill tone="red" icon={Flag} className="animate-rise">
                          Fraccionamiento detectado
                        </Pill>
                      ) : e === 'ok' ? (
                        <span className="animate-rise flex items-center gap-1 text-[12px] text-muted">
                          <Check size={12} strokeWidth={2.5} className="text-emerald-600" aria-hidden /> Acorde al perfil
                        </span>
                      ) : (
                        <span className="text-[12px] text-zinc-300">Sin revisar</span>
                      )}
                    </span>
                    {activo && <AgentTag>{agent.focus.label}</AgentTag>}
                  </div>
                )
              })}
            </div>
          </div>
        </Card>
      </Focus>

      {roii !== null && (
        <div className="animate-rise space-y-4">
          <Focus active={agent.on('roii')} label={agent.focus?.label} className="rounded-xl">
            <Card className={agent.on('roii') ? '!border-blue-600' : ''}>
              <CardHeader
                title="Borrador ROII · UAFE"
                description="Reporte de Operación Inusual e Injustificada. Editable antes de enviarlo al Oficial de Cumplimiento."
                right={<Pill tone={trabajando ? 'blue' : 'neutral'}>{trabajando ? 'Redactando' : 'Borrador'}</Pill>}
              />
              <div className="p-4">
                <textarea
                  value={roii}
                  onChange={(e) => setRoii(e.target.value)}
                  readOnly={trabajando || (decision && decision !== 'rejected')}
                  rows={15}
                  spellCheck={false}
                  aria-label="Borrador ROII"
                  className="w-full resize-y rounded-lg border border-zinc-200 bg-subtle px-4 py-3 font-mono text-[12px] leading-relaxed text-ink focus:border-zinc-400 focus:outline-none"
                />
              </div>
            </Card>
          </Focus>
          {(pidiendo || decision) && (
            <Approval
              description={`Enviar el borrador ROII de ${ALERTA.id} al Oficial de Cumplimiento para su revisión y firma.`}
              approveLabel="Aprobar envío a Oficial"
              decision={decision}
              onApprove={() => decidir('approved')}
              onReject={() => decidir('rejected')}
              done="Borrador enviado al Oficial de Cumplimiento. La remisión a la UAFE requiere su firma."
            />
          )}
        </div>
      )}

      <Normativa />
    </div>
  )
}

function Normativa() {
  const [activa, setActiva] = useState(null)
  const [texto, setTexto] = useState('')
  const [cita, setCita] = useState(null)
  const timer = useRef(null)
  const escribiendo = activa && texto.length < activa.respuesta.length

  useEffect(() => () => clearInterval(timer.current), [])

  const preguntar = (q) => {
    clearInterval(timer.current)
    setActiva(q)
    setCita(null)
    setTexto('')
    let i = 0
    timer.current = setInterval(() => {
      i += 4
      setTexto(q.respuesta.slice(0, i))
      if (i >= q.respuesta.length) clearInterval(timer.current)
    }, 16)
  }

  return (
    <Card>
      <CardHeader title="Normativa SEPS · Segmento 2" description="Consulte la norma y los manuales internos. Cada respuesta cita su fuente." />
      <div className="p-5">
        <div className="flex h-10 items-center gap-2.5 rounded-lg border border-zinc-200 bg-white px-3">
          <Search size={15} strokeWidth={1.75} className="shrink-0 text-muted" aria-hidden />
          <span className={`truncate text-[13.5px] ${activa ? 'text-ink' : 'text-zinc-400'}`}>{activa ? activa.pregunta : 'Elija una pregunta frecuente…'}</span>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {PREGUNTAS.map((q) => (
            <button
              key={q.id}
              type="button"
              onClick={() => preguntar(q)}
              className={`rounded-full border px-3 py-1.5 text-left text-[12.5px] font-medium transition-colors ${
                activa?.id === q.id ? 'border-ink bg-ink text-white' : 'border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50'
              }`}
            >
              {q.pregunta}
            </button>
          ))}
        </div>

        {activa && (
          <div className="mt-5 border-t border-zinc-200/80 pt-4">
            <p className={`max-w-[75ch] text-[13.5px] leading-relaxed text-ink ${escribiendo ? 'caret' : ''}`}>
              {texto}
              {!escribiendo &&
                activa.citas.map((c, i) => (
                  <button
                    key={c.id}
                    type="button"
                    aria-expanded={cita?.id === c.id}
                    onClick={() => setCita(cita?.id === c.id ? null : c)}
                    className={`animate-rise ml-1.5 inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 align-baseline text-[11.5px] font-medium transition-colors ${
                      cita?.id === c.id ? 'border-brand bg-brand text-white' : 'border-zinc-200 bg-brand-tint text-brand hover:border-brand'
                    }`}
                  >
                    <BookOpen size={11} aria-hidden />
                    <span className="num">{i + 1}</span> {c.etiqueta}
                  </button>
                ))}
            </p>
            {cita && (
              <figure className="animate-rise mt-3 max-w-[75ch] rounded-lg border border-zinc-200 bg-subtle px-4 py-3">
                <figcaption className="text-[11.5px] font-medium text-muted">{cita.doc}</figcaption>
                <blockquote className="mt-1 text-[13px] leading-relaxed text-ink">«{cita.fragmento}»</blockquote>
                <p className="mt-2 text-[11px] text-muted">{NOTA_CITA}</p>
              </figure>
            )}
          </div>
        )}
      </div>
    </Card>
  )
}
