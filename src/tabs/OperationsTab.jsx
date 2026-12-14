import { useMemo, useState } from 'react'
import { AlertTriangle, BarChart3, Check, CornerDownLeft, Search, Table2 } from 'lucide-react'
import AgentHeader from '../components/Pipeline.jsx'
import CoreWindow from '../components/CoreWindow.jsx'
import InsightChart, { InsightLegend, InsightTable } from '../components/InsightChart.jsx'
import { Button, Card, Pill } from '../components/ui.jsx'
import { useAgent } from '../agent/AgentContext.jsx'
import { useCountUp } from '../lib/useCountUp.js'
import { ETAPAS_CONC, ETAPAS_TAB, EXCEPCIONES, FUENTES, IMPACTO_CONC, IMPACTO_TAB, LOTE, METRICAS, PERIODOS, PRODUCTOS, REGISTROS } from '../data/operations.js'
import { fmtInt, fmtUSD } from '../lib/format.js'

const VISTAS = [
  { id: 'conciliacion', label: 'Conciliación' },
  { id: 'tablero', label: 'Tablero gerencial' },
]

export default function OperationsTab({ view, onView, visible }) {
  const selector = (
    <div role="tablist" aria-label="Vista" className="inline-flex rounded-lg bg-zinc-100 p-0.5">
      {VISTAS.map((v) => (
        <button
          key={v.id}
          role="tab"
          aria-selected={v.id === view}
          onClick={() => onView(v.id)}
          className={`h-8 rounded-md px-3 text-[13px] font-medium transition-all duration-150 ${v.id === view ? 'bg-white text-ink shadow-sm' : 'text-muted hover:text-ink'}`}
        >
          {v.label}
        </button>
      ))}
    </div>
  )
  return (
    <>
      <div className={view === 'conciliacion' ? 'animate-rise' : 'hidden'}>
        <Conciliacion selector={selector} />
      </div>
      <div className={view === 'tablero' ? 'animate-rise' : 'hidden'}>
        <Tablero selector={selector} visible={visible && view === 'tablero'} />
      </div>
    </>
  )
}

const COLS = 'grid grid-cols-[92px_minmax(0,1fr)_96px_132px_104px] items-center gap-x-3 px-3.5'

function Conciliacion({ selector }) {
  const [tab, setTab] = useState('bm')
  const [estados, setEstados] = useState({}) // id → 'ok' | 'exc'
  const [abiertas, setAbiertas] = useState({})
  const [resueltas, setResueltas] = useState({}) // id → 'manual' | 'auto'
  const [cuadrados, setCuadrados] = useState(0)
  const agent = useAgent('operacion-conciliacion', { needs: 'tables' })
  const conteo = useCountUp(cuadrados, 600)
  const ids = Object.keys(EXCEPCIONES)

  const play = () => {
    setTab('bm')
    setEstados({})
    setAbiertas({})
    setResueltas({})
    setCuadrados(0)
    agent.start(async (a) => {
      let total = 0
      for (const [i, f] of FUENTES.entries()) {
        a.stage(i + 1, `Cruzando ${fmtInt(f.registros)} registros de ${f.label} contra el core…`)
        await a.go(`ctab-${f.id}`, 'abriendo')
        await a.click()
        setTab(f.id)
        await a.wait(250)
        for (const r of REGISTROS.filter((x) => x.tab === f.id)) {
          await a.go(`fila-${r.id}`, r.excepcion ? 'no cuadra' : 'verificando')
          if (r.excepcion) await a.wait(350)
          setEstados((s) => ({ ...s, [r.id]: r.excepcion ? 'exc' : 'ok' }))
        }
        total += f.cuadran
        setCuadrados(total)
        await a.wait(300)
      }

      a.stage(4, 'Analizando las 2 excepciones y preparando la corrección…')
      await a.go('exc-SPI-L03', 'proponiendo asiento')
      setAbiertas({ 'SPI-L03': true })
      await a.wait(900)
      setAbiertas({ 'SPI-L03': true, 'PG-1187': true })
      await a.wait(250)
      await a.go('pagare-garante', 'firma faltante')
      await a.click()
      await a.wait(1100)
      a.hide()
      if (a.perms().auto) {
        setResueltas(Object.fromEntries(ids.map((id) => [id, 'auto'])))
        a.done('2 excepciones corregidas sin revisión humana')
      } else {
        a.awaiting()
      }
    })
  }

  const resolver = (id) => {
    const next = { ...resueltas, [id]: 'manual' }
    setResueltas(next)
    if (ids.every((x) => next[x])) agent.finish('Conciliación cerrada · 2 excepciones gestionadas')
  }

  const tabs = FUENTES.map((f) => ({ id: f.id, label: f.label, count: fmtInt(f.registros), agentId: `ctab-${f.id}` }))
  const filas = REGISTROS.filter((r) => r.tab === tab)
  const fuente = FUENTES.find((f) => f.id === tab)

  return (
    <div className="space-y-4">
      <AgentHeader agent={agent} onPlay={play} extra={selector} title="Conciliación diaria" description={`Banca Móvil, SPI y pagarés contra el core contable · ${LOTE.fecha}`} stages={ETAPAS_CONC} impact={IMPACTO_CONC} />

      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,372px)]">
        <CoreWindow url={`core.coacpolitecnica.fin.ec/conciliacion/2026-12-11/${tab}`} tabs={tabs} active={tab} onTab={(t) => !agent.running && setTab(t)}>
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-zinc-200/80 px-3.5 py-2">
            <p className="text-[12.5px] text-zinc-600">
              <span className="num text-[16px] font-semibold text-ink">{fmtInt(conteo)}</span> de <span className="num">{fmtInt(LOTE.total)}</span> registros cuadrados
            </p>
            <p className="text-[11.5px] text-muted">
              Muestra de {filas.length} de {fmtInt(fuente.registros)} en esta pestaña
            </p>
          </div>
          <div className="h-1 bg-zinc-100">
            <div className="h-full bg-emerald-600 transition-[width] duration-700 ease-out" style={{ width: `${(cuadrados / LOTE.total) * 100}%` }} />
          </div>
          <div className="overflow-x-auto">
            <div className="min-w-[560px]" role="table" aria-label={`Registros de ${fuente.label}`}>
              <div className={`${COLS} border-b border-zinc-200/80 bg-subtle py-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.08em] text-muted`} role="row">
                <span>Referencia</span>
                <span>Detalle</span>
                <span className="text-right">Monto</span>
                <span>Core contable</span>
                <span>Estado</span>
              </div>
              {filas.map((r) => {
                const e = estados[r.id]
                const hecho = resueltas[r.id]
                return (
                  <div
                    key={r.id}
                    role="row"
                    data-agent={`fila-${r.id}`}
                    className={`${COLS} border-b border-zinc-100 py-2.5 text-[12.5px] transition-colors duration-200 last:border-0 ${agent.on(`fila-${r.id}`) ? 'agent-focus' : e === 'exc' && !hecho ? 'bg-amber-50/70' : ''}`}
                  >
                    <span className="num text-[11.5px] text-zinc-600">{r.id}</span>
                    <span className="truncate font-medium text-ink">{r.detalle}</span>
                    <span className="num text-right text-ink">{fmtUSD(r.monto, true)}</span>
                    <span className={`num text-[11.5px] ${e === 'exc' && r.core === 'Sin asiento' ? 'font-medium text-amber-700' : 'text-zinc-600'}`}>{e ? r.core : '—'}</span>
                    <span>
                      {hecho ? (
                        <Pill tone="green" icon={Check}>
                          Gestionada
                        </Pill>
                      ) : e === 'exc' ? (
                        <Pill tone="amber" icon={AlertTriangle} className="animate-rise">
                          Excepción
                        </Pill>
                      ) : e === 'ok' ? (
                        <span className="animate-rise flex items-center gap-1 text-[12px] font-medium text-emerald-700">
                          <span className="grid h-4 w-4 place-items-center rounded-full bg-emerald-600 text-white">
                            <Check size={10} strokeWidth={3.5} aria-hidden />
                          </span>
                          Cuadrado
                        </span>
                      ) : (
                        <span className="text-[12px] text-zinc-300">Pendiente</span>
                      )}
                    </span>
                  </div>
                )
              })}
            </div>
          </div>
        </CoreWindow>

        <div className="space-y-3">
          <p className="font-mono text-[10.5px] font-medium uppercase tracking-[0.1em] text-muted">Excepciones · {Object.keys(abiertas).length} de 2</p>
          {!Object.keys(abiertas).length && <p className="rounded-xl border border-dashed border-zinc-200 px-4 py-6 text-center text-[12.5px] text-muted">Aquí aparecerán solo los casos que necesitan una decisión.</p>}

          {abiertas['SPI-L03'] && (
            <Excepcion id="SPI-L03" hecho={resueltas['SPI-L03']} onResolver={resolver} agent={agent}>
              <table className="num mt-2 w-full text-[11px]">
                <tbody>
                  <tr className="border-t border-zinc-200">
                    <td className="py-1 text-zinc-600">Debe · 4.5 Gastos de operación</td>
                    <td className="py-1 text-right text-ink">$42.50</td>
                  </tr>
                  <tr className="border-t border-zinc-200">
                    <td className="py-1 text-zinc-600">Haber · 1.1 Fondos disponibles BCE</td>
                    <td className="py-1 text-right text-ink">$42.50</td>
                  </tr>
                </tbody>
              </table>
            </Excepcion>
          )}

          {abiertas['PG-1187'] && (
            <Excepcion id="PG-1187" hecho={resueltas['PG-1187']} onResolver={resolver} agent={agent}>
              <Pagare activo={agent.on('pagare-garante')} />
            </Excepcion>
          )}
        </div>
      </div>
    </div>
  )
}

function Excepcion({ id, hecho, onResolver, agent, children }) {
  const e = EXCEPCIONES[id]
  return (
    <article data-agent={`exc-${id}`} className={`animate-rise rounded-xl border bg-white p-3.5 ${agent.on(`exc-${id}`) ? 'agent-focus border-brand' : 'border-zinc-200'}`}>
      <div className="flex items-start justify-between gap-3">
        <p className="text-[13px] font-semibold leading-snug text-ink">{e.titulo}</p>
        <span className="num shrink-0 text-[10.5px] text-muted">{id}</span>
      </div>
      <p className="mt-0.5 text-[12px] leading-snug text-zinc-600">{e.texto}</p>
      {children}
      <div className="mt-3 flex items-center justify-between gap-3">
        {hecho ? (
          <p className="flex items-center gap-1.5 text-[12.5px] font-medium text-emerald-700" role="status">
            <Check size={14} strokeWidth={2.5} aria-hidden /> {e.hecho}
            {hecho === 'auto' && <span className="font-normal text-amber-700">· sin revisión humana</span>}
          </p>
        ) : (
          <>
            <span className="text-[11.5px] text-muted">Requiere tu autorización</span>
            <Button size="sm" onClick={() => onResolver(id)} disabled={agent.running}>
              {e.accion}
            </Button>
          </>
        )}
      </div>
    </article>
  )
}

/** Visor del pagaré: deja en evidencia el recuadro de firma vacío. */
function Pagare({ activo }) {
  return (
    <div className="mt-2.5 rounded-lg border border-zinc-300 bg-[#FCFCFA] p-3">
      <div className="flex items-baseline justify-between gap-2 border-b border-zinc-300 pb-1.5">
        <p className="text-[10.5px] font-bold tracking-wide text-ink">PAGARÉ A LA ORDEN</p>
        <p className="num text-[9.5px] text-zinc-500">MC-2026-1187 · pág. 2</p>
      </div>
      <p className="mt-1.5 text-[9.5px] leading-snug text-zinc-600">
        Debo y pagaré a la orden de la Cooperativa de Ahorro y Crédito Politécnica Ltda. la suma de <span className="num font-semibold text-ink">USD 6,000.00</span> en 24 cuotas mensuales. Documento ficticio.
      </p>
      <div className="mt-2.5 grid grid-cols-2 gap-2.5">
        <div className="rounded-md border border-zinc-300 bg-white px-2 pb-1.5 pt-1">
          <svg viewBox="0 0 120 34" className="h-9 w-full" aria-label="Firma del deudor">
            <path d="M6 24c8-14 14-16 16-6s6 8 12-4 10-6 12 4 8 6 14-6 12 2 18 4 14-6 30-8" fill="none" stroke="#1E3A8A" strokeWidth="1.6" strokeLinecap="round" />
          </svg>
          <p className="border-t border-zinc-300 pt-1 text-[8.5px] text-zinc-600">Firma del Deudor</p>
          <p className="flex items-center gap-1 text-[8.5px] font-medium text-emerald-700">
            <Check size={9} strokeWidth={3} aria-hidden /> Detectada · 98.7%
          </p>
        </div>
        <div data-agent="pagare-garante" className={`rounded-md border-2 border-dashed border-red-500 bg-red-50/70 px-2 pb-1.5 pt-1 ${activo ? 'agent-focus' : ''}`}>
          <div className="grid h-9 place-items-center text-[9px] font-semibold uppercase tracking-wider text-red-600">Faltante</div>
          <p className="border-t border-red-300 pt-1 text-[8.5px] text-zinc-700">Firma del Garante Solidario</p>
          <p className="flex items-center gap-1 text-[8.5px] font-semibold text-red-700">
            <AlertTriangle size={9} aria-hidden /> Sin trazo detectado
          </p>
        </div>
      </div>
    </div>
  )
}

const porProducto = (id) => METRICAS.find((m) => m.producto === id)

function Tablero({ selector, visible }) {
  const [producto, setProducto] = useState('todos')
  const [periodo, setPeriodo] = useState('6M')
  const [consulta, setConsulta] = useState('')
  const [resumen, setResumen] = useState(null)
  const [verTabla, setVerTabla] = useState(false)
  const [siguiente, setSiguiente] = useState(0)
  const agent = useAgent('operacion-tablero', { needs: 'tables' })
  const m = porProducto(producto)
  const datos = useMemo(() => (m.periodo ? m.chart.datos.slice(-m.puntos[periodo]) : m.chart.datos), [m, periodo])

  const preguntar = (q) => {
    setSiguiente((METRICAS.indexOf(q) + 1) % METRICAS.length)
    setResumen(null)
    setVerTabla(false)
    agent.start(async (a) => {
      a.stage(1, 'Interpretando la pregunta en lenguaje natural…')
      await a.go('consulta', 'leyendo')
      await a.type(q.pregunta, setConsulta, 500)
      await a.wait(300)

      a.stage(2, 'Moviendo los filtros del tablero…')
      if (q.periodo) {
        await a.go(`per-${q.periodo}`, `periodo ${q.periodo}`)
        await a.click()
        setPeriodo(q.periodo)
        await a.wait(350)
      }
      await a.go(`prod-${q.producto}`, PRODUCTOS.find((p) => p.id === q.producto).label.toLowerCase())
      await a.click()
      setProducto(q.producto)
      await a.wait(450)

      a.stage(3, 'Consultando el Core y validando los totales…')
      await a.go('grafico', 'graficando')
      await a.wait(1100)

      a.stage(4, 'Redactando el resumen ejecutivo…')
      await a.go('resumen', 'escribiendo')
      setResumen('')
      await a.type(q.resumen, setResumen, 1300)
      a.done('Tablero actualizado · filtros aplicados por el agente')
    })
  }

  const manual = (fn) => {
    if (agent.running) return
    fn()
    setResumen(null)
    setConsulta('')
  }

  return (
    <div className="space-y-4">
      <AgentHeader agent={agent} onPlay={() => preguntar(METRICAS[siguiente])} extra={selector} title="Tablero gerencial" description="Pregunte a los datos de la cooperativa en lenguaje natural" stages={ETAPAS_TAB} impact={IMPACTO_TAB} />

      <Card data-agent="consulta" className={agent.on('consulta') ? 'agent-focus !rounded-xl border-brand' : ''}>
        <div className="flex items-center gap-3 px-3.5 py-2.5">
          <Search size={16} strokeWidth={1.75} className="shrink-0 text-muted" aria-hidden />
          <p className={`min-w-0 flex-1 truncate text-[14.5px] ${consulta ? 'text-ink' : 'text-zinc-400'} ${agent.on('consulta') ? 'caret' : ''}`}>{consulta || 'Pregunte sobre mora, captaciones o colocación…'}</p>
          <kbd className="hidden items-center gap-1 rounded-md border border-zinc-200 px-1.5 py-0.5 font-mono text-[11px] text-muted sm:flex">
            Enter <CornerDownLeft size={10} aria-hidden />
          </kbd>
        </div>
        <div className="flex flex-wrap gap-2 border-t border-zinc-200/80 px-3.5 py-2.5">
          {METRICAS.map((q) => (
            <button
              key={q.id}
              type="button"
              disabled={agent.running || !!agent.blocked}
              onClick={() => preguntar(q)}
              className="rounded-full border border-zinc-200 bg-white px-3 py-1 text-left text-[12.5px] font-medium text-zinc-700 transition-colors hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {q.pregunta}
            </button>
          ))}
        </div>
      </Card>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {m.kpis.map((k) => (
          <div key={k.label} className="animate-rise rounded-xl border border-zinc-200/80 bg-white px-3.5 py-3">
            <p className="truncate text-[11.5px] font-medium text-muted">{k.label}</p>
            <p className={`num mt-1 text-[21px] font-semibold leading-tight ${k.tone === 'red' ? 'text-red-700' : k.tone === 'green' ? 'text-emerald-700' : 'text-ink'}`}>{k.value}</p>
            <p className="mt-0.5 truncate text-[11.5px] text-muted">{k.note}</p>
          </div>
        ))}
      </div>

      <Card>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2.5 border-b border-zinc-200/80 px-4 py-2.5">
          <p className="mr-auto text-[14px] font-semibold text-ink">{m.nombre}</p>
          <Segmented label="Periodo" prefix="per" options={PERIODOS.map((p) => ({ id: p, label: p }))} value={m.periodo ? periodo : null} disabled={!m.periodo} onChange={(p) => manual(() => setPeriodo(p))} agent={agent} mono />
          <Segmented label="Producto" prefix="prod" options={PRODUCTOS} value={producto} onChange={(p) => manual(() => setProducto(p))} agent={agent} />
          <Button variant="secondary" size="sm" icon={verTabla ? BarChart3 : Table2} onClick={() => setVerTabla((v) => !v)}>
            {verTabla ? 'Gráfico' : 'Tabla'}
          </Button>
        </div>

        {resumen !== null && (
          <div data-agent="resumen" className={`mx-4 mt-3 rounded-lg border border-zinc-200 bg-subtle px-3.5 py-2.5 ${agent.on('resumen') ? 'agent-focus border-brand' : ''}`}>
            <p className="font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-muted">Resumen del agente</p>
            <p className={`mt-1 text-[13px] leading-relaxed text-ink ${agent.on('resumen') ? 'caret' : ''}`}>{resumen}</p>
          </div>
        )}

        <div data-agent="grafico" className={`m-2 rounded-lg px-2 py-2 ${agent.on('grafico') ? 'agent-focus' : ''}`}>
          <div className="mb-1 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-1">
            <InsightLegend chart={m.chart} />
            <p className="text-[11.5px] text-muted">{m.periodo ? `Últimos ${periodo}` : 'Corte al 11 dic 2026'} · datos simulados</p>
          </div>
          {verTabla ? <InsightTable chart={m.chart} datos={datos} /> : visible ? <InsightChart key={`${m.id}-${periodo}`} chart={m.chart} datos={datos} /> : <div className="h-[250px]" />}
        </div>
      </Card>
    </div>
  )
}

function Segmented({ label, prefix, options, value, onChange, disabled, agent, mono }) {
  return (
    <div className={`flex items-center gap-2 ${disabled ? 'opacity-50' : ''}`}>
      <span className="text-[12px] font-medium text-muted">{label}</span>
      <div className="inline-flex rounded-lg bg-zinc-100 p-0.5" role="group" aria-label={label}>
        {options.map((o) => (
          <button
            key={o.id}
            type="button"
            disabled={disabled}
            aria-pressed={o.id === value}
            data-agent={`${prefix}-${o.id}`}
            onClick={() => onChange(o.id)}
            className={`h-7 rounded-md px-2.5 text-[12.5px] font-medium transition-all duration-150 ${mono ? 'num' : ''} ${
              agent.on(`${prefix}-${o.id}`) ? 'agent-focus bg-white text-ink' : o.id === value ? 'bg-white text-ink shadow-sm' : 'text-muted hover:text-ink'
            }`}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  )
}
