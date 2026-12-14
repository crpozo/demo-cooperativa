import { useEffect, useRef, useState } from 'react'
import { AlertTriangle, BarChart3, Check, CornerDownLeft, FileWarning, Lightbulb, Play, Scale, Search, Table2 } from 'lucide-react'
import { Button, Card, CardHeader, PageTitle, Pill, Stat } from '../components/ui.jsx'
import InsightChart, { InsightTable } from '../components/InsightChart.jsx'
import { CONCILIACION, CONSULTAS, SCRIPT_CONCILIACION, scriptConsulta } from '../data/operations.js'
import { fmtInt, fmtUSD } from '../lib/format.js'

const VISTAS = [
  { id: 'conciliacion', label: 'Conciliación y revisión documental', icon: Scale },
  { id: 'tablero', label: 'Tablero gerencial', icon: BarChart3 },
]

export default function OperationsTab(props) {
  const [vista, setVista] = useState('conciliacion')
  return (
    <div className="space-y-5">
      <PageTitle
        eyebrow="Operación interna y gerencia"
        title={vista === 'conciliacion' ? 'Conciliación diaria' : 'Pregunte a sus datos'}
        meta={
          vista === 'conciliacion'
            ? `${CONCILIACION.fecha} · Banca Móvil y SPI contra el core contable`
            : 'Consultas en lenguaje natural sobre cartera, captaciones y colocación'
        }
        right={
          <div role="tablist" aria-label="Vista" className="inline-flex rounded-md border border-line bg-surface p-0.5">
            {VISTAS.map((v) => {
              const on = v.id === vista
              return (
                <button
                  key={v.id}
                  role="tab"
                  aria-selected={on}
                  onClick={() => setVista(v.id)}
                  className={`inline-flex h-8 items-center gap-1.5 rounded-[5px] px-3 text-[12.5px] font-semibold transition-colors duration-200 ${
                    on ? 'bg-ink text-white' : 'text-graphite hover:text-ink'
                  }`}
                >
                  <v.icon size={13} aria-hidden /> {v.label}
                </button>
              )
            })}
          </div>
        }
      />
      <div className={vista === 'conciliacion' ? 'animate-rise' : 'hidden'}>
        <Conciliacion {...props} />
      </div>
      <div className={vista === 'tablero' ? 'animate-rise' : 'hidden'}>
        <Tablero {...props} />
      </div>
    </div>
  )
}

/** Anima un contador entero hacia el valor objetivo. */
function useConteo(objetivo, ms = 700) {
  const [valor, setValor] = useState(objetivo)
  const actual = useRef(objetivo)
  useEffect(() => {
    const desde = actual.current
    const t0 = performance.now()
    let raf
    const tick = (t) => {
      const p = Math.min(1, (t - t0) / ms)
      actual.current = Math.round(desde + (objetivo - desde) * p)
      setValor(actual.current)
      if (p < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [objetivo, ms])
  return valor
}

function Conciliacion({ run, audit, busy }) {
  const [etapa, setEtapa] = useState('inicio')
  const [paso, setPaso] = useState(-1)
  const [resueltas, setResueltas] = useState({})
  const lista = etapa === 'lista'
  const cargados = paso < 0 ? 0 : CONCILIACION.avance[Math.min(paso + 1, CONCILIACION.avance.length - 1)]
  const procesados = useConteo(cargados)
  const cuadrados = useConteo(paso >= 3 ? CONCILIACION.cuadrados : 0, 1100)
  const excepciones = paso >= 5 ? 2 : paso >= 4 ? 1 : 0

  const ejecutar = async () => {
    setEtapa('proceso')
    const ok = await run(SCRIPT_CONCILIACION, { onStep: (i, fase) => fase === 'done' && setPaso(i) })
    if (ok) setEtapa('lista')
  }

  const resolver = (e) => {
    setResueltas((r) => ({ ...r, [e.id]: true }))
    audit({
      action: `${e.accion}: ${e.titulo}`,
      detail: `${e.id} · ${fmtUSD(e.monto, true)} · ${e.hecho}.`,
      actor: e.actor,
      tone: 'emerald',
    })
  }

  return (
    <div className="space-y-5">
      <Card>
        <CardHeader
          eyebrow="Cierre operativo"
          title="Canales electrónicos contra libro diario"
          right={
            <Button icon={Play} onClick={ejecutar} loading={etapa === 'proceso'} disabled={etapa !== 'inicio' || busy}>
              {lista ? 'Conciliación ejecutada' : 'Ejecutar conciliación diaria (Banca Móvil / SPI)'}
            </Button>
          }
        />
        <div className="grid grid-cols-3 gap-5 px-5 py-4">
          <Stat label="Registros procesados" value={fmtInt(procesados)} note={`de ${fmtInt(CONCILIACION.total)}`} />
          <Stat label="Cuadrados automáticamente" value={fmtInt(cuadrados)} note={lista ? '99.84% sin intervención' : 'Cruce contra el core'} tone={lista ? 'emerald' : undefined} />
          <Stat label="Excepciones aisladas" value={excepciones} note={lista ? 'Requieren decisión' : 'Pendiente de análisis'} tone={excepciones ? 'amber' : undefined} />
        </div>
        <div className="px-5">
          <div className="h-1 overflow-hidden rounded-full bg-canvas" role="progressbar" aria-valuemin={0} aria-valuemax={CONCILIACION.total} aria-valuenow={procesados}>
            <div className="h-full rounded-full bg-brand transition-[width] duration-700 ease-out" style={{ width: `${(cargados / CONCILIACION.total) * 100}%` }} />
          </div>
        </div>
        <ul className="mt-4 grid border-t border-line sm:grid-cols-3">
          {CONCILIACION.fuentes.map((f, i) => {
            const ok = paso >= i
            return (
              <li key={f.nombre} className="flex items-center justify-between gap-3 border-line px-5 py-3 sm:border-r sm:last:border-r-0">
                <span className="text-[12.5px] text-ink">{f.nombre}</span>
                <span className={`num flex items-center gap-1.5 text-[12.5px] ${ok ? 'text-ink' : 'text-graphite/60'}`}>
                  {ok && <Check size={12} strokeWidth={3} className="text-emerald" aria-hidden />}
                  {fmtInt(f.registros)}
                </span>
              </li>
            )
          })}
        </ul>
      </Card>

      {lista ? (
        <div className="grid gap-5 xl:grid-cols-2">
          {CONCILIACION.excepciones.map((e, i) => {
            const hecho = resueltas[e.id]
            return (
              <Card key={e.id} className="animate-rise flex flex-col" style={{ animationDelay: `${i * 90}ms` }}>
                <div className="flex-1 px-5 py-4">
                  <div className="flex items-center justify-between gap-3">
                    <Pill tone={hecho ? 'emerald' : 'amber'} icon={hecho ? Check : i === 0 ? AlertTriangle : FileWarning}>
                      {hecho ? 'Gestionada' : e.tipo}
                    </Pill>
                    <span className="num text-[11px] text-graphite">{e.id}</span>
                  </div>
                  <h3 className="mt-3 text-[15px] font-semibold text-ink">{e.titulo}</h3>
                  <p className="num mt-1 text-[22px] font-medium text-ink">{fmtUSD(e.monto, true)}</p>
                  <p className="mt-2 text-[12.5px] leading-relaxed text-graphite">{e.detalle}</p>
                  <p className="num mt-3 border-l-2 border-line pl-3 text-[11.5px] text-graphite">{e.evidencia}</p>
                </div>
                <div className="flex items-center justify-between gap-3 border-t border-line px-5 py-3">
                  <span className="text-[12px] text-graphite">{hecho ? e.hecho : `Autoriza: ${e.actor}`}</span>
                  <Button variant={hecho ? 'secondary' : 'primary'} icon={hecho ? Check : undefined} disabled={hecho} onClick={() => resolver(e)}>
                    {hecho ? 'Registrado' : e.accion}
                  </Button>
                </div>
              </Card>
            )
          })}
        </div>
      ) : (
        <p className="rounded-lg border border-dashed border-line px-5 py-6 text-center text-[13px] text-graphite">
          Al ejecutar, el agente cruza cada registro contra el libro diario y deja aquí solo las excepciones que necesitan una decisión.
        </p>
      )}
    </div>
  )
}

function Tablero({ run, audit, busy }) {
  const [texto, setTexto] = useState('')
  const [resultado, setResultado] = useState(null)
  const [cargando, setCargando] = useState(false)
  const [aviso, setAviso] = useState(false)
  const [verTabla, setVerTabla] = useState(false)
  const [asignada, setAsignada] = useState({})

  const consultar = async (c) => {
    setAviso(false)
    setTexto(c.pregunta)
    setCargando(true)
    setResultado(null)
    setVerTabla(false)
    const ok = await run(scriptConsulta(c))
    if (!ok) return
    setCargando(false)
    setResultado(c)
  }

  const enviar = (e) => {
    e.preventDefault()
    const q = texto.toLowerCase()
    const c = CONSULTAS.find((x) => x.claves.some((k) => q.includes(k)))
    if (c) consultar(c)
    else setAviso(true)
  }

  const asignar = (c) => {
    setAsignada((a) => ({ ...a, [c.id]: true }))
    audit({ action: 'Recomendación aceptada por Gerencia', detail: `${c.recomendacion.titulo}. Asignada al área responsable para seguimiento.`, actor: 'Gerencia General', tone: 'emerald' })
  }

  return (
    <div className="space-y-5">
      <Card>
        <form onSubmit={enviar} className="flex items-center gap-3 px-5 py-3.5">
          <Search size={18} className="shrink-0 text-graphite" aria-hidden />
          <input
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            placeholder="Pregunte sobre mora, captaciones o colocación…"
            aria-label="Consulta en lenguaje natural"
            className="min-w-0 flex-1 bg-transparent text-[16px] text-ink placeholder:text-graphite/60 focus:outline-none"
          />
          <button
            type="submit"
            disabled={busy || !texto.trim()}
            className="inline-flex h-7 items-center gap-1.5 rounded border border-line px-2 font-mono text-[11px] text-graphite transition-colors hover:text-ink disabled:opacity-40"
          >
            Enter <CornerDownLeft size={11} aria-hidden />
          </button>
        </form>
        <div className="border-t border-line px-5 py-3">
          <p className="eyebrow">Preguntas sugeridas</p>
          <ul className="mt-1">
            {CONSULTAS.map((c) => (
              <li key={c.id}>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => consultar(c)}
                  className={`group flex w-full items-center justify-between gap-3 rounded px-2 py-1.5 text-left text-[13px] transition-colors hover:bg-canvas disabled:cursor-not-allowed disabled:opacity-50 ${
                    resultado?.id === c.id ? 'font-semibold text-ink' : 'text-ink'
                  }`}
                >
                  <span>{c.pregunta}</span>
                  <CornerDownLeft size={12} className="shrink-0 text-graphite opacity-0 transition-opacity group-hover:opacity-100" aria-hidden />
                </button>
              </li>
            ))}
          </ul>
          {aviso && (
            <p className="mt-2 text-[12.5px] text-amber" role="status">
              Este prototipo responde las 3 consultas sugeridas. Elija una de la lista.
            </p>
          )}
        </div>
      </Card>

      {cargando && (
        <Card className="px-5 py-10 text-center">
          <p className="flex items-center justify-center gap-2 text-[13px] text-graphite" role="status">
            <span className="h-1.5 w-1.5 animate-pulse-dot rounded-full bg-brand" />
            El agente está consultando el Data Warehouse. Siga las tablas consultadas en el panel derecho.
          </p>
        </Card>
      )}

      {resultado && (
        <div key={resultado.id} className="animate-rise space-y-5">
          <Card>
            <div className="grid grid-cols-1 gap-5 px-5 py-4 sm:grid-cols-3">
              {resultado.kpis.map((k) => (
                <Stat key={k.label} {...k} />
              ))}
            </div>
          </Card>

          <Card>
            <CardHeader
              eyebrow={resultado.subtitulo}
              title={resultado.titulo}
              right={
                <Button variant="secondary" icon={verTabla ? BarChart3 : Table2} onClick={() => setVerTabla((v) => !v)}>
                  {verTabla ? 'Ver gráfico' : 'Ver tabla'}
                </Button>
              }
            />
            <div className="px-5 py-4">
              {verTabla ? <InsightTable chart={resultado.chart} /> : <InsightChart chart={resultado.chart} />}
              <p className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11.5px] text-graphite">
                Tablas consultadas:
                {resultado.tablas.map((t) => (
                  <code key={t} className="rounded border border-line bg-canvas px-1.5 py-0.5 font-mono text-[11px] text-ink">
                    {t}
                  </code>
                ))}
                <span>· Datos simulados</span>
              </p>
            </div>
          </Card>

          <Card className="border-l-2 border-l-brand">
            <div className="flex flex-wrap items-start justify-between gap-4 px-5 py-4">
              <div className="min-w-0 max-w-[62ch]">
                <p className="eyebrow flex items-center gap-1.5">
                  <Lightbulb size={12} aria-hidden /> Recomendación ejecutiva
                </p>
                <h3 className="mt-1.5 font-serif text-[24px] leading-tight text-ink">{resultado.recomendacion.titulo}</h3>
                <p className="mt-2 text-[13px] leading-relaxed text-graphite">{resultado.recomendacion.texto}</p>
              </div>
              <Button icon={asignada[resultado.id] ? Check : undefined} disabled={asignada[resultado.id]} onClick={() => asignar(resultado)}>
                {asignada[resultado.id] ? 'Asignada' : 'Aceptar y asignar'}
              </Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  )
}
