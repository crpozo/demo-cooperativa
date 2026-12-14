import { useState } from 'react'
import { Check, Inbox, Lock, MessageCircle, Phone, Sparkles } from 'lucide-react'
import { Button, Card, CardHeader, PageTitle, Pill } from '../components/ui.jsx'
import { SOCIOS, scriptComercial } from '../data/commercial.js'

const acento = { crimson: 'bg-crimson', brand: 'bg-brand', emerald: 'bg-emerald' }

export default function CommercialTab({ run, audit, busy }) {
  const [sel, setSel] = useState(SOCIOS[0].id)
  const [acciones, setAcciones] = useState({}) // id → { estado: generando | borrador | enviado, texto }
  const socio = SOCIOS.find((s) => s.id === sel)
  const accion = acciones[sel]
  const patch = (id, data) => setAcciones((a) => ({ ...a, [id]: { ...a[id], ...data } }))

  const generar = async () => {
    const s = socio
    patch(s.id, { estado: 'generando', texto: s.mensaje })
    const ok = await run(scriptComercial(s))
    if (ok) patch(s.id, { estado: 'borrador' })
  }

  const enviar = () => {
    patch(socio.id, { estado: 'enviado' })
    audit({
      action: 'Acción comercial enviada a bandeja del asesor',
      detail: `${socio.nombre} · ${socio.tipo} · ${socio.canal}. El asesor decide si contacta al socio.`,
      actor: 'Jefe Comercial',
      tone: 'emerald',
    })
  }

  const CanalIcon = socio.canal === 'WhatsApp' ? MessageCircle : Phone

  return (
    <div className="space-y-5">
      <PageTitle
        eyebrow="Comercial y retención de socios"
        title="Radar de socios"
        meta="3 socios priorizados hoy según señales detectadas en su comportamiento transaccional"
      />

      <div className="grid gap-5 xl:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <Card className="self-start">
          <CardHeader eyebrow="Priorizado por IA" title="Señales de hoy" />
          <ul role="listbox" aria-label="Socios priorizados">
            {SOCIOS.map((s, i) => {
              const on = s.id === sel
              const est = acciones[s.id]?.estado
              return (
                <li key={s.id} className="border-b border-line last:border-0">
                  <button
                    type="button"
                    role="option"
                    aria-selected={on}
                    onClick={() => setSel(s.id)}
                    className={`relative w-full px-5 py-4 text-left transition-colors duration-200 ${on ? 'bg-canvas' : 'hover:bg-canvas/60'} ${i === SOCIOS.length - 1 ? 'rounded-b-lg' : ''}`}
                  >
                    <span className={`absolute inset-y-0 left-0 w-[2px] ${acento[s.tone]} transition-opacity ${on ? 'opacity-100' : 'opacity-0'}`} />
                    <span className="flex items-center justify-between gap-2">
                      <span className="eyebrow">
                        <span className="num mr-2">{String(i + 1).padStart(2, '0')}</span>
                        {s.tipo}
                      </span>
                      {est === 'enviado' ? <Pill tone="emerald" icon={Check}>En bandeja</Pill> : <Pill tone={s.tone}>{s.prioridad}</Pill>}
                    </span>
                    <span className="mt-1.5 block text-[15px] font-semibold text-ink">{s.nombre}</span>
                    <span className="mt-1 block text-[12.5px] leading-relaxed text-graphite">{s.senal}</span>
                  </button>
                </li>
              )
            })}
          </ul>
        </Card>

        <div key={socio.id} className="animate-rise space-y-5">
          <Card>
            <div className="flex flex-wrap items-start justify-between gap-4 px-5 py-4">
              <div>
                <p className="eyebrow">{socio.tipo}</p>
                <h2 className="mt-1 font-serif text-[28px] leading-tight text-ink">{socio.nombre}</h2>
                <p className="mt-0.5 text-[12.5px] text-graphite">{socio.perfil}</p>
              </div>
              <div className="text-right">
                <p className="eyebrow">{socio.indicador.label}</p>
                <p className="num mt-1 text-[26px] font-medium leading-none text-ink">{socio.indicador.value}</p>
              </div>
            </div>
            <dl className="grid grid-cols-2 border-t border-line">
              {socio.evidencias.map((e) => (
                <div key={e.dato} className="border-b border-line px-5 py-2.5 odd:border-r [&:nth-last-child(-n+2)]:border-b-0">
                  <dt className="text-[12px] text-graphite">{e.dato}</dt>
                  <dd className="num mt-0.5 text-[13px] font-medium text-ink">{e.valor}</dd>
                </div>
              ))}
            </dl>
            <div className="border-t border-line px-5 py-3.5">
              <p className="eyebrow">Oferta sugerida</p>
              <p className="mt-1 text-[13px] font-medium text-ink">{socio.oferta}</p>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-5 py-3.5">
              <span className="flex items-center gap-1.5 text-[12.5px] text-graphite">
                <CanalIcon size={13} aria-hidden /> Canal recomendado: <span className="font-semibold text-ink">{socio.canal}</span>
              </span>
              <Button icon={Sparkles} onClick={generar} loading={accion?.estado === 'generando'} disabled={!!accion || busy}>
                {accion && accion.estado !== 'generando' ? 'Acción generada' : 'Generar acción comercial'}
              </Button>
            </div>
          </Card>

          {accion && accion.estado !== 'generando' && (
            <Card className="animate-rise">
              <CardHeader
                eyebrow={socio.canal === 'WhatsApp' ? 'Borrador de mensaje · WhatsApp' : 'Borrador · Guion de llamada'}
                title="Redactado por el agente, editable por el asesor"
                right={accion.estado === 'enviado' && <Pill tone="emerald" icon={Check}>En bandeja del asesor</Pill>}
              />
              <div className="px-5 py-4">
                <textarea
                  value={accion.texto}
                  onChange={(e) => patch(socio.id, { texto: e.target.value })}
                  readOnly={accion.estado === 'enviado'}
                  rows={socio.canal === 'WhatsApp' ? 12 : 16}
                  aria-label="Borrador de la acción comercial"
                  className="w-full resize-y rounded-md border border-line bg-canvas px-4 py-3 text-[13.5px] leading-relaxed text-ink focus:border-brand focus:outline-none read-only:text-graphite"
                />
                <p className="mt-2.5 flex items-start gap-1.5 text-[12px] text-graphite">
                  <Lock size={12} className="mt-0.5 shrink-0" aria-hidden />
                  <span>
                    <span className="font-semibold text-ink">Nota interna:</span> {socio.notaInterna}
                  </span>
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-5 py-3.5">
                <span className="text-[12px] text-graphite">
                  {accion.estado === 'enviado' ? 'Nada se ha enviado al socio. El asesor decide el contacto.' : 'El agente no contacta al socio directamente.'}
                </span>
                <Button icon={accion.estado === 'enviado' ? Check : Inbox} onClick={enviar} disabled={accion.estado === 'enviado'}>
                  {accion.estado === 'enviado' ? 'Enviado a bandeja' : 'Enviar a bandeja del asesor'}
                </Button>
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}
