import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Activity, Check, Inbox, Pause, Play, RotateCcw, UserRound, X } from 'lucide-react'
import { Card, PageHeader, Pill } from '../components/ui.jsx'
import { AGENTES } from '../agent/orquesta.js'
import { DEPARTAMENTOS, TIPOS } from '../centro/datos.js'
import { CAPACIDAD, ORDEN_AGENTES, avanzar, crear, enReposo, metricas, resolver, transcurrido } from '../centro/motor.js'

const CARGAS = [1, 10, 50, 100]
const VELOCIDADES = [1, 2, 4, 8]
const PASO_MS = 200
const reloj = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`
const ESTADO = {
  cola: { label: 'En cola', cls: 'border-zinc-200 bg-zinc-50 text-zinc-700' },
  procesando: { label: 'En proceso', cls: 'border-blue-200 bg-blue-50 text-blue-800' },
  intervencion: { label: 'Requiere a una persona', cls: 'border-amber-300 bg-amber-50 text-amber-900' },
  completada: { label: 'Completada', cls: 'border-emerald-200 bg-emerald-50 text-emerald-800' },
}
const nombreAgente = (id) => (id ? AGENTES[id].nombre : '—')
const seg = 'inline-flex h-9 items-center justify-center px-3 text-[14.5px] font-medium transition-colors'

function Segmentos({ opciones, valor, onChange, etiqueta, render = (o) => o }) {
  return (
    <div role="group" aria-label={etiqueta} className="inline-flex overflow-hidden rounded-lg border border-line bg-white">
      {opciones.map((o) => (
        <button key={o} type="button" aria-pressed={o === valor} onClick={() => onChange(o)} className={`${seg} border-r border-line last:border-r-0 ${o === valor ? 'bg-brand text-white' : 'text-ink hover:bg-subtle'}`}>
          {render(o)}
        </button>
      ))}
    </div>
  )
}

/** Fila de la tabla. Solo se vuelve a pintar si cambió el caso (`rev`), su segundo transcurrido o la selección. */
const Fila = memo(
  function Fila({ c, tiempo, sel, onAbrir }) {
    const e = ESTADO[c.estado]
    return (
      <tr data-caso={c.id} data-estado={c.estado} onClick={() => onAbrir(c.id)} className={`cursor-pointer border-b border-line text-[14.5px] transition-colors hover:bg-subtle ${sel ? 'bg-brand-tint' : ''}`}>
        <td className="py-2 pl-4 pr-3">
          <button type="button" className="text-left font-medium text-ink underline-offset-2 hover:underline" aria-label={`Abrir el caso de ${c.socio.nombre}`}>
            {c.socio.nombre}
          </button>
          <span className="num block text-[12.5px] text-muted">
            {c.id} · {c.socio.ciudad}
          </span>
        </td>
        <td className="px-3 py-2 text-zinc-700">{TIPOS[c.tipo].label}</td>
        <td className="px-3 py-2 text-zinc-700">{nombreAgente(c.agente)}</td>
        <td className="px-3 py-2 text-zinc-700">{c.accion}</td>
        <td className="num px-3 py-2 text-right text-zinc-700">{tiempo}</td>
        <td className="px-3 py-2">
          <span className={`inline-block whitespace-nowrap rounded-md border px-2 py-0.5 text-[13px] font-medium ${e.cls}`}>{e.label}</span>
        </td>
        <td className="py-2 pl-3 pr-4 text-[14px] text-amber-900">{c.pendiente ?? <span className="text-zinc-300">—</span>}</td>
      </tr>
    )
  },
  (a, b) => a.c === b.c && a.rev === b.rev && a.tiempo === b.tiempo && a.sel === b.sel,
)

function Metrica({ id, label, valor, nota, tono = 'text-ink' }) {
  return (
    <Card className="px-4 py-3" data-metrica={id}>
      <p className="text-[13.5px] font-medium text-muted">{label}</p>
      <p className={`num mt-0.5 text-[34px] font-semibold leading-none ${tono}`}>{valor}</p>
      <p className="mt-1.5 text-[13px] text-muted">{nota}</p>
    </Card>
  )
}

export default function CentroTab({ visible }) {
  const [carga, setCarga] = useState(10)
  const [vel, setVel] = useState(2)
  const [corriendo, setCorriendo] = useState(false)
  const [iniciada, setIniciada] = useState(false)
  const [, pintar] = useState(0)
  const [depto, setDepto] = useState('')
  const [agente, setAgente] = useState('')
  const [soloHumanas, setSoloHumanas] = useState(false)
  const [abierto, setAbierto] = useState(null)
  const sim = useRef(null)
  if (!sim.current) sim.current = crear(carga)
  const s = sim.current
  const velRef = useRef(vel)
  velRef.current = vel

  // Reloj de la simulación: avanza solo mientras corre y el módulo está a la vista.
  useEffect(() => {
    if (!corriendo || !visible) return
    const id = setInterval(() => {
      avanzar(sim.current, (PASO_MS / 1000) * velRef.current)
      if (enReposo(sim.current)) setCorriendo(false)
      pintar((n) => n + 1)
    }, PASO_MS)
    return () => clearInterval(id)
  }, [corriendo, visible])

  const reiniciar = useCallback((n) => {
    sim.current = crear(n)
    setCorriendo(false)
    setIniciada(false)
    setAbierto(null)
    setSoloHumanas(false)
    setDepto('')
    setAgente('')
    pintar((x) => x + 1)
  }, [])
  const elegirCarga = (n) => {
    setCarga(n)
    reiniciar(n)
  }
  const alternar = () => {
    setIniciada(true)
    setCorriendo((c) => !c)
  }
  const atender = (id) => {
    if (resolver(sim.current, id)) {
      setIniciada(true)
      setCorriendo(true) // el caso vuelve a los agentes: el reloj debe seguir
      pintar((n) => n + 1)
    }
  }
  const abrir = useCallback((id) => setAbierto(id), [])
  useEffect(() => {
    if (!abierto) return
    const key = (e) => e.key === 'Escape' && setAbierto(null)
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [abierto])

  const m = metricas(s)
  const reposo = enReposo(s)
  const recibidos = s.casos.filter((c) => c.estado !== 'programada')
  const visibles = recibidos.filter((c) => (!depto || c.depto === depto) && (!agente || c.agente === agente) && (!soloHumanas || c.estado === 'intervencion'))
  const caso = abierto ? s.porId.get(abierto) : null
  const filtrando = depto || agente || soloHumanas
  const estadoSim = !iniciada ? 'Lista para iniciar' : corriendo ? 'En marcha' : reposo ? (m.intervencion ? 'Los agentes terminaron: quedan casos para personas' : 'Todas las solicitudes están completadas') : 'En pausa'
  const deptos = useMemo(() => DEPARTAMENTOS, [])

  return (
    <div className="space-y-4" data-centro data-corriendo={corriendo || undefined} data-reposo={reposo || undefined}>
      <PageHeader
        title="Centro de operaciones"
        description="Varios agentes atienden a la vez distintos procesos de la Cooperativa y piden a una persona cuando hace falta."
        right={
          <Pill tone="amber" icon={Activity}>
            Simulación de carga de trabajo
          </Pill>
        }
      />

      {/* Controles */}
      <Card className="flex flex-wrap items-center gap-x-5 gap-y-3 px-4 py-3" data-controles>
        <div className="flex items-center gap-2">
          <span className="text-[14px] font-medium text-muted">Solicitudes</span>
          <Segmentos opciones={CARGAS} valor={carga} onChange={elegirCarga} etiqueta="Cantidad de solicitudes a simular" />
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[14px] font-medium text-muted">Velocidad</span>
          <Segmentos opciones={VELOCIDADES} valor={vel} onChange={setVel} etiqueta="Velocidad de la simulación" render={(o) => `${o}×`} />
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={alternar} disabled={reposo && iniciada} data-accion="marcha" className="inline-flex h-10 items-center gap-2 rounded-lg bg-brand px-4 text-[15px] font-semibold text-white transition-colors hover:bg-brand-dark disabled:opacity-40">
            {corriendo ? <Pause size={16} aria-hidden /> : <Play size={16} aria-hidden />}
            {corriendo ? 'Pausar' : iniciada ? 'Reanudar' : 'Iniciar simulación'}
          </button>
          <button type="button" onClick={() => reiniciar(carga)} data-accion="reiniciar" className="inline-flex h-10 items-center gap-2 rounded-lg border border-line px-3.5 text-[15px] font-medium text-ink transition-colors hover:bg-subtle">
            <RotateCcw size={15} aria-hidden /> Reiniciar
          </button>
        </div>
        <p className="ml-auto text-right text-[14px] text-muted" aria-live="polite">
          <span className="font-medium text-ink" data-estado-sim>
            {estadoSim}
          </span>
          <span className="block">
            Reloj de la simulación <span className="num font-semibold text-ink" data-reloj>{reloj(s.t)}</span>
          </span>
        </p>
      </Card>

      {/* Métricas: contadas sobre el estado de cada solicitud */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Metrica id="recibidas" label="Solicitudes recibidas" valor={m.recibidas} nota={m.porLlegar ? `${m.porLlegar} por llegar de ${s.n}` : `Las ${s.n} ya llegaron`} />
        <Metrica id="procesando" label="En procesamiento" valor={m.procesando} nota="Con un agente o en su cola" tono="text-brand" />
        <Metrica id="completadas" label="Completadas" valor={m.completadas} nota="Cerradas, con o sin ayuda humana" tono="text-emerald-700" />
        <Metrica id="intervencion" label="Requieren intervención humana" valor={m.intervencion} nota="Detenidas hasta que una persona decida" tono={m.intervencion ? 'text-amber-700' : 'text-ink'} />
      </div>

      {/* Reparto del trabajo entre agentes */}
      <section aria-label="Reparto del trabajo entre agentes">
        <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-[17px] font-semibold text-ink">Cómo se reparte el trabajo</h2>
          <p className="text-[13px] text-muted">Cada cuadro es una solicitud en manos del agente. Pulse un agente para ver solo sus casos.</p>
        </div>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-7">
          {ORDEN_AGENTES.map((id) => {
            const a = s.agentes[id]
            const Icono = AGENTES[id].icon
            const sel = agente === id
            return (
              <button key={id} type="button" aria-pressed={sel} onClick={() => setAgente(sel ? '' : id)} data-agente-centro={id} data-activos={a.activos.size} data-cola={a.cola.length} className={`rounded-xl border bg-white px-3 py-2.5 text-left transition-colors ${sel ? 'border-brand shadow-[0_0_0_1px_var(--brand-primary)]' : 'border-line hover:border-zinc-400'}`}>
                <span className="flex items-center gap-1.5 text-[13px] font-semibold text-ink 2xl:gap-2 2xl:text-[14px]">
                  <Icono size={16} strokeWidth={1.75} className="shrink-0 text-brand" aria-hidden />
                  <span className="truncate capitalize" title={AGENTES[id].nombre}>{AGENTES[id].nombre.replace(/^Agente (de )?/, '')}</span>
                </span>
                <span className="mt-2 flex gap-1" aria-hidden>
                  {Array.from({ length: CAPACIDAD[id] }, (_, i) => (
                    <i key={i} className={`h-3 flex-1 rounded-sm transition-colors duration-200 ${i < a.activos.size ? 'bg-brand' : 'bg-zinc-200'}`} />
                  ))}
                </span>
                <span className="num mt-1.5 block text-[13px] text-zinc-700">
                  {a.activos.size} de {CAPACIDAD[id]} en curso
                </span>
                <span className="num block text-[13px] text-muted">
                  {a.cola.length} en cola · {a.hechos} tareas hechas
                </span>
              </button>
            )
          })}
          <button type="button" aria-pressed={soloHumanas} onClick={() => setSoloHumanas((v) => !v)} data-agente-centro="persona" className={`rounded-xl border px-3 py-2.5 text-left transition-colors ${soloHumanas ? 'border-amber-500 bg-amber-50 shadow-[0_0_0_1px_#f59e0b]' : m.intervencion ? 'border-amber-300 bg-amber-50 hover:border-amber-500' : 'border-line bg-white hover:border-zinc-400'}`}>
            <span className="flex items-center gap-2 text-[14px] font-semibold text-ink">
              <UserRound size={16} strokeWidth={1.75} className="shrink-0 text-amber-700" aria-hidden /> Personas
            </span>
            <span className="num mt-1.5 block text-[24px] font-semibold leading-none text-amber-800">{m.intervencion}</span>
            <span className="mt-1.5 block text-[13px] text-zinc-700">revisiones pendientes</span>
          </button>
        </div>
      </section>

      {/* Tabla de operaciones */}
      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-line px-4 py-2.5" data-filtros>
          <h2 className="mr-auto text-[17px] font-semibold text-ink">
            Operaciones en curso{' '}
            <span className="num text-[14px] font-normal text-muted" data-conteo>
              {filtrando ? `${visibles.length} de ${recibidos.length}` : recibidos.length}
            </span>
          </h2>
          <label className="flex items-center gap-2 text-[14px] text-muted">
            Área
            <select value={depto} onChange={(e) => setDepto(e.target.value)} data-filtro="depto" className="h-9 rounded-lg border border-line bg-white px-2 text-[14.5px] text-ink">
              <option value="">Todas</option>
              {deptos.map((d) => (
                <option key={d}>{d}</option>
              ))}
            </select>
          </label>
          <label className="flex items-center gap-2 text-[14px] text-muted">
            Agente
            <select value={agente} onChange={(e) => setAgente(e.target.value)} data-filtro="agente" className="h-9 rounded-lg border border-line bg-white px-2 text-[14.5px] text-ink">
              <option value="">Todos</option>
              {ORDEN_AGENTES.map((id) => (
                <option key={id} value={id}>
                  {AGENTES[id].nombre}
                </option>
              ))}
            </select>
          </label>
          <button type="button" aria-pressed={soloHumanas} onClick={() => setSoloHumanas((v) => !v)} data-filtro="humanas" className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-[14.5px] font-medium transition-colors ${soloHumanas ? 'border-amber-500 bg-amber-100 text-amber-900' : 'border-line text-ink hover:bg-subtle'}`}>
            <UserRound size={15} aria-hidden /> Revisiones humanas pendientes
          </button>
          {filtrando && (
            <button type="button" onClick={() => { setDepto(''); setAgente(''); setSoloHumanas(false) }} className="text-[14px] font-medium text-brand underline-offset-4 hover:underline">
              Quitar filtros
            </button>
          )}
        </div>
        <div className="max-h-[520px] overflow-auto">
          <table className="w-full min-w-[980px] border-collapse text-left">
            <thead className="sticky top-0 z-[1] bg-subtle text-[12.5px] font-semibold uppercase tracking-[0.04em] text-muted">
              <tr>
                <th className="py-2 pl-4 pr-3 font-semibold">Socio</th>
                <th className="px-3 py-2 font-semibold">Tipo de solicitud</th>
                <th className="px-3 py-2 font-semibold">Agente actual</th>
                <th className="px-3 py-2 font-semibold">Acción actual</th>
                <th className="px-3 py-2 text-right font-semibold">Tiempo</th>
                <th className="px-3 py-2 font-semibold">Estado</th>
                <th className="py-2 pl-3 pr-4 font-semibold">Intervención pendiente</th>
              </tr>
            </thead>
            <tbody>
              {visibles.map((c) => (
                <Fila key={c.id} c={c} rev={c.rev} tiempo={reloj(transcurrido(s, c))} sel={c.id === abierto} onAbrir={abrir} />
              ))}
            </tbody>
          </table>
          {!visibles.length && (
            <p className="flex flex-col items-center gap-2 px-4 py-10 text-center text-[15px] text-muted">
              <Inbox size={22} aria-hidden />
              {!iniciada ? 'Elija cuántas solicitudes simular y pulse «Iniciar simulación».' : filtrando ? 'Ninguna solicitud cumple estos filtros en este momento.' : 'Aún no llega ninguna solicitud.'}
            </p>
          )}
        </div>
        <p className="border-t border-line bg-subtle px-4 py-2 text-[13px] leading-snug text-muted">
          Simulación con socios y datos ficticios. Los tiempos corresponden al reloj de la simulación y dependen de la velocidad elegida: no miden la capacidad real de un sistema en producción.
        </p>
      </Card>

      {caso && <PanelCaso caso={caso} sim={s} onCerrar={() => setAbierto(null)} onAtender={atender} />}
    </div>
  )
}

function PanelCaso({ caso: c, sim, onCerrar, onAtender }) {
  const e = ESTADO[c.estado]
  const actual = c.estado === 'procesando' || c.estado === 'cola' ? c.pasos[c.paso] : null
  return (
    <div className="fixed inset-0 z-[70]" data-panel-caso={c.id}>
      <div className="absolute inset-0 bg-ink/25" onClick={onCerrar} aria-hidden />
      <aside role="dialog" aria-modal="true" aria-label={`Caso ${c.id}`} className="animate-rise absolute inset-y-0 right-0 flex w-full max-w-[520px] flex-col border-l border-line bg-white shadow-[-24px_0_60px_-30px_rgba(10,47,78,0.45)]">
        <header className="flex items-start justify-between gap-3 border-b border-line px-5 py-4">
          <div className="min-w-0">
            <p className="num text-[13px] text-muted">
              {c.id} · {TIPOS[c.tipo].label} · {c.depto}
            </p>
            <h2 className="mt-0.5 text-[20px] font-semibold leading-tight text-ink">{c.socio.nombre}</h2>
            <p className="num mt-0.5 text-[14px] text-muted">
              Socio {c.socio.numero} · CI {c.socio.cedula} · {c.socio.ciudad} · desde {c.socio.desde}
            </p>
          </div>
          <button type="button" onClick={onCerrar} aria-label="Cerrar el caso" className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-muted hover:bg-subtle hover:text-ink">
            <X size={18} aria-hidden />
          </button>
        </header>

        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-5 py-4">
          <section>
            <p className="text-[15.5px] leading-snug text-zinc-700">{c.resumen}. Llegó por {c.canal}.</p>
            <div className="mt-3 rounded-xl border border-line bg-subtle px-4 py-3" data-actividad>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[13px] font-semibold uppercase tracking-[0.05em] text-muted">Actividad actual</p>
                <span className={`rounded-md border px-2 py-0.5 text-[13px] font-medium ${e.cls}`}>{e.label}</span>
              </div>
              <p className="mt-1.5 text-[16px] font-semibold text-ink">{c.estado === 'intervencion' ? c.pendiente : c.accion}</p>
              <p className="mt-0.5 text-[14px] text-muted">
                {c.estado === 'completada' ? 'Sin agente: el caso está cerrado' : nombreAgente(c.agente)}
                {actual && ` · paso ${c.paso + 1} de ${c.pasos.length}`} · <span className="num">{reloj(transcurrido(sim, c))}</span> desde que llegó
              </p>
              {c.estado === 'intervencion' && (
                <>
                  <p className="mt-2 text-[14.5px] leading-snug text-zinc-700">{c.humano.detalle}</p>
                  <button type="button" onClick={() => onAtender(c.id)} data-accion="atender" className="mt-3 inline-flex h-10 items-center gap-2 rounded-lg bg-brand px-4 text-[15px] font-semibold text-white transition-colors hover:bg-brand-dark">
                    <Check size={16} aria-hidden /> Marcar como atendido por una persona
                  </button>
                  <p className="mt-1.5 text-[13px] text-muted">En la demo, usted hace de esa persona. El caso sigue desde donde se detuvo.</p>
                </>
              )}
            </div>
          </section>

          <section data-evidencia>
            <h3 className="text-[16px] font-semibold text-ink">Evidencia reunida</h3>
            {c.evidencias.length ? (
              <ol className="mt-2 space-y-2.5">
                {c.evidencias.map((ev, i) => (
                  <li key={i} className="rounded-lg border border-line px-3.5 py-2.5">
                    <p className="text-[14.5px] font-medium text-ink">{ev.titulo}</p>
                    <p className="text-[12.5px] text-muted">{nombreAgente(ev.agente)}</p>
                    <ul className="mt-1.5 space-y-0.5 text-[14.5px] leading-snug text-zinc-700">
                      {ev.lineas.map((l) => (
                        <li key={l}>{l}</li>
                      ))}
                    </ul>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="mt-1 text-[14.5px] text-muted">Todavía no hay evidencia: ningún agente ha terminado un paso.</p>
            )}
          </section>

          <section data-historial>
            <h3 className="text-[16px] font-semibold text-ink">Historial de eventos</h3>
            <ol className="mt-2 divide-y divide-line rounded-lg border border-line">
              {c.historial.map((h, i) => (
                <li key={i} className="grid grid-cols-[48px_minmax(0,1fr)] gap-2 px-3 py-2">
                  <span className="num text-[13px] leading-[21px] text-muted">{reloj(h.t)}</span>
                  <span className="min-w-0">
                    <span className={`block text-[12px] font-semibold uppercase tracking-[0.05em] ${h.quien === 'persona' ? 'text-amber-700' : 'text-muted'}`}>{nombreAgente(h.quien)}</span>
                    <span className="block text-[14.5px] leading-snug text-ink">{h.texto}</span>
                  </span>
                </li>
              ))}
            </ol>
          </section>
        </div>
        <p className="border-t border-line bg-subtle px-5 py-2.5 text-[13px] text-muted">Caso ficticio de la simulación. No corresponde a ningún socio real.</p>
      </aside>
    </div>
  )
}
