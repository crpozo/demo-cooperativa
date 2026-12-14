import { useEffect, useRef, useState } from 'react'
import { ArrowUp, BookOpen, FileSearch, PenLine, Save, ShieldAlert, X } from 'lucide-react'
import { Button, Card, CardHeader, PageTitle, Pill, Stat } from '../components/ui.jsx'
import { ALERTA, HALLAZGOS, NOTA_CITA, PREGUNTAS, ROII_BORRADOR, SCRIPT_ROII, scriptNormativo } from '../data/compliance.js'
import { fmtUSD } from '../lib/format.js'

export default function ComplianceTab({ run, audit, busy }) {
  const [etapa, setEtapa] = useState('inicio') // inicio | proceso | borrador
  const [texto, setTexto] = useState(ROII_BORRADOR)
  const [estadoRoii, setEstadoRoii] = useState(null) // null | guardado | firmado | descartado

  const investigar = async () => {
    setEtapa('proceso')
    const ok = await run(SCRIPT_ROII)
    if (ok) setEtapa('borrador')
  }

  const cerrar = (tipo) => {
    setEstadoRoii(tipo)
    const eventos = {
      guardado: { action: 'Borrador ROII guardado', detail: `${ALERTA.id} · ${texto.length} caracteres. Pendiente de firma.`, tone: 'neutral' },
      firmado: { action: 'ROII firmado para remisión a la UAFE', detail: `${ALERTA.id} · versión revisada por el Oficial de Cumplimiento. Envío simulado.`, tone: 'emerald' },
      descartado: { action: 'Alerta cerrada como falso positivo', detail: `${ALERTA.id} · el Oficial de Cumplimiento desestimó el reporte con justificación.`, tone: 'amber' },
    }
    audit({ ...eventos[tipo], actor: 'Oficial de Cumplimiento' })
  }

  const pill = estadoRoii === 'firmado'
    ? { tone: 'emerald', text: 'ROII firmado' }
    : estadoRoii === 'descartado'
      ? { tone: 'neutral', text: 'Cerrada sin reporte' }
      : etapa === 'borrador'
        ? { tone: 'amber', text: 'Borrador en revisión' }
        : { tone: 'crimson', text: 'Alerta abierta' }

  return (
    <div className="space-y-5">
      <PageTitle
        eyebrow={`Riesgo y cumplimiento · ${ALERTA.id}`}
        title={ALERTA.tipologia}
        meta={`${ALERTA.socio} · ${ALERTA.cuenta} · ${ALERTA.actividad}`}
        right={<Pill tone={pill.tone} icon={ShieldAlert}>{pill.text}</Pill>}
      />

      <Card>
        <CardHeader
          eyebrow="Alerta de transacción inusual"
          title="6 depósitos en efectivo de $1,850 en 48 horas"
          right={
            <Button icon={FileSearch} onClick={investigar} loading={etapa === 'proceso'} disabled={etapa !== 'inicio' || busy}>
              {etapa === 'borrador' ? 'Investigación completa' : 'Investigar y redactar borrador ROII (UAFE)'}
            </Button>
          }
        />
        <div className="grid grid-cols-2 gap-5 border-b border-line px-5 py-4 sm:grid-cols-4">
          <Stat label="Total depositado" value={fmtUSD(ALERTA.total)} tone="crimson" note="En 48 horas" />
          <Stat label="Perfil mensual" value={fmtUSD(ALERTA.perfilMensual)} note="Promedio 12 meses" />
          <Stat label="Desviación" value="7.9×" tone="crimson" note="Sobre el perfil" />
          <Stat label="Umbral de reporte" value="$10,000" note="Superado en conjunto" />
        </div>

        <div className="px-5 py-4">
          <p className="eyebrow">{etapa === 'borrador' ? 'Línea de tiempo reconstruida' : 'Depósitos detectados'}</p>
          <ol className="mt-3 grid gap-x-5 sm:grid-cols-2">
            {ALERTA.depositos.map((d) => (
              <li key={d.n} className="flex items-center gap-3 border-b border-line py-2 text-[12.5px]">
                <span className="num w-5 text-graphite">{String(d.n).padStart(2, '0')}</span>
                <span className="num whitespace-nowrap text-ink">
                  {d.fecha} · {d.hora}
                </span>
                <span className="min-w-0 flex-1 truncate text-graphite">{d.canal}</span>
                <span className="num font-medium text-ink">{fmtUSD(d.monto, true)}</span>
              </li>
            ))}
          </ol>
        </div>

        {etapa === 'borrador' && (
          <div className="animate-rise border-t border-line">
            <div className="px-5 py-4">
              <p className="eyebrow">Por qué no es un falso positivo</p>
              <div className="mt-3 grid gap-x-6 gap-y-3 sm:grid-cols-2">
                {HALLAZGOS.map((h, i) => (
                  <div key={h.titulo} className="flex gap-3">
                    <span className="num mt-px text-[11px] text-crimson">{String(i + 1).padStart(2, '0')}</span>
                    <div>
                      <p className="text-[13px] font-semibold text-ink">{h.titulo}</p>
                      <p className="mt-0.5 text-[12.5px] leading-relaxed text-graphite">{h.detalle}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="border-t border-line px-5 py-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label htmlFor="roii" className="eyebrow">
                  Borrador ROII · editable
                </label>
                <span className="text-[12px] text-graphite">Redactado por el agente. Revise y edite antes de firmar.</span>
              </div>
              <textarea
                id="roii"
                value={texto}
                onChange={(e) => {
                  setTexto(e.target.value)
                  if (estadoRoii === 'guardado') setEstadoRoii(null)
                }}
                readOnly={estadoRoii === 'firmado' || estadoRoii === 'descartado'}
                rows={16}
                spellCheck={false}
                className="mt-2 w-full resize-y rounded-md border border-line bg-canvas px-4 py-3 font-mono text-[12px] leading-relaxed text-ink focus:border-brand focus:outline-none read-only:text-graphite"
              />
              <div className="mt-3 flex flex-wrap items-center gap-2.5">
                <Button icon={PenLine} onClick={() => cerrar('firmado')} disabled={estadoRoii === 'firmado' || estadoRoii === 'descartado'}>
                  Firmar y remitir a UAFE
                </Button>
                <Button variant="secondary" icon={Save} onClick={() => cerrar('guardado')} disabled={!!estadoRoii}>
                  Guardar borrador
                </Button>
                <Button variant="ghost" icon={X} onClick={() => cerrar('descartado')} disabled={estadoRoii === 'firmado' || estadoRoii === 'descartado'}>
                  Cerrar como falso positivo
                </Button>
                {estadoRoii && (
                  <span className="animate-rise ml-auto text-[12.5px] font-medium text-graphite" role="status">
                    {estadoRoii === 'firmado' && 'Firmado. Envío simulado: no sale de este prototipo.'}
                    {estadoRoii === 'guardado' && 'Borrador guardado. Pendiente de firma.'}
                    {estadoRoii === 'descartado' && 'Alerta cerrada sin reporte.'}
                  </span>
                )}
              </div>
            </div>
          </div>
        )}
      </Card>

      <Asistente run={run} busy={busy} />
    </div>
  )
}

function Asistente({ run, busy }) {
  const [mensajes, setMensajes] = useState([])
  const [pensando, setPensando] = useState(false)
  const [cita, setCita] = useState(null)
  const fin = useRef(null)

  useEffect(() => {
    if (mensajes.length) fin.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [mensajes, pensando, cita])

  const preguntar = async (q) => {
    setMensajes((m) => [...m, { rol: 'user', texto: q.pregunta, key: `u-${m.length}` }])
    setPensando(true)
    const ok = await run(scriptNormativo(q))
    if (!ok) return
    setPensando(false)
    setMensajes((m) => [...m, { rol: 'agent', q, key: `a-${m.length}` }])
  }

  return (
    <Card>
      <CardHeader
        eyebrow="Asistente normativo"
        title="SEPS Segmento 2 · respuestas con citas"
        right={<Pill icon={BookOpen}>Normativa y manuales internos</Pill>}
      />
      <div className="max-h-[420px] space-y-4 overflow-y-auto px-5 py-4">
        {mensajes.length === 0 && (
          <p className="text-[13px] text-graphite">
            Elija una pregunta. Cada respuesta cita el documento y el artículo de donde sale, y puede abrir el fragmento exacto.
          </p>
        )}
        {mensajes.map((m) =>
          m.rol === 'user' ? (
            <p key={m.key} className="animate-rise ml-auto w-fit max-w-[80%] rounded-lg bg-ink px-3.5 py-2 text-[13px] text-white">
              {m.texto}
            </p>
          ) : (
            <div key={m.key} className="animate-rise max-w-[92%]">
              <p className="text-[13.5px] leading-relaxed text-ink">{m.q.respuesta}</p>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {m.q.citas.map((c) => {
                  const on = cita?.id === c.id
                  return (
                    <button
                      key={c.id}
                      type="button"
                      aria-expanded={on}
                      onClick={() => setCita(on ? null : c)}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11.5px] font-semibold transition-colors ${
                        on ? 'border-brand bg-brand text-white' : 'border-line bg-brand-tint text-brand hover:border-brand'
                      }`}
                    >
                      <BookOpen size={11} aria-hidden /> {c.etiqueta}
                    </button>
                  )
                })}
              </div>
              {cita && m.q.citas.some((c) => c.id === cita.id) && (
                <figure className="animate-rise mt-2.5 border-l-2 border-brand bg-canvas px-4 py-3">
                  <figcaption className="eyebrow">{cita.doc}</figcaption>
                  <blockquote className="mt-1.5 font-serif text-[17px] leading-snug text-ink">«{cita.fragmento}»</blockquote>
                  <p className="mt-2 text-[11px] text-graphite">{NOTA_CITA}</p>
                </figure>
              )}
            </div>
          ),
        )}
        {pensando && (
          <p className="flex items-center gap-2 text-[12.5px] text-graphite" role="status">
            <span className="h-1.5 w-1.5 animate-pulse-dot rounded-full bg-brand" />
            Buscando en la base normativa…
          </p>
        )}
        <div ref={fin} />
      </div>
      <div className="flex flex-wrap gap-2 border-t border-line px-5 py-3.5">
        {PREGUNTAS.map((q) => (
          <button
            key={q.id}
            type="button"
            disabled={busy}
            onClick={() => preguntar(q)}
            className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1.5 text-[12.5px] font-medium text-ink transition-colors hover:border-[#C9C6BC] hover:bg-canvas disabled:cursor-not-allowed disabled:opacity-45"
          >
            {q.pregunta}
            <ArrowUp size={12} className="text-graphite" aria-hidden />
          </button>
        ))}
      </div>
    </Card>
  )
}
