import { useState } from 'react'
import { Lock } from 'lucide-react'
import AgentHeader from '../components/Pipeline.jsx'
import Phone from '../components/Phone.jsx'
import { Approval, Card, CardHeader, Pill } from '../components/ui.jsx'
import { useAgent } from '../agent/AgentContext.jsx'
import { ESCALA, ETAPAS, IMPACTO, SOCIOS, nivel } from '../data/commercial.js'
import { fmtUSD } from '../lib/format.js'

const COLS = 'grid grid-cols-[minmax(140px,1.2fr)_96px_112px_68px_112px_minmax(150px,1.2fr)] items-center gap-x-5 px-4'
const CON_SENAL = SOCIOS.filter((s) => s.producto)

export default function CommercialTab() {
  const [sel, setSel] = useState(CON_SENAL[0].id)
  const [casos, setCasos] = useState({}) // id → { oferta, composer, borrador, pidiendo, decision, respuesta }
  const agent = useAgent('comercial', { needs: 'forms' })
  const socio = SOCIOS.find((s) => s.id === sel)
  const caso = casos[sel] ?? {}
  const patch = (id, data) => setCasos((c) => ({ ...c, [id]: { ...c[id], ...data } }))

  const play = () => {
    const s = socio
    setCasos((c) => ({ ...c, [s.id]: {} }))
    agent.start(async (a) => {
      await a.stage(1, `Calculando la calificación de ${s.nombre}…`)
      await a.go(`fila-${s.id}`, 'calificando')
      await a.click()
      await a.wait(700)

      await a.stage(2, 'Eligiendo el producto según la calificación y el tarifario vigente…')
      await a.go(`prod-${s.id}`, 'calculando oferta')
      await a.wait(600)
      patch(s.id, { oferta: true })
      await a.wait(600)

      await a.stage(3, 'Escribiendo el mensaje personalizado de WhatsApp…')
      await a.go('redactor', 'escribiendo')
      await a.click()
      await a.type(s.mensaje, (t) => patch(s.id, { composer: t }), 1900)
      await a.wait(350)
      patch(s.id, { composer: '', borrador: 1 })
      await a.wait(500)
      patch(s.id, { borrador: 2 })
      await a.wait(600)

      await a.stage(4, 'Preparando el envío…')
      a.hide()
      if (a.perms().auto) {
        patch(s.id, { decision: 'auto' })
        a.done(`Mensaje enviado al asesor de ${s.nombre} sin revisión humana`)
      } else {
        patch(s.id, { pidiendo: true })
        a.awaiting()
      }
    })
  }

  const decidir = (d) => {
    patch(sel, { decision: d })
    agent.finish(d === 'approved' ? `Mensaje en la bandeja del asesor de ${socio.nombre}` : 'Envío rechazado · borrador descartado')
  }

  const enviado = caso.decision === 'approved' || caso.decision === 'auto'
  const mensajes = []
  if (caso.borrador >= 1 && caso.decision !== 'rejected') mensajes.push({ id: 'm1', from: 'out', text: socio.mensaje, draft: !enviado, time: '10:02' })
  if (caso.borrador >= 2 && caso.decision !== 'rejected') mensajes.push({ id: 'm2', from: 'out', kind: 'offer', offer: socio.oferta, draft: !enviado, time: '10:02' })
  if (caso.respuesta) {
    mensajes.push({ id: 'm3', from: 'in', text: caso.respuesta, time: '10:05' })
    mensajes.push({ id: 'm4', kind: 'note', text: 'Respuesta simulada del socio para la demostración' })
  }

  return (
    <div className="space-y-4">
      <AgentHeader agent={agent} onPlay={play} title="Calificación de socios" description={`Calificación de cada socio y producto más conveniente según sus condiciones · ${CON_SENAL.length} socios con oferta hoy`} stages={ETAPAS} impact={IMPACTO} />

      <div className="grid items-start gap-4 min-[1400px]:grid-cols-[minmax(0,1fr)_292px]">
        <Card data-zona="Socios calificados" className="min-w-0">
          <CardHeader title="Socios calificados" description={`Calificación de 0 a ${ESCALA.max} · Elija un socio con oferta y pulse «Ver al agente trabajar»`} />
          <div className="overflow-x-auto">
            <div className="min-w-[800px]" role="table" aria-label="Calificación de socios">
              <div className={`${COLS} border-b border-line bg-subtle py-1.5 text-[11.5px] font-medium uppercase tracking-[0.05em] text-muted`} role="row">
                <span>Socio</span>
                <span>N.º de socio</span>
                <span>Oficial de cuenta</span>
                <span className="text-right">Saldo</span>
                <span className="text-right">Calificación del socio</span>
                <span>Producto sugerido</span>
              </div>
              {SOCIOS.map((s) => {
                const on = s.id === sel
                const c = casos[s.id]
                const nv = nivel(s.score)
                return (
                  <button
                    key={s.id}
                    type="button"
                    role="row"
                    aria-selected={on}
                    disabled={!s.producto || agent.running}
                    onClick={() => setSel(s.id)}
                    data-agent={`fila-${s.id}`}
                    className={`${COLS} relative w-full border-b border-zinc-100 py-3 text-left text-[14px] transition-colors duration-200 last:border-0 ${
                      agent.on(`fila-${s.id}`) ? 'agent-focus' : on ? 'bg-brand-tint' : s.producto ? 'hover:bg-zinc-50' : ''
                    } ${s.producto ? '' : 'cursor-default'}`}
                  >
                    {on && <span className="absolute inset-y-0 left-0 w-[3px] bg-brand" />}
                    <span className="min-w-0">
                      <span className="block truncate text-[14.5px] font-medium text-ink">{s.nombre}</span>
                      <span className="line-clamp-2 text-[13px] leading-snug text-muted">{s.perfil}</span>
                    </span>
                    <span className="num text-zinc-700">{s.numero}</span>
                    <span className="text-zinc-700">{s.oficial}</span>
                    <span className="num text-right text-ink">{fmtUSD(s.saldo)}</span>
                    <span className="text-right">
                      <span className="num text-[19px] font-semibold leading-none text-ink">{s.score}</span>
                      <span className="num text-[12.5px] text-muted"> / {ESCALA.max}</span>
                      <span className="mt-1.5 block h-1 overflow-hidden rounded-full bg-zinc-100">
                        <span className={`ml-auto block h-full rounded-full ${nv.color}`} style={{ width: `${s.score}%` }} />
                      </span>
                      <span className={`mt-1 block text-[12.5px] font-medium ${nv.texto}`}>{nv.label}</span>
                    </span>
                    <span data-agent={`prod-${s.id}`} className={`min-w-0 rounded-md ${agent.on(`prod-${s.id}`) ? 'agent-focus' : ''}`}>
                      {s.producto ? <Pill tone={s.tone}>{s.producto}</Pill> : <span className="text-[13px] text-zinc-400">Sin oferta por ahora</span>}
                      {s.motivo && <span className="mt-1 block text-[12.5px] leading-snug text-muted">{s.motivo}</span>}
                      {c?.oferta && <span className="animate-rise mt-1 block text-[12.5px] leading-snug text-zinc-600">{s.oferta.detalle}</span>}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>
        </Card>

        <div className="grid items-start gap-3 md:grid-cols-[292px_minmax(0,1fr)] min-[1400px]:grid-cols-1">
          <div data-agent="telefono-asesor">
            <Phone name={socio.nombre} initials={socio.iniciales} status="socio · WhatsApp Business" messages={mensajes} composer={caso.composer ?? ''} composerAgentId="redactor" scrollKey={`${caso.borrador}-${caso.decision}-${caso.respuesta}`} className="h-[500px] max-w-[292px]">
              {caso.borrador >= 2 && caso.decision !== 'rejected' && !caso.respuesta && (
                <div className="animate-rise space-y-1 pt-0.5">
                  {socio.respuestas.map((r) => (
                    <button
                      key={r}
                      type="button"
                      disabled={!enviado}
                      onClick={() => patch(sel, { respuesta: r })}
                      className="block w-full rounded-lg bg-white px-2 py-1.5 text-center text-[12.5px] font-medium text-sky-700 shadow-sm transition-colors enabled:hover:bg-sky-50 disabled:text-zinc-400"
                    >
                      {r}
                    </button>
                  ))}
                </div>
              )}
              {!mensajes.length && !caso.composer && <p className="mx-auto mt-6 max-w-[80%] text-center text-[12px] leading-snug text-zinc-500">El agente escribirá aquí el mensaje para {socio.nombre}.</p>}
            </Phone>
          </div>

          <div className="space-y-3">
          {caso.borrador >= 2 && (
            <p className="flex items-start gap-1.5 text-[13px] leading-snug text-muted">
              <Lock size={12} className="mt-0.5 shrink-0" aria-hidden /> {socio.nota}
            </p>
          )}
          {(caso.pidiendo || caso.decision) && (
            <Approval
              description={`Enviar este WhatsApp al asesor de ${socio.nombre} para que lo despache.`}
              approveLabel="Aprobar y enviar al asesor"
              decision={caso.decision}
              onApprove={() => decidir('approved')}
              onReject={() => decidir('rejected')}
              done="En la bandeja del asesor (envío simulado). Pulse una respuesta rápida para simular al socio."
            />
          )}
          </div>
        </div>
      </div>
    </div>
  )
}
