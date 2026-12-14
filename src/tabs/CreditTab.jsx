import { useState } from 'react'
import { AlertTriangle, Check, CheckCircle2, FileText, Loader2, MessageCircle, MessageSquareText, Sparkles, XCircle } from 'lucide-react'
import { Button, Card, CardHeader, PageTitle, Pill } from '../components/ui.jsx'
import { ARCHIVOS, COPILOTO, FICHA, PRODUCTOS, SCORES, SCRIPT_ORIGINACION, SOLICITUD } from '../data/credit.js'
import { cuotaMensual, fmtPct, fmtUSD } from '../lib/format.js'

const DECISIONES = {
  aprobar: { pill: 'Aprobado con condición', tone: 'emerald', icon: CheckCircle2, texto: 'Aprobado con condición: respaldo de ventas en efectivo y verificación de domicilio antes del desembolso.' },
  aclarar: { pill: 'Aclaración solicitada', tone: 'amber', icon: MessageSquareText, texto: 'Se pidió al socio por WhatsApp aclarar el ingreso declarado y la dirección de la planilla.' },
  rechazar: { pill: 'Rechazado', tone: 'crimson', icon: XCircle, texto: 'Solicitud rechazada por el analista. El socio será notificado con el motivo.' },
}

export default function CreditTab({ run, audit, busy }) {
  const [etapa, setEtapa] = useState('inicio') // inicio | proceso | lista
  const [pasoHecho, setPasoHecho] = useState(-1)
  const [pasoActivo, setPasoActivo] = useState(-1)
  const [producto, setProducto] = useState('simple')
  const [decision, setDecision] = useState(null)
  const lista = etapa === 'lista'

  const simular = async () => {
    setEtapa('proceso')
    const ok = await run(SCRIPT_ORIGINACION, {
      onStep: (i, fase) => (fase === 'start' ? setPasoActivo(i) : setPasoHecho(i)),
    })
    if (ok) setEtapa('lista')
  }

  const decidir = (tipo) => {
    setDecision(tipo)
    const p = PRODUCTOS.find((x) => x.id === producto)
    const base = `${SOLICITUD.id} · ${p.nombre} · ${fmtUSD(SOLICITUD.monto)} a ${SOLICITUD.plazo} meses`
    const eventos = {
      aprobar: { action: 'Crédito aprobado con condición', detail: `${base}. Condición: respaldo de ventas en efectivo y verificación de domicilio.`, tone: 'emerald' },
      aclarar: { action: 'Aclaración solicitada por WhatsApp', detail: `${base}. Se consultan las 2 inconsistencias detectadas.`, tone: 'amber' },
      rechazar: { action: 'Solicitud rechazada', detail: `${base}. Decisión del analista registrada con motivo.`, tone: 'crimson' },
    }
    audit({ ...eventos[tipo], actor: 'Analista de Crédito' })
  }

  const estado = decision
    ? { tone: DECISIONES[decision].tone, text: DECISIONES[decision].pill }
    : lista
      ? { tone: 'brand', text: 'Lista para decisión' }
      : etapa === 'proceso'
        ? { tone: 'amber', text: 'Agente procesando' }
        : { tone: 'neutral', text: 'Esperando documentos' }

  return (
    <div className="space-y-5">
      <PageTitle
        eyebrow={`Originación · ${SOLICITUD.id}`}
        title={SOLICITUD.socio}
        meta={SOLICITUD.perfil}
        right={<Pill tone={estado.tone}>{estado.text}</Pill>}
      />

      <Card>
        <CardHeader
          eyebrow="Producto"
          title={`${fmtUSD(SOLICITUD.monto)} a ${SOLICITUD.plazo} meses`}
          right={<span className="text-[12px] text-graphite">Seleccione para comparar la cuota</span>}
        />
        <div className="grid gap-px bg-line sm:grid-cols-3">
          {PRODUCTOS.map((p) => {
            const on = p.id === producto
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => setProducto(p.id)}
                aria-pressed={on}
                className={`relative bg-surface px-5 py-4 text-left transition-colors duration-200 last:rounded-br-lg sm:first:rounded-bl-lg ${on ? '' : 'hover:bg-canvas'}`}
              >
                <span className={`absolute inset-x-0 top-0 h-[2px] bg-brand transition-opacity ${on ? 'opacity-100' : 'opacity-0'}`} />
                <span className="flex items-center justify-between gap-2">
                  <span className="text-[13px] font-semibold text-ink">{p.nombre}</span>
                  <span className={`grid h-4 w-4 place-items-center rounded-full border ${on ? 'border-brand bg-brand text-white' : 'border-line'}`}>
                    {on && <Check size={10} strokeWidth={3.5} aria-hidden />}
                  </span>
                </span>
                <span className="mt-3 flex items-baseline gap-4">
                  <span>
                    <span className="eyebrow block">Tasa anual</span>
                    <span className="num text-[20px] font-medium text-ink">{fmtPct(p.tasa)}</span>
                  </span>
                  <span>
                    <span className="eyebrow block">Cuota mensual</span>
                    <span className="num text-[20px] font-medium text-ink">
                      {fmtUSD(cuotaMensual(SOLICITUD.monto, p.tasa, SOLICITUD.plazo), true)}
                    </span>
                  </span>
                </span>
                <span className="mt-2 block text-[12px] text-graphite">{p.nota}</span>
              </button>
            )
          })}
        </div>
      </Card>

      <Card>
        <CardHeader
          eyebrow="Documentos del socio"
          title="Recepción por WhatsApp"
          right={
            <Button icon={MessageCircle} onClick={simular} loading={etapa === 'proceso'} disabled={etapa !== 'inicio' || busy}>
              {lista ? 'Documentos procesados' : 'Simular recepción de documentos (WhatsApp)'}
            </Button>
          }
        />
        <ul className="divide-y divide-line">
          {ARCHIVOS.map((a) => {
            const hecho = pasoHecho >= a.paso
            const activo = !hecho && pasoActivo === a.paso
            const recibido = pasoHecho >= 0
            return (
              <li key={a.id} className="flex items-center gap-3 px-5 py-3">
                <FileText size={16} className={recibido ? 'text-ink' : 'text-graphite/50'} aria-hidden />
                <div className="min-w-0 flex-1">
                  <p className={`num truncate text-[12.5px] ${recibido ? 'text-ink' : 'text-graphite/70'}`}>{a.nombre}</p>
                  <p className="text-[12px] text-graphite">
                    {a.tipo}
                    {recibido && ` · ${a.peso}`}
                  </p>
                </div>
                <span className="flex items-center gap-1.5 text-[12px] font-medium">
                  {hecho ? (
                    <span className="flex items-center gap-1.5 text-emerald">
                      <Check size={13} strokeWidth={2.6} aria-hidden /> {a.resumen}
                    </span>
                  ) : activo ? (
                    <span className="flex items-center gap-1.5 text-amber">
                      <Loader2 size={13} className="animate-spin" aria-hidden /> Leyendo documento
                    </span>
                  ) : (
                    <span className="text-graphite">{recibido ? 'Recibido' : 'Pendiente'}</span>
                  )}
                </span>
              </li>
            )
          })}
        </ul>
      </Card>

      <Card>
        <CardHeader
          eyebrow="Ficha estructurada"
          title="Datos extraídos y verificados"
          right={lista && <Pill tone="emerald" icon={Check}>10 campos · confianza media 99.3%</Pill>}
        />
        <dl className="grid sm:grid-cols-2">
          {FICHA.map((f, i) => (
            <div key={f.campo} className="flex items-start justify-between gap-3 border-b border-line px-5 py-3 sm:odd:border-r">
              <div className="min-w-0">
                <dt className="eyebrow">{f.campo}</dt>
                {lista ? (
                  <dd
                    className={`animate-rise mt-1 text-[13.5px] font-medium ${f.mono ? 'num' : ''} ${f.alerta ? 'text-amber' : 'text-ink'}`}
                    style={{ animationDelay: `${i * 45}ms` }}
                  >
                    {f.valor}
                  </dd>
                ) : (
                  <dd className="mt-2 h-3 w-36 rounded-sm bg-canvas" aria-label="Pendiente" />
                )}
              </div>
              {lista && (
                <span className="animate-rise mt-0.5 shrink-0 text-right" style={{ animationDelay: `${i * 45}ms` }}>
                  <span className="num block text-[12px] text-ink">{fmtPct(f.conf, 1)}</span>
                  <span className="block text-[11px] text-graphite">{f.fuente}</span>
                </span>
              )}
            </div>
          ))}
        </dl>
      </Card>

      {!lista && (
        <p className="rounded-lg border border-dashed border-line px-5 py-6 text-center text-[13px] text-graphite">
          El scoring dual, el resumen del copiloto y la decisión se habilitan cuando el agente termina de procesar los documentos.
        </p>
      )}

      {lista && (
        <>
          <Card className="animate-rise">
            <CardHeader eyebrow="Scoring dual" title="El historial de buró no refleja el comportamiento real del socio" />
            <div className="grid gap-px bg-line sm:grid-cols-2">
              <Score titulo="Buró tradicional" data={SCORES.buro} tone="amber" />
              <Score titulo="Scoring transaccional IA" data={SCORES.ia} tone="emerald" nota="6 meses de depósitos recurrentes y pagos puntuales" />
            </div>
          </Card>

          <Card className="animate-rise">
            <CardHeader
              eyebrow="Copiloto del analista"
              title="Resumen del caso"
              right={<Pill tone="amber" icon={AlertTriangle}>2 inconsistencias</Pill>}
            />
            <div className="grid gap-6 px-5 py-4 lg:grid-cols-2">
              <ol className="space-y-3">
                {COPILOTO.puntos.map((p, i) => (
                  <li key={i} className="flex gap-3 text-[13px] leading-relaxed text-ink">
                    <span className="num mt-px text-[11px] text-graphite">{String(i + 1).padStart(2, '0')}</span>
                    {p}
                  </li>
                ))}
              </ol>
              <div className="space-y-3">
                {COPILOTO.inconsistencias.map((inc) => (
                  <div key={inc.titulo} className="rounded-md border border-amber-line bg-amber-tint px-4 py-3">
                    <p className="flex items-center gap-2 text-[13px] font-semibold text-amber">
                      <AlertTriangle size={14} aria-hidden /> {inc.titulo}
                    </p>
                    <p className="mt-1 text-[12.5px] leading-relaxed text-ink">{inc.detalle}</p>
                    <p className="mt-1.5 flex items-start gap-1.5 text-[12px] text-graphite">
                      <Sparkles size={12} className="mt-0.5 shrink-0" aria-hidden /> {inc.sugerencia}
                    </p>
                  </div>
                ))}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 border-t border-line px-5 py-3.5">
              <Button icon={CheckCircle2} onClick={() => decidir('aprobar')} disabled={!!decision}>
                Aprobar con condición
              </Button>
              <Button variant="secondary" icon={MessageSquareText} onClick={() => decidir('aclarar')} disabled={!!decision}>
                Solicitar aclaración por WhatsApp
              </Button>
              <Button variant="danger" icon={XCircle} onClick={() => decidir('rechazar')} disabled={!!decision}>
                Rechazar
              </Button>
              {decision && (
                <button type="button" onClick={() => setDecision(null)} className="ml-auto text-[12px] font-medium text-graphite underline underline-offset-4 hover:text-ink">
                  Cambiar decisión
                </button>
              )}
            </div>
            {decision && <Resultado d={DECISIONES[decision]} />}
          </Card>
        </>
      )}
    </div>
  )
}

function Resultado({ d }) {
  const Icon = d.icon
  const cls = { emerald: 'bg-emerald-tint text-emerald', amber: 'bg-amber-tint text-amber', crimson: 'bg-crimson-tint text-crimson' }[d.tone]
  return (
    <p className={`animate-rise flex items-start gap-2 rounded-b-lg px-5 py-3 text-[13px] font-medium ${cls}`}>
      <Icon size={15} className="mt-0.5 shrink-0" aria-hidden />
      <span>{d.texto} Registrado en auditoría con firma del analista.</span>
    </p>
  )
}

function Score({ titulo, data, tone, nota }) {
  const pct = ((data.valor - SCORES.min) / (SCORES.max - SCORES.min)) * 100
  const color = tone === 'emerald' ? 'bg-emerald' : 'bg-amber'
  return (
    <div className="bg-surface px-5 py-4 last:rounded-br-lg sm:first:rounded-bl-lg">
      <div className="flex items-center justify-between gap-3">
        <p className="eyebrow">{titulo}</p>
        <Pill tone={tone}>{data.etiqueta}</Pill>
      </div>
      <p className="num mt-2 text-[44px] font-medium leading-none text-ink">{data.valor}</p>
      <div className="mt-4">
        <div className="relative h-1.5 rounded-full bg-canvas">
          <div className={`h-full rounded-full ${color} transition-[width] duration-700`} style={{ width: `${pct}%` }} />
        </div>
        <div className="num mt-1 flex justify-between text-[11px] text-graphite">
          <span>{SCORES.min}</span>
          <span>{SCORES.max}</span>
        </div>
      </div>
      {nota && <p className="mt-2 text-[12px] font-medium text-ink">{nota}</p>}
      <ul className="mt-2 space-y-1">
        {data.factores.map((f) => (
          <li key={f} className="flex gap-2 text-[12.5px] text-graphite">
            <span className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-graphite/60" />
            {f}
          </li>
        ))}
      </ul>
    </div>
  )
}
