import { useMemo, useState } from 'react'
import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { AlertTriangle, Download, FlaskConical, RotateCcw } from 'lucide-react'
import { Card, PageHeader, Pill } from '../components/ui.jsx'
import { CAMPOS, CAMPOS_ESCENARIO, EJEMPLO, ESCENARIOS, FORMULAS, HORAS_JORNADA_MES, SUPUESTOS, estimar, f, validar } from '../impacto/calculo.js'
import { resumenImpacto, NOMBRE_RESUMEN } from '../impacto/resumenPdf.js'
import { descargar } from '../lib/pdf.js'

const campoCls = (error) => `num h-10 w-full rounded-lg border bg-white px-3 text-right text-[16px] text-ink outline-none transition-colors focus:border-brand ${error ? 'border-red-500 bg-red-50' : 'border-line'}`

function Campo({ campo, valor, error, onChange }) {
  const id = `imp-${campo.id}`
  return (
    <div data-campo-impacto={campo.id} data-error={error ? '' : undefined}>
      <label htmlFor={id} className="flex items-baseline justify-between gap-2 text-[14.5px] font-medium text-ink">
        {campo.label}
        <span className="text-[13px] font-normal text-muted">{campo.unidad}</span>
      </label>
      <input id={id} inputMode="decimal" value={valor} onChange={(e) => onChange(e.target.value)} aria-invalid={Boolean(error)} aria-describedby={error ? `${id}-e` : undefined} className={`mt-1 ${campoCls(error)}`} />
      {error && (
        <p id={`${id}-e`} className="mt-1 text-[13.5px] text-red-700">
          {error}
        </p>
      )}
    </div>
  )
}

/** Barra de comparación: dos o tres valores sobre la misma escala. */
function Comparar({ titulo, nota, filas, formato }) {
  const max = Math.max(...filas.map((x) => Math.abs(x.valor)), 1e-9)
  return (
    <Card className="p-4" data-grafico-impacto={titulo}>
      <h3 className="text-[15.5px] font-semibold text-ink">{titulo}</h3>
      <div className="mt-3 space-y-2.5">
        {filas.map((x) => (
          <div key={x.label}>
            <div className="flex items-baseline justify-between gap-3 text-[14px]">
              <span className="text-zinc-700">{x.label}</span>
              <span className="num font-semibold text-ink">{formato(x.valor)}</span>
            </div>
            <div className="mt-1 h-3 rounded-sm bg-zinc-100">
              <div className={`h-3 rounded-sm transition-[width] duration-300 ${x.valor < 0 ? 'bg-red-600' : x.tono ?? 'bg-brand'}`} style={{ width: `${(Math.abs(x.valor) / max) * 100}%` }} data-barra={x.label} />
            </div>
          </div>
        ))}
      </div>
      {nota && <p className="mt-2.5 text-[13.5px] leading-snug text-muted">{nota}</p>}
    </Card>
  )
}

function Resultado({ id, label, valor, nota, tono }) {
  return (
    <div className="rounded-xl border border-line bg-white px-4 py-3" data-resultado={id}>
      <p className="text-[13.5px] font-medium leading-snug text-muted">{label}</p>
      <p className={`num mt-1 text-[23px] font-semibold leading-tight ${tono === 'neg' ? 'text-red-700' : tono === 'pos' ? 'text-emerald-700' : 'text-ink'}`}>{valor}</p>
      <p className="mt-1 text-[13.5px] leading-snug text-muted">{nota}</p>
    </div>
  )
}

export default function ImpactoTab({ visible }) {
  const [base, setBase] = useState(EJEMPLO)
  const [escenarios, setEscenarios] = useState(ESCENARIOS)
  const [activo, setActivo] = useState('moderado')
  const [descargado, setDescargado] = useState(null)

  const escenario = escenarios.find((e) => e.id === activo)
  const { valores, errores } = useMemo(() => validar(base, escenario), [base, escenario])
  const r = useMemo(() => (valores ? estimar(valores) : null), [valores])
  // Los tres escenarios con los mismos datos de partida, para compararlos.
  const comparacion = useMemo(() => escenarios.map((e) => ({ ...e, v: validar(base, e) })).map((e) => ({ ...e, r: e.v.valores ? estimar(e.v.valores) : null })), [base, escenarios])
  const cambiarEscenario = (id, campo, valor) => setEscenarios((lista) => lista.map((e) => (e.id === id ? { ...e, [campo]: valor } : e)))
  const restablecer = () => {
    setBase(EJEMPLO)
    setEscenarios(ESCENARIOS)
    setActivo('moderado')
    setDescargado(null)
  }
  const bajar = () => {
    const doc = resumenImpacto({ valores, r, escenario, comparacion })
    descargar(doc.bytes, NOMBRE_RESUMEN)
    setDescargado({ kb: Math.round(doc.bytes.length / 1024), paginas: doc.paginas })
  }
  const nErrores = Object.keys(errores).length

  return (
    <div className="space-y-4" data-impacto>
      <PageHeader
        title="Impacto en la cooperativa"
        description="Una estimación del efecto operativo de trabajar con flujos asistidos por agentes. Cambie los valores por los de su institución."
        right={
          <Pill tone="amber" icon={FlaskConical}>
            Estimación · requiere un piloto
          </Pill>
        }
      />

      <p className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-[15px] leading-snug text-amber-900" data-aviso-piloto>
        <AlertTriangle size={17} className="mt-0.5 shrink-0" aria-hidden />
        <span>
          Los valores iniciales son de ejemplo y no describen a su cooperativa. Ningún resultado está garantizado: la cobertura y los tiempos reales solo se conocen midiendo un piloto con casos propios.
        </span>
      </p>

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)]">
        {/* Datos de partida */}
        <div className="space-y-4">
          <Card className="p-4">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-[17px] font-semibold text-ink">Sus datos</h2>
              <button type="button" onClick={restablecer} data-accion="restablecer" className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-line px-2.5 text-[13.5px] font-medium text-ink hover:bg-subtle">
                <RotateCcw size={13} aria-hidden /> Valores de ejemplo
              </button>
            </div>
            <div className="mt-3 space-y-3">
              {CAMPOS.map((c) => (
                <Campo key={c.id} campo={c} valor={base[c.id]} error={errores[c.id]} onChange={(v) => setBase((b) => ({ ...b, [c.id]: v }))} />
              ))}
            </div>
          </Card>

          <Card className="p-4" data-escenarios>
            <h2 className="text-[17px] font-semibold text-ink">Escenarios</h2>
            <p className="mt-0.5 text-[13.5px] leading-snug text-muted">Tres hipótesis editables sobre cuánto cubre el flujo asistido y cuánto tarda. Elija una para ver su detalle.</p>
            <div className="mt-3 grid grid-cols-[minmax(0,1fr)_86px_86px] items-center gap-x-2 gap-y-2 text-[14px]">
              <span />
              <span className="text-center text-[12.5px] font-medium leading-tight text-muted">Cobertura %</span>
              <span className="text-center text-[12.5px] font-medium leading-tight text-muted">Min. asistido</span>
              {escenarios.map((e) => {
                const err = validar(base, e).errores
                return (
                  <div key={e.id} className="contents" data-escenario={e.id}>
                    <label className={`flex cursor-pointer items-center gap-2 rounded-lg border px-2.5 py-2 font-medium transition-colors ${activo === e.id ? 'border-brand bg-brand-tint text-ink' : 'border-line text-zinc-700 hover:bg-subtle'}`}>
                      <input type="radio" name="escenario" checked={activo === e.id} onChange={() => setActivo(e.id)} className="accent-[var(--brand-primary)]" />
                      {e.label}
                    </label>
                    {CAMPOS_ESCENARIO.map((c) => (
                      <input key={c.id} inputMode="decimal" value={e[c.id]} onChange={(ev) => cambiarEscenario(e.id, c.id, ev.target.value)} aria-label={`${c.label}, escenario ${e.label.toLowerCase()}`} aria-invalid={Boolean(err[c.id])} title={err[c.id] ?? ''} className={campoCls(err[c.id])} data-esc-campo={c.id} />
                    ))}
                  </div>
                )
              })}
            </div>
            {(errores.cobertura || errores.minAsistido) && (
              <p className="mt-2 text-[13.5px] text-red-700" data-error-escenario>
                {errores.cobertura ? `Cobertura: ${errores.cobertura} ` : ''}
                {errores.minAsistido ? `Tiempo asistido: ${errores.minAsistido}` : ''}
              </p>
            )}
          </Card>
        </div>

        {/* Resultados */}
        <div className="min-w-0 space-y-4">
          {!r ? (
            <Card className="px-5 py-10 text-center" data-sin-resultado>
              <p className="text-[17px] font-semibold text-ink">Revise {nErrores === 1 ? 'el valor marcado' : `los ${nErrores} valores marcados`} en rojo</p>
              <p className="mx-auto mt-1 max-w-[48ch] text-[15px] text-muted">La estimación se calcula cuando todos los campos tienen un número válido. No se muestra ningún resultado parcial.</p>
            </Card>
          ) : (
            <>
              <section aria-label="Capacidad liberada">
                <h2 className="text-[17px] font-semibold text-ink">Capacidad que se libera</h2>
                <p className="text-[13.5px] text-muted">Tiempo del equipo que queda disponible para otras tareas. No es dinero ahorrado ni supone menos personal.</p>
                <div className="mt-2 grid grid-cols-2 gap-3 xl:grid-cols-4">
                  <Resultado id="horasMes" label="Horas liberadas al mes" valor={f.horas(r.horasMes)} nota={r.minutosLiberados < 0 ? 'El flujo asistido tarda más que el manual' : `${f.n(r.asistidas)} solicitudes asistidas`} tono={r.horasMes < 0 ? 'neg' : undefined} />
                  <Resultado id="horasAnio" label="Horas liberadas al año" valor={f.horas(r.horasAnio)} nota="Horas del mes × 12" tono={r.horasAnio < 0 ? 'neg' : undefined} />
                  <Resultado id="jornadas" label="Jornadas completas equivalentes" valor={f.n(r.jornadas, 1)} nota={`Una jornada completa = ${HORAS_JORNADA_MES} h al mes`} tono={r.jornadas < 0 ? 'neg' : undefined} />
                  <Resultado id="extra" label="Solicitudes adicionales posibles" valor={f.n(r.solicitudesExtra)} nota="Con el mismo equipo, al mes" />
                </div>
              </section>

              <section aria-label="Valor estimado">
                <h2 className="text-[17px] font-semibold text-ink">Valor estimado frente al costo</h2>
                <p className="text-[13.5px] text-muted">El tiempo liberado se valora al costo por hora. El costo de la tecnología sí es un gasto en efectivo.</p>
                <div className="mt-2 grid grid-cols-2 gap-3 xl:grid-cols-4">
                  <Resultado id="beneficio" label="Beneficio operativo anual estimado" valor={f.usd(r.beneficioAnual)} nota="Valor del tiempo liberado" tono={r.beneficioAnual < 0 ? 'neg' : undefined} />
                  <Resultado id="neto" label="Beneficio neto del primer año" valor={f.usd(r.netoPrimerAnio)} nota={`Después de ${f.usd(r.inversion)} de tecnología`} tono={r.netoPrimerAnio < 0 ? 'neg' : 'pos'} />
                  <Resultado id="recuperacion" label="Plazo de recuperación" valor={f.meses(r.recuperacion)} nota={r.recuperacion === null ? 'El valor mensual no cubre el costo mensual' : r.recuperacion > 12 ? 'Más de un año' : 'Del costo inicial'} tono={r.recuperacion === null ? 'neg' : undefined} />
                  <Resultado id="roi" label="Retorno del primer año" valor={r.roi === null ? 'No aplica' : f.pct(r.roi)} nota={r.roi === null ? 'No hay costo de tecnología' : 'Beneficio neto ÷ costo de tecnología'} tono={r.roi !== null && r.roi < 0 ? 'neg' : undefined} />
                </div>
                {r.netoPrimerAnio < 0 && (
                  <p className="mt-2 rounded-lg bg-red-50 px-3.5 py-2.5 text-[14.5px] leading-snug text-red-900" data-aviso-negativo>
                    Con estos supuestos el primer año cierra en negativo: el valor del tiempo liberado no alcanza a cubrir el costo de la tecnología.{r.recuperacion !== null && ` El costo inicial se recuperaría en ${f.meses(r.recuperacion)}.`}
                  </p>
                )}
                <p className="mt-2 rounded-lg border border-line bg-subtle px-3.5 py-2.5 text-[14.5px] leading-snug text-zinc-700" data-efectivo>
                  <span className="font-semibold text-ink">Ahorro directo en efectivo: $0.</span> La nómina no cambia. Lo que sí cambia en caja es el costo nuevo de la tecnología: {f.usd(r.costoAnual)} al año más {f.usd(valores.costoInicial)} iniciales.
                </p>
              </section>

              <div className="grid gap-3 md:grid-cols-2">
                <Comparar titulo="Tiempo por solicitud" formato={(v) => `${f.n(v, v % 1 ? 1 : 0)} min`} filas={[{ label: 'Manual', valor: valores.minManual, tono: 'bg-zinc-500' }, { label: 'Asistido', valor: valores.minAsistido }]} nota={r.minutosLiberados >= 0 ? `${f.n(r.minutosLiberados, r.minutosLiberados % 1 ? 1 : 0)} minutos menos por solicitud asistida.` : 'El tiempo asistido es mayor que el manual.'} />
                <Comparar titulo="Carga de trabajo al mes" formato={f.horas} filas={[{ label: 'Hoy, todo manual', valor: r.horasHoy, tono: 'bg-zinc-500' }, { label: 'Con el flujo asistido', valor: r.horasDespues }]} nota={`${f.n(valores.cobertura)}% de las solicitudes pasan por el flujo asistido.`} />
                <Comparar titulo="Capacidad operativa estimada" formato={(v) => `${f.n(v)} solicitudes`} filas={[{ label: 'Solicitudes atendidas hoy', valor: valores.solicitudes, tono: 'bg-zinc-500' }, { label: 'Posibles con el mismo equipo', valor: valores.solicitudes + r.solicitudesExtra }]} nota="Si el tiempo liberado se usara en atender más solicitudes asistidas." />
                <Card className="p-4" data-grafico-impacto="Impacto acumulado en el primer año">
                  <h3 className="text-[15.5px] font-semibold text-ink">Impacto acumulado en el primer año</h3>
                  <div className="mt-2 h-[168px]">
                    {visible && (
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={r.acumulado} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                          <CartesianGrid stroke="#EEF1F4" vertical={false} />
                          <XAxis dataKey="mes" tick={{ fill: '#5B6B79', fontSize: 12 }} tickLine={false} axisLine={{ stroke: '#DFE4EA' }} tickFormatter={(m) => (m % 3 === 0 ? `Mes ${m}` : '')} interval={0} />
                          <YAxis tick={{ fill: '#5B6B79', fontSize: 12 }} tickLine={false} axisLine={false} width={62} tickFormatter={(v) => `${v < 0 ? '−' : ''}$${Math.abs(v) >= 1000 ? `${Math.round(Math.abs(v) / 1000)}K` : Math.round(Math.abs(v))}`} />
                          <Tooltip formatter={(v) => [f.usd(v), 'Acumulado']} labelFormatter={(m) => `Mes ${m}`} contentStyle={{ borderRadius: 8, border: '1px solid #DFE4EA', fontSize: 13 }} />
                          <ReferenceLine y={0} stroke="#5B6B79" strokeDasharray="5 4" />
                          <Line type="linear" dataKey="valor" stroke={r.netoMes < 0 ? '#B42318' : 'var(--brand-primary)'} strokeWidth={2.25} dot={false} isAnimationActive={false} />
                        </LineChart>
                      </ResponsiveContainer>
                    )}
                  </div>
                  <p className="mt-1.5 text-[13.5px] leading-snug text-muted">Valor del tiempo liberado menos el costo de la tecnología. La línea punteada es el punto de equilibrio.</p>
                </Card>
              </div>
            </>
          )}

          <Card className="overflow-hidden" data-comparacion>
            <h2 className="border-b border-line px-4 py-2.5 text-[17px] font-semibold text-ink">Los tres escenarios, con sus mismos datos</h2>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[620px] text-left text-[14.5px]">
                <thead className="bg-subtle text-[13px] text-muted">
                  <tr>
                    {['Escenario', 'Horas al mes', 'Jornadas', 'Beneficio anual', 'Neto primer año', 'Recuperación'].map((c, i) => (
                      <th key={c} className={`px-4 py-2 font-medium ${i ? 'text-right' : ''}`}>
                        {c}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {comparacion.map((e) => (
                    <tr key={e.id} className={`border-t border-line ${e.id === activo ? 'bg-brand-tint' : ''}`} data-fila-escenario={e.id}>
                      <td className="px-4 py-2 font-medium text-ink">{e.label}</td>
                      {e.r ? (
                        <>
                          <td className="num px-4 py-2 text-right">{f.horas(e.r.horasMes)}</td>
                          <td className="num px-4 py-2 text-right">{f.n(e.r.jornadas, 1)}</td>
                          <td className="num px-4 py-2 text-right">{f.usd(e.r.beneficioAnual)}</td>
                          <td className={`num px-4 py-2 text-right font-medium ${e.r.netoPrimerAnio < 0 ? 'text-red-700' : 'text-emerald-700'}`}>{f.usd(e.r.netoPrimerAnio)}</td>
                          <td className="num px-4 py-2 text-right">{f.meses(e.r.recuperacion)}</td>
                        </>
                      ) : (
                        <td colSpan={5} className="px-4 py-2 text-right text-red-700">
                          Tiene valores por corregir
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          <details className="rounded-xl border border-line bg-white" data-formulas>
            <summary className="cursor-pointer select-none px-4 py-3 text-[16px] font-semibold text-ink hover:bg-subtle">Fórmulas y supuestos</summary>
            <div className="grid gap-5 border-t border-line px-4 py-4 md:grid-cols-2">
              <dl className="space-y-2.5">
                {FORMULAS.map(([k, v]) => (
                  <div key={k}>
                    <dt className="text-[14.5px] font-medium text-ink">{k}</dt>
                    <dd className="text-[14px] leading-snug text-muted">{v}</dd>
                  </div>
                ))}
              </dl>
              <ul className="list-disc space-y-2 pl-5 text-[14.5px] leading-snug text-zinc-700">
                {SUPUESTOS.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>
            </div>
          </details>

          <div className="flex flex-wrap items-center gap-3">
            <button type="button" onClick={bajar} disabled={!r} data-accion="resumen-pdf" className="inline-flex h-11 items-center gap-2 rounded-lg bg-brand px-4 text-[15.5px] font-semibold text-white transition-colors hover:bg-brand-dark disabled:opacity-40">
              <Download size={17} aria-hidden /> Descargar resumen ejecutivo (PDF)
            </button>
            {descargado && (
              <p role="status" className="text-[14px] text-emerald-800" data-descargado>
                Descargado: {NOMBRE_RESUMEN} · {descargado.kb} KB
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
