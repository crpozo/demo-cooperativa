import { useMemo } from 'react'
import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react'
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { CORTE, PERIODOS, lectura, tablero, valor, variacion } from '../datos/gerencia.js'
import { href, ir } from '../rutas.js'
import Logo from '../../components/Logo.jsx'
import AppSwitcher, { IndicadorDemo } from '../AppSwitcher.jsx'

const VISTAS = [
  { id: null, nombre: 'Indicadores' },
  { id: 'asistente', nombre: 'Asistente de análisis' },
  { id: 'impacto', nombre: 'Impacto estimado' },
]
const TONO = { bien: 'text-[#0B6B3A]', mal: 'text-[#B42318]', neutro: 'text-muted' }

export const periodoDe = (ruta) => (PERIODOS.some((p) => p.id === ruta.params.periodo) ? ruta.params.periodo : 'quincena')

/**
 * Encabezado de Gerencia en una sola fila: selector de aplicaciones, identidad, vistas y periodo.
 * En pantallas pequeñas las vistas pasan a una segunda línea.
 */
export function GerenciaCabecera({ ruta }) {
  const periodo = periodoDe(ruta)
  const indicador = ruta.params.indicador
  return (
    <div className="sticky top-0 z-40 border-b border-line bg-white" data-gerencia-cabecera>
      <div className="mx-auto flex h-14 max-w-[1560px] items-center gap-2 px-2 sm:gap-3 sm:px-5">
        <AppSwitcher />
        <span className="h-6 w-px shrink-0 bg-line" aria-hidden />
        <a href={href('/gerencia')} className="flex shrink-0 items-center gap-2 pl-1 pr-2" aria-label="Gerencia · indicadores">
          <span className="grid h-8 w-8 place-items-center rounded-md bg-brand-dark"><span className="block origin-center scale-[0.72]"><Logo compact /></span></span>
          <span className="text-[16px] font-semibold text-ink">Gerencia</span>
        </a>
        <nav aria-label="Vistas de gerencia" className="no-scrollbar -mb-px hidden h-full items-stretch overflow-x-auto md:flex">
          {VISTAS.map((v) => <Vista key={v.nombre} v={v} ruta={ruta} periodo={periodo} />)}
        </nav>
        <span className="ml-auto" />
        {!ruta.seccion && <span className="hidden text-[13px] text-muted 2xl:inline">Corte al {CORTE}</span>}
        {!ruta.seccion && (
          <div role="radiogroup" aria-label="Periodo de comparación" className="hidden rounded-lg bg-subtle p-0.5 sm:inline-flex" data-periodo>
            {PERIODOS.map((p) => {
              const on = p.id === periodo
              return (
                <button key={p.id} type="button" role="radio" aria-checked={on} onClick={() => ir('/gerencia', { periodo: p.id, indicador }, { reemplazar: true })} className={`h-8 rounded-md px-2.5 text-[14px] font-medium transition-colors lg:px-3 ${on ? 'bg-white text-ink shadow-sm' : 'text-muted hover:text-ink'}`}>
                  {p.nombre}
                </button>
              )
            })}
          </div>
        )}
        <IndicadorDemo className="hidden lg:inline-flex" />
      </div>
      <nav aria-label="Vistas de gerencia" className="no-scrollbar flex h-11 items-stretch overflow-x-auto border-t border-line px-2 md:hidden">
        {VISTAS.map((v) => <Vista key={v.nombre} v={v} ruta={ruta} periodo={periodo} />)}
      </nav>
      {!ruta.seccion && (
        <div role="radiogroup" aria-label="Periodo de comparación" className="flex gap-1 border-t border-line px-3 py-1.5 sm:hidden">
          {PERIODOS.map((p) => {
            const on = p.id === periodo
            return (
              <button key={p.id} type="button" role="radio" aria-checked={on} onClick={() => ir('/gerencia', { periodo: p.id, indicador }, { reemplazar: true })} className={`h-8 flex-1 rounded-md text-[13.5px] font-medium ${on ? 'bg-subtle text-ink' : 'text-muted'}`}>
                {p.nombre}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}

function Vista({ v, ruta, periodo }) {
  const on = (ruta.seccion ?? null) === v.id
  return (
    <a href={href(v.id ? `/gerencia/${v.id}` : '/gerencia', v.id ? null : { periodo })} aria-current={on ? 'page' : undefined} className={`flex shrink-0 items-center whitespace-nowrap border-b-2 px-3 text-[14.5px] font-medium transition-colors ${on ? 'border-brand text-brand' : 'border-transparent text-muted hover:text-ink'}`}>
      {v.nombre}
    </a>
  )
}

function Cambio({ ind, c, previo }) {
  if (c == null) return <span className="text-[13.5px] text-muted">Sin periodo anterior comparable</span>
  const l = lectura(ind, c)
  const Icono = c > 0 ? ArrowUpRight : c < 0 ? ArrowDownRight : Minus
  return (
    <span className={`inline-flex items-center gap-1 text-[13.5px] font-semibold ${TONO[l]}`}>
      <Icono size={15} strokeWidth={2.2} aria-hidden />
      <span className="num">{variacion(ind, c)}</span>
      <span className="font-normal text-muted">vs. {valor(ind, previo)}</span>
    </span>
  )
}

/**
 * Indicadores ejecutivos: los cinco que revisa el equipo directivo cada quince días, con su
 * evolución y el detalle por agencia del indicador elegido. Datos simulados.
 */
export function GerenciaIndicadores({ ruta }) {
  const periodo = periodoDe(ruta)
  const p = PERIODOS.find((x) => x.id === periodo)
  const datos = useMemo(() => tablero(periodo), [periodo])
  const sel = datos.find((d) => d.id === ruta.params.indicador) ?? datos[0]
  const elegir = (id) => ir('/gerencia', { periodo, indicador: id }, { reemplazar: true })
  const maxAg = Math.max(...sel.agencias.map((a) => a.actual))
  const dominio = sel.unidad === 'pct' ? ['auto', 'auto'] : [0, 'auto']

  return (
    <div className="mx-auto max-w-[1560px] px-4 py-5 sm:px-6" data-gerencia>
      <div role="tablist" aria-label="Indicadores principales" className="grid grid-cols-1 overflow-hidden rounded-xl border border-line bg-line sm:grid-cols-2 lg:grid-cols-5" style={{ gap: 1 }}>
        {datos.map((d) => {
          const on = d.id === sel.id
          return (
            <button key={d.id} type="button" role="tab" aria-selected={on} onClick={() => elegir(d.id)} className={`relative bg-white px-5 pb-4 pt-4 text-left transition-colors hover:bg-[#FAFBFC] ${on ? 'bg-[#FAFBFC]' : ''}`} data-kpi={d.id}>
              <span className={`absolute inset-x-0 top-0 h-[3px] transition-colors ${on ? 'bg-brand' : 'bg-transparent'}`} aria-hidden />
              <span className="block text-[14px] font-medium text-muted">{d.nombre}</span>
              <span className="num mt-1.5 block text-[30px] font-semibold leading-none tracking-tight text-ink 2xl:text-[34px]">{valor(d, d.actual)}</span>
              <span className="mt-2.5 block"><Cambio ind={d} c={d.cambio} previo={d.previo} /></span>
              <span className="mt-1 block text-[12.5px] text-muted">{d.id === 'colocacion' ? `Desembolsado en ${p.largo}` : d.ayuda}</span>
            </button>
          )
        })}
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <section className="rounded-xl border border-line bg-white p-5" aria-label={`Evolución de ${sel.nombre}`}>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-[16px] font-semibold text-ink">{sel.nombre} · últimos 12 meses</h2>
            <span className="text-[13px] text-muted">{sel.id === 'colocacion' ? 'Monto mensual' : 'Valor al cierre de cada mes'}</span>
          </div>
          <div className="mt-3 h-[260px] 2xl:h-[300px]" data-grafico-gerencia>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={sel.serie} margin={{ top: 6, right: 8, bottom: 0, left: 0 }}>
                <defs>
                  <linearGradient id="g-ger" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#0c5795" stopOpacity={0.16} />
                    <stop offset="100%" stopColor="#0c5795" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} stroke="#E6EBF0" />
                <XAxis dataKey="mes" tickLine={false} axisLine={false} tick={{ fontSize: 12.5, fill: '#5B6B79' }} interval="preserveStartEnd" />
                <YAxis domain={dominio} tickLine={false} axisLine={false} width={74} tick={{ fontSize: 12.5, fill: '#5B6B79' }} tickFormatter={(v) => valor(sel, v)} />
                <Tooltip formatter={(v) => [valor(sel, v), sel.nombre]} contentStyle={{ borderRadius: 8, borderColor: '#DFE4EA', fontSize: 13.5 }} />
                <Area type="monotone" dataKey="v" stroke="#0c5795" strokeWidth={2} fill="url(#g-ger)" isAnimationActive={false} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="rounded-xl border border-line bg-white" aria-label={`${sel.nombre} por agencia`}>
          <h2 className="border-b border-line px-5 py-3 text-[16px] font-semibold text-ink">{sel.nombre} por agencia</h2>
          <ul className="divide-y divide-line">
            {sel.agencias.map((a) => (
              <li key={a.id} className="grid grid-cols-[minmax(0,1fr)_96px_92px] items-center gap-3 px-5 py-2" data-agencia-kpi={a.id}>
                <span className="min-w-0">
                  <span className="block truncate text-[14px] text-ink">{a.nombre}</span>
                  <span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-subtle"><span className="block h-full rounded-full bg-brand/70" style={{ width: `${(a.actual / maxAg) * 100}%` }} /></span>
                </span>
                <span className="num text-right text-[14px] font-semibold text-ink">{valor(sel, a.actual)}</span>
                <span className="text-right">{a.previo != null && <span className={`num text-[12.5px] font-semibold ${TONO[lectura(sel, sel.unidad === 'pct' ? a.actual - a.previo : a.actual / a.previo - 1)]}`}>{variacion(sel, sel.unidad === 'pct' ? a.actual - a.previo : a.actual / a.previo - 1)}</span>}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
      <p className="mt-4 text-[13px] text-muted">
        Corte al {CORTE}. Datos simulados para la demostración; no corresponden a cifras reales de la Cooperativa. Variación frente a {p.id === 'quincena' ? 'el corte anterior (15 días)' : `el inicio de ${p.largo}`}; la colocación se compara con el periodo anterior de igual duración.{' '}
        <a href={href('/gerencia/asistente')} className="font-semibold text-brand hover:underline">Preguntar al asistente de análisis</a>
      </p>
    </div>
  )
}
