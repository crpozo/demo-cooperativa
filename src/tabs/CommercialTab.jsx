import { useState } from 'react'
import { Lock, MessageCircle, Play } from 'lucide-react'
import { AgentTag, Approval, Button, Card, CardHeader, Focus, PageHeader, Pill } from '../components/ui.jsx'
import { useAgent } from '../agent/AgentContext.jsx'
import { SOCIOS } from '../data/commercial.js'
import { fmtUSD } from '../lib/format.js'

const COLS = 'grid grid-cols-[minmax(190px,1.1fr)_96px_minmax(220px,1.6fr)_minmax(190px,1fr)_132px] items-center gap-x-4 px-5'
const CON_SENAL = SOCIOS.filter((s) => s.producto)

export default function CommercialTab() {
  const [casos, setCasos] = useState({}) // id → { oferta, texto, pidiendo, decision }
  const [actual, setActual] = useState(null)
  const agent = useAgent('comercial', { total: 5, needs: 'forms', play: () => ejecutar(CON_SENAL.find((s) => !casos[s.id]) ?? CON_SENAL[0]) })
  const trabajando = agent.phase === 'running'
  const patch = (id, data) => setCasos((c) => ({ ...c, [id]: { ...c[id], ...data } }))

  function ejecutar(s) {
    setActual(s.id)
    setCasos((c) => ({ ...c, [s.id]: {} }))
    agent.start(async (a) => {
      a.step(1, `Revisando posición de ${s.nombre}…`)
      a.focus(`fila-${s.id}`, 'Verificando…')
      await a.wait(900)

      a.step(2, 'Calculando la oferta con el tarifario vigente…')
      a.focus(`oferta-${s.id}`, 'Calculando…')
      await a.wait(700)
      patch(s.id, { oferta: true })
      await a.wait(600)

      a.step(3, 'Verificando consentimiento de contacto…')
      a.focus(`fila-${s.id}`, 'Verificando…')
      await a.wait(700)

      a.step(4, 'Redactando mensaje de WhatsApp…')
      patch(s.id, { texto: '' })
      a.focus(`msg-${s.id}`, 'Agente escribiendo…')
      await a.wait(250)
      await a.type(s.mensaje, (t) => patch(s.id, { texto: t }), 2000)

      a.step(5, 'Preparando solicitud de aprobación…')
      a.focus(null)
      await a.wait(300)
      if (a.perms().auto) {
        patch(s.id, { decision: 'auto' })
        a.done(`Mensaje enviado a ${s.nombre} sin revisión humana`)
      } else {
        patch(s.id, { pidiendo: true })
        a.awaiting()
      }
    })
  }

  const decidir = (s, d) => {
    patch(s.id, { decision: d })
    agent.finish(d === 'approved' ? `Mensaje enviado a ${s.nombre}` : 'Envío rechazado · borrador descartado')
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Radar de socios" description="Señales detectadas por IA en el comportamiento transaccional · 3 socios priorizados hoy" />

      <Card>
        <CardHeader title="Socios priorizados" description="Ejecute el agente sobre un socio para calcular la oferta y redactar el mensaje" />
        <div className="overflow-x-auto">
          <div className="min-w-[920px]" role="table" aria-label="Socios priorizados">
            <div className={`${COLS} border-b border-zinc-200/80 bg-subtle py-2 font-mono text-[10.5px] font-medium uppercase tracking-[0.08em] text-muted`} role="row">
              <span>Socio</span>
              <span className="text-right">Saldo</span>
              <span>Señal detectada</span>
              <span>Producto sugerido</span>
              <span />
            </div>
            {SOCIOS.map((s) => {
              const caso = casos[s.id]
              const activo = agent.on(`fila-${s.id}`)
              const enCurso = trabajando && actual === s.id
              return (
                <div key={s.id} className="border-b border-zinc-100 last:border-0">
                  <div role="row" className={`${COLS} relative py-3 text-[13px] transition-colors duration-200 ${activo ? 'agent-focus z-10 rounded-lg bg-blue-50/40' : ''}`}>
                    <span className="min-w-0">
                      <span className="block truncate font-medium text-ink">{s.nombre}</span>
                      <span className="block truncate text-[12px] text-muted">{s.perfil}</span>
                    </span>
                    <span className="num text-right text-ink">{fmtUSD(s.saldo)}</span>
                    <span className={`leading-snug ${s.producto ? 'text-zinc-700' : 'text-zinc-400'}`}>{s.senal}</span>
                    <Focus active={agent.on(`oferta-${s.id}`)} label={agent.focus?.label} className="-m-1 p-1">
                      {s.producto ? <Pill tone={s.tone}>{s.producto}</Pill> : <span className="text-zinc-300">—</span>}
                      {caso?.oferta && <span className="animate-rise mt-1 block text-[12px] leading-snug text-zinc-600">{s.oferta}</span>}
                    </Focus>
                    <span className="text-right">
                      {s.producto && (
                        <Button variant="secondary" size="sm" icon={Play} loading={enCurso} disabled={trabajando || !agent.perms.forms} onClick={() => ejecutar(s)}>
                          {caso && !enCurso ? 'Repetir' : 'Ejecutar agente'}
                        </Button>
                      )}
                    </span>
                    {activo && <AgentTag>{agent.focus.label}</AgentTag>}
                  </div>

                  {caso?.texto !== undefined && (
                    <div className="animate-rise space-y-3 border-t border-dashed border-zinc-200 bg-subtle px-5 py-4">
                      <Focus active={agent.on(`msg-${s.id}`)} label={agent.focus?.label} className="max-w-[720px] !rounded-xl">
                        <div className={`rounded-xl border bg-white ${agent.on(`msg-${s.id}`) ? 'border-blue-600' : 'border-zinc-200'}`}>
                          <p className="flex items-center gap-2 border-b border-zinc-200/80 px-4 py-2.5 text-[12.5px] font-medium text-ink">
                            <MessageCircle size={14} strokeWidth={1.75} className="text-emerald-600" aria-hidden />
                            Borrador de WhatsApp para {s.nombre}
                          </p>
                          <textarea
                            value={caso.texto}
                            onChange={(e) => patch(s.id, { texto: e.target.value })}
                            readOnly={enCurso || (caso.decision && caso.decision !== 'rejected')}
                            rows={11}
                            aria-label={`Borrador de WhatsApp para ${s.nombre}`}
                            className="block w-full resize-y rounded-b-xl bg-transparent px-4 py-3 text-[13.5px] leading-relaxed text-ink focus:outline-none"
                          />
                        </div>
                      </Focus>
                      <p className="flex items-start gap-1.5 text-[12px] text-muted">
                        <Lock size={12} className="mt-0.5 shrink-0" aria-hidden /> {s.nota}
                      </p>
                      {(caso.pidiendo || caso.decision) && (
                        <Approval
                          className="max-w-[720px]"
                          description={`Enviar este WhatsApp a ${s.nombre} desde la línea oficial de la cooperativa.`}
                          approveLabel="Aprobar y enviar"
                          decision={caso.decision}
                          onApprove={() => decidir(s, 'approved')}
                          onReject={() => decidir(s, 'rejected')}
                          done={`Mensaje enviado a ${s.nombre} (envío simulado).`}
                        />
                      )}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      </Card>
    </div>
  )
}
