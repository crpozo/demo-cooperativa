import { useMemo, useState } from 'react'
import { AlertTriangle, BarChart3, Check, CornerDownLeft, Play, Search, Table2 } from 'lucide-react'
import { AgentTag, Button, Card, CardHeader, Focus, PageHeader, Pill } from '../components/ui.jsx'
import InsightChart, { InsightTable } from '../components/InsightChart.jsx'
import { useAgent } from '../agent/AgentContext.jsx'
import { useCountUp } from '../lib/useCountUp.js'
import { AGENCIAS, LOTE, METRICAS, PERIODOS, REGISTROS } from '../data/operations.js'
import { fmtInt, fmtUSD } from '../lib/format.js'

const VISTAS = [
  { id: 'conciliacion', label: 'Conciliación' },
  { id: 'tablero', label: 'Tablero gerencial' },
]

export default function OperationsTab({ view, onView }) {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Operación y Gerencia"
        description={view === 'conciliacion' ? `Conciliación diaria · Banca Móvil, SPI y pagarés contra el core · ${LOTE.fecha}` : 'Pregunte a los datos de la cooperativa en lenguaje natural'}
        right={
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
        }
      />
      <div className={view === 'conciliacion' ? 'animate-rise' : 'hidden'}>
        <Conciliacion />
      </div>
      <div className={view === 'tablero' ? 'animate-rise' : 'hidden'}>
        <Tablero />
      </div>
    </div>
  )
}

const COLS = 'grid grid-cols-[96px_104px_minmax(200px,1fr)_104px_150px_130px] items-center gap-x-3 px-5'
const EXCEPCIONES = REGISTROS.filter((r) => r.excepcion)

function Conciliacion() {
  const [estados, setEstados] = useState({}) // id → 'ok' | 'exc'
  const [abiertas, setAbiertas] = useState({})
  const [resueltas, setResueltas] = useState({}) // id → 'manual' | 'auto'
  const [cuadrados, setCuadrados] = useState(0)
  const agent = useAgent('operacion-conciliacion', { total: 5, needs: 'tables', play })
  const trabajando = agent.phase === 'running'
  const conteo = useCountUp(cuadrados, 500)
  const nExc = Object.values(estados).filter((e) => e === 'exc').length

  function play() {
    setEstados({})
    setAbiertas({})
    setResueltas({})
    setCuadrados(0)
    agent.start(async (a) => {
      a.step(1, `Cargando ${fmtInt(LOTE.total)} registros de Banca Móvil, SPI y pagarés…`)
      a.focus('tabla', 'Cargando…')
      await a.wait(800)

      a.step(2, 'Cruzando cada registro contra el core…')
      let ok = 0
      const normales = REGISTROS.length - EXCEPCIONES.length
      for (const r of REGISTROS) {
        a.focus(`fila-${r.id}`, 'Verificando…')
        await a.wait(r.excepcion ? 420 : 190)
        if (!r.excepcion) setCuadrados(Math.round((LOTE.cuadrados * ++ok) / normales))
        setEstados((s) => ({ ...s, [r.id]: r.excepcion ? 'exc' : 'ok' }))
      }

      for (const [i, r] of EXCEPCIONES.entries()) {
        a.step(3 + i, `Analizando excepción: ${r.excepcion.titulo.toLowerCase()}…`)
        a.focus(`fila-${r.id}`, 'Analizando…')
        await a.wait(1000)
        setAbiertas((s) => ({ ...s, [r.id]: true }))
        await a.wait(500)
      }

      a.step(5, 'Preparando acciones correctivas…')
      a.focus(null)
      await a.wait(300)
      if (a.perms().auto) {
        setResueltas(Object.fromEntries(EXCEPCIONES.map((r) => [r.id, 'auto'])))
        a.done('2 excepciones corregidas sin revisión humana')
      } else {
        a.awaiting()
      }
    })
  }

  const resolver = (id) => {
    const next = { ...resueltas, [id]: 'manual' }
    setResueltas(next)
    if (EXCEPCIONES.every((r) => next[r.id])) agent.finish('Conciliación cerrada · 2 excepciones gestionadas')
  }

  return (
    <div className="space-y-5">
      <Focus active={agent.on('tabla')} label={agent.focus?.label} className="rounded-xl">
        <Card className={agent.on('tabla') ? '!border-blue-600' : ''}>
          <CardHeader
            title="Registros del día"
            description={`Muestra de ${REGISTROS.length} registros · el agente procesa el lote completo de ${fmtInt(LOTE.total)}`}
            right={
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                <p className="text-[12.5px] text-zinc-600">
                  <span className="num font-semibold text-ink">{fmtInt(conteo)}</span> de <span className="num">{fmtInt(LOTE.total)}</span> cuadrados
                  {nExc > 0 && (
                    <>
                      {' · '}
                      <span className="num font-semibold text-amber-700">{nExc}</span> {nExc === 1 ? 'excepción' : 'excepciones'}
                    </>
                  )}
                </p>
                <Button size="sm" icon={Play} onClick={play} loading={trabajando} disabled={!agent.perms.tables}>
                  {trabajando ? 'Conciliando' : cuadrados ? 'Ejecutar de nuevo' : 'Ejecutar agente'}
                </Button>
              </div>
            }
          />
          <div className="h-0.5 bg-zinc-100">
            <div className="h-full bg-emerald-600 transition-[width] duration-500 ease-out" style={{ width: `${(cuadrados / LOTE.total) * 100}%` }} />
          </div>
          <div className="overflow-x-auto">
            <div className="min-w-[860px]" role="table" aria-label="Registros a conciliar">
              <div className={`${COLS} border-b border-zinc-200/80 bg-subtle py-2 font-mono text-[10.5px] font-medium uppercase tracking-[0.08em] text-muted`} role="row">
                <span>Referencia</span>
                <span>Origen</span>
                <span>Detalle</span>
                <span className="text-right">Monto</span>
                <span>Core contable</span>
                <span>Estado</span>
              </div>
              {REGISTROS.map((r) => {
                const activo = agent.on(`fila-${r.id}`)
                const e = estados[r.id]
                const hecho = resueltas[r.id]
                return (
                  <div key={r.id} className="border-b border-zinc-100 last:border-0">
                    <div
                      role="row"
                      className={`${COLS} relative py-2.5 text-[13px] transition-colors duration-200 ${
                        activo ? 'agent-focus z-10 rounded-lg bg-blue-50/40' : e === 'exc' && !hecho ? 'bg-amber-50/60' : ''
                      }`}
                    >
                      <span className="num text-[12px] text-zinc-600">{r.id}</span>
                      <span className="text-zinc-600">{r.origen}</span>
                      <span className="truncate font-medium text-ink">{r.detalle}</span>
                      <span className="num text-right text-ink">{fmtUSD(r.monto, true)}</span>
                      <span className={`num text-[12px] ${e === 'exc' && r.core === 'Sin asiento' ? 'font-medium text-amber-700' : 'text-zinc-600'}`}>{e ? r.core : '—'}</span>
                      <span>
                        {hecho ? (
                          <Pill tone="green" icon={Check} className="animate-rise">
                            Gestionada
                          </Pill>
                        ) : e === 'exc' ? (
                          <Pill tone="amber" icon={AlertTriangle} className="animate-rise">
                            Excepción
                          </Pill>
                        ) : e === 'ok' ? (
                          <span className="animate-rise flex items-center gap-1 text-[12px] text-emerald-700">
                            <Check size={13} strokeWidth={2.5} aria-hidden /> Cuadrado
                          </span>
                        ) : (
                          <span className="text-[12px] text-zinc-300">Pendiente</span>
                        )}
                      </span>
                      {activo && <AgentTag>{agent.focus.label}</AgentTag>}
                    </div>

                    {abiertas[r.id] && (
                      <div className="animate-rise flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t border-dashed border-zinc-200 bg-subtle px-5 py-3.5">
                        <div className="min-w-0 max-w-[68ch]">
                          <p className="text-[13px] font-semibold text-ink">{r.excepcion.titulo}</p>
                          <p className="mt-0.5 text-[12.5px] leading-relaxed text-zinc-600">{r.excepcion.texto}</p>
                          <p className="num mt-1.5 text-[11.5px] text-muted">{r.excepcion.propuesta}</p>
                        </div>
                        {hecho ? (
                          <p className="text-right text-[12.5px] font-medium text-emerald-700" role="status">
                            {r.excepcion.hecho}
                            <span className="num block text-[11px] font-normal text-muted">
                              {hecho === 'auto' ? 'Sin revisión humana' : 'Autorizado por ti'} · registrado en auditoría
                            </span>
                          </p>
                        ) : (
                          <Button onClick={() => resolver(r.id)} disabled={trabajando}>
                            {r.excepcion.accion}
                          </Button>
                        )}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        </Card>
      </Focus>
    </div>
  )
}

function Tablero() {
  const [metrica, setMetrica] = useState('colocacion')
  const [periodo, setPeriodo] = useState('6M')
  const [consulta, setConsulta] = useState('')
  const [resumen, setResumen] = useState(null)
  const [verTabla, setVerTabla] = useState(false)
  const [siguiente, setSiguiente] = useState(0)
  const agent = useAgent('operacion-tablero', { total: 6, needs: 'tables', play: () => preguntar(METRICAS[siguiente]) })
  const trabajando = agent.phase === 'running'
  const m = METRICAS.find((x) => x.id === metrica)
  const datos = useMemo(() => (m.periodo ? m.chart.datos.slice(-m.puntos[periodo]) : m.chart.datos), [m, periodo])

  function preguntar(q) {
    setSiguiente((METRICAS.indexOf(q) + 1) % METRICAS.length)
    setResumen(null)
    setVerTabla(false)
    agent.start(async (a) => {
      a.step(1, 'Interpretando la pregunta…')
      a.focus('consulta', 'Leyendo…')
      await a.type(q.pregunta, setConsulta, 420)
      await a.wait(350)

      a.step(2, `Cambiando filtro: Métrica → ${q.nombre}`)
      a.focus('f-metrica', 'Agente filtrando…')
      await a.wait(550)
      setMetrica(q.id)
      await a.wait(450)

      a.step(3, q.periodo ? `Cambiando filtro: Periodo → ${q.periodo}` : 'Filtro Periodo: corte al 11 dic')
      a.focus('f-periodo', 'Agente filtrando…')
      await a.wait(550)
      if (q.periodo) setPeriodo(q.periodo)
      await a.wait(450)

      a.step(4, `Cambiando filtros: Producto → ${q.producto} · ${AGENCIAS}`)
      a.focus('f-producto', 'Agente filtrando…')
      await a.wait(800)

      a.step(5, 'Validando totales contra el balance del core…')
      a.focus('grafico', 'Verificando…')
      await a.wait(1000)

      a.step(6, 'Redactando resumen ejecutivo…')
      a.focus('resumen', 'Agente escribiendo…')
      setResumen('')
      await a.type(q.resumen, setResumen, 1100)
      a.done('Tablero actualizado · 3 filtros aplicados por el agente')
    })
  }

  const manual = (fn) => () => {
    if (trabajando) return
    fn()
    setResumen(null)
    setConsulta('')
  }

  return (
    <div className="space-y-5">
      <Focus active={agent.on('consulta')} label={agent.focus?.label} className="rounded-xl">
        <Card className={agent.on('consulta') ? '!border-blue-600 !bg-transparent' : ''}>
          <div className="flex items-center gap-3 px-4 py-3">
            <Search size={17} strokeWidth={1.75} className="shrink-0 text-muted" aria-hidden />
            <p className={`min-w-0 flex-1 truncate text-[15px] ${consulta ? 'text-ink' : 'text-zinc-400'} ${agent.on('consulta') ? 'caret' : ''}`}>
              {consulta || 'Pregunte sobre mora, captaciones o colocación…'}
            </p>
            <kbd className="hidden items-center gap-1 rounded-md border border-zinc-200 px-1.5 py-0.5 font-mono text-[11px] text-muted sm:flex">
              Enter <CornerDownLeft size={10} aria-hidden />
            </kbd>
          </div>
          <div className="flex flex-wrap gap-2 border-t border-zinc-200/80 px-4 py-3">
            {METRICAS.map((q) => (
              <button
                key={q.id}
                type="button"
                disabled={trabajando || !agent.perms.tables}
                onClick={() => preguntar(q)}
                className="rounded-full border border-zinc-200 bg-white px-3 py-1.5 text-left text-[12.5px] font-medium text-zinc-700 transition-colors hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {q.pregunta}
              </button>
            ))}
          </div>
        </Card>
      </Focus>

      <Card>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-3 border-b border-zinc-200/80 px-5 py-3.5">
          <Focus active={agent.on('f-metrica')} label={agent.focus?.label}>
            <Segmented label="Métrica" options={METRICAS.map((x) => ({ id: x.id, label: x.nombre }))} value={metrica} onChange={(id) => manual(() => setMetrica(id))()} />
          </Focus>
          <Focus active={agent.on('f-periodo')} label={agent.focus?.label}>
            {m.periodo ? (
              <Segmented label="Periodo" options={PERIODOS.map((p) => ({ id: p, label: p }))} value={periodo} onChange={(p) => manual(() => setPeriodo(p))()} mono />
            ) : (
              <FiltroFijo label="Periodo" value="Corte 11 dic" />
            )}
          </Focus>
          <Focus active={agent.on('f-producto')} label={agent.focus?.label} className="flex flex-wrap gap-2">
            <FiltroFijo label="Producto" value={m.producto} />
            <FiltroFijo label="Agencia" value={AGENCIAS} />
          </Focus>
          <Button variant="secondary" size="sm" icon={verTabla ? BarChart3 : Table2} onClick={() => setVerTabla((v) => !v)} className="ml-auto">
            {verTabla ? 'Ver gráfico' : 'Ver tabla'}
          </Button>
        </div>

        <div className="grid grid-cols-1 gap-4 border-b border-zinc-200/80 px-5 py-4 sm:grid-cols-3">
          {m.kpis.map((k) => (
            <div key={k.label} className="animate-rise">
              <p className="label">{k.label}</p>
              <p className={`num mt-1 text-[20px] font-semibold leading-tight ${k.tone === 'red' ? 'text-red-700' : k.tone === 'green' ? 'text-emerald-700' : 'text-ink'}`}>{k.value}</p>
              <p className="mt-0.5 text-[12px] text-muted">{k.note}</p>
            </div>
          ))}
        </div>

        {resumen !== null && (
          <Focus active={agent.on('resumen')} label={agent.focus?.label} className="mx-5 mt-4 !rounded-lg border border-zinc-200 bg-subtle px-4 py-3">
            <p className="text-[11.5px] font-medium text-muted">Resumen del agente</p>
            <p className={`mt-1 max-w-[95ch] text-[13.5px] leading-relaxed text-ink ${agent.on('resumen') ? 'caret' : ''}`}>{resumen}</p>
          </Focus>
        )}

        <Focus active={agent.on('grafico')} label={agent.focus?.label} className="m-2 px-3 py-3">
          <p className="mb-1 text-[12.5px] text-muted">
            <span className="font-medium text-ink">{m.chart.serie}</span> · {m.producto} · {m.periodo ? `últimos ${periodo}` : 'corte al 11 dic 2026'} · datos simulados
          </p>
          {verTabla ? <InsightTable chart={m.chart} datos={datos} /> : <InsightChart key={`${metrica}-${periodo}`} chart={m.chart} datos={datos} />}
        </Focus>
      </Card>
    </div>
  )
}

function Segmented({ label, options, value, onChange, mono }) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-[12px] font-medium text-muted">{label}</span>
      <div className="inline-flex flex-wrap rounded-lg bg-zinc-100 p-0.5" role="group" aria-label={label}>
        {options.map((o) => (
          <button
            key={o.id}
            type="button"
            aria-pressed={o.id === value}
            onClick={() => onChange(o.id)}
            className={`h-7 rounded-md px-2.5 text-[12.5px] font-medium transition-all duration-150 ${mono ? 'num' : ''} ${o.id === value ? 'bg-white text-ink shadow-sm' : 'text-muted hover:text-ink'}`}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  )
}

function FiltroFijo({ label, value }) {
  return (
    <span className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-2.5 text-[12.5px]">
      <span className="text-muted">{label}</span>
      <span className="font-medium text-ink">{value}</span>
    </span>
  )
}
