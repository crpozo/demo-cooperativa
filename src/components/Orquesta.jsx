import { Fragment, useEffect, useState } from 'react'
import { useAgentShell } from '../agent/AgentContext.jsx'
import { AGENTES, ESTADOS, FLUJOS, entregaA, estadoFlujo } from '../agent/orquesta.js'

const CAJA = {
  espera: 'border-line bg-white text-zinc-400',
  trabajando: 'orq-work border-brand bg-brand text-white',
  recibido: 'border-brand bg-brand-tint text-brand',
  completado: 'border-emerald-600 bg-emerald-50 text-emerald-700',
  atencion: 'border-amber-500 bg-amber-50 text-amber-700',
  aprobacion: 'border-amber-500 bg-amber-500 text-white',
}
const TEXTO = {
  espera: 'text-zinc-400',
  trabajando: 'font-semibold text-brand',
  recibido: 'font-medium text-brand',
  completado: 'text-emerald-700',
  atencion: 'font-medium text-amber-700',
  aprobacion: 'font-semibold text-amber-700',
}

function Nodo({ id, nombre, estado, etapa }) {
  const A = AGENTES[id]
  return (
    <div className="flex w-[78px] shrink-0 flex-col items-center text-center" data-estado={estado} data-agente={id} data-etapa={etapa}>
      <span className={`grid h-8 w-8 place-items-center rounded-lg border transition-colors duration-300 ${CAJA[estado]}`}>
        <A.icon size={16} strokeWidth={1.75} aria-hidden />
      </span>
      <span className={`mt-1 text-[12px] leading-[1.2] ${estado === 'espera' ? 'text-muted' : 'font-medium text-ink'}`}>{nombre ?? A.nombre}</span>
      <span className={`mt-0.5 text-[11px] leading-[1.2] transition-colors duration-300 ${TEXTO[estado]}`}>{ESTADOS[estado]}</span>
    </div>
  )
}

/** Conexión entre dos columnas: gris (pendiente), animada (la información está viajando) o verde (entregada). */
const Enlace = ({ estado }) => (
  <span aria-hidden className={`mt-[31px] h-[2px] min-w-[6px] flex-1 rounded-full ${estado === 'activo' ? 'orq-flow' : estado === 'hecho' ? 'bg-emerald-500' : 'bg-line'}`} />
)

const Columna = ({ titulo, children, paralelo }) => (
  <div className="flex shrink-0 flex-col items-center">
    <span className="mb-1 h-[14px] max-w-[168px] truncate text-[11px] leading-[14px] text-muted" title={titulo}>
      {titulo}
    </span>
    <div className={`flex ${paralelo ? 'rounded-lg outline-dashed outline-1 outline-offset-[3px] outline-zinc-300' : ''}`} title={paralelo ? 'Trabajan al mismo tiempo' : undefined}>
      {children}
    </div>
  </div>
)

/** `true` durante un instante cada vez que empieza una etapa: el agente acaba de recibir la información. */
function useRecienRecibido(phase, stage) {
  const [v, setV] = useState(false)
  useEffect(() => {
    if (phase !== 'running' || !stage) return setV(false)
    setV(true)
    const t = setTimeout(() => setV(false), 1500)
    return () => clearTimeout(t)
  }, [phase === 'running', stage]) // eslint-disable-line react-hooks/exhaustive-deps
  return v
}

/**
 * Flujo de agentes de una demo, sincronizado con su simulación (o con sus eventos reales).
 * Reutilizable: `demo` es el id del agente; el flujo se declara en `agent/orquesta.js`.
 */
export default function Orquesta({ demo, etapas = [], className = '' }) {
  const { states, eventos } = useAgentShell()
  const flujo = FLUJOS[demo]
  // «En vivo» si el flujo es una integración real o si esta ejecución usó una (por ejemplo, el micrófono).
  const vivo = Boolean(flujo?.vivo || eventos[demo]?.some((x) => x.vivo))
  const st = states[demo] ?? { phase: 'idle', stage: 0 }
  const recien = useRecienRecibido(st.phase, st.stage)
  if (!flujo) return null
  const e = estadoFlujo(flujo, st, recien)
  const foco = st.phase === 'idle' ? -1 : Math.min(Math.max(st.stage, 1), e.n) - 1
  const etapa = flujo.etapas[foco]
  const terminada = etapa && (st.phase !== 'running' || foco + 1 < st.stage)
  const pideDecision = st.phase === 'awaiting' && flujo.persona

  return (
    <div className={className}>
      <div className="mb-1.5 flex items-center justify-between gap-3">
        <p className="text-[12px] font-semibold uppercase tracking-[0.05em] text-muted">Agentes que colaboran</p>
        <p className="flex items-center gap-1.5 text-[12px] text-muted" title={vivo ? 'Usa micrófono y voz reales' : 'Los agentes trabajan sobre datos ficticios'}>
          <span className={`h-1.5 w-1.5 rounded-full ${vivo ? 'bg-emerald-500' : 'bg-zinc-300'}`} />
          {vivo ? 'Conexión real de voz' : 'Simulación'}
        </p>
      </div>
      <div className="no-scrollbar flex items-start overflow-x-auto pb-1 pt-0.5" role="list" aria-label="Agentes del flujo">
        <Columna titulo={flujo.pide}>
          <Nodo id="coordinador" estado={e.coordinador} />
        </Columna>
        {flujo.etapas.map((et, i) => (
          <Fragment key={i}>
            <Enlace estado={e.enlaces[i]} />
            <Columna titulo={etapas[i] ?? ''} paralelo={et.agentes.length > 1}>
              {et.agentes.map((a) => (
                <Nodo key={a} id={a} estado={e.etapas[i]} etapa={i + 1} />
              ))}
            </Columna>
          </Fragment>
        ))}
        {flujo.persona && (
          <>
            <Enlace estado={e.enlacePersona} />
            <Columna titulo="Decisión humana">
              <Nodo id="persona" nombre={flujo.persona} estado={e.persona} />
            </Columna>
          </>
        )}
      </div>

      {etapa && (
        <dl key={`${foco}-${terminada}`} className="animate-rise mt-2 grid gap-x-4 gap-y-1.5 border-t border-line pt-2 text-[13px] leading-snug sm:grid-cols-2 xl:grid-cols-4" data-orq="ficha">
          <div>
            <dt className="text-[11.5px] text-muted">Recibió</dt>
            <dd className="text-ink">{etapa.recibe}</dd>
          </div>
          <div>
            <dt className="text-[11.5px] text-muted">Usa</dt>
            <dd className="text-ink">{etapa.usa}</dd>
          </div>
          <div>
            <dt className="text-[11.5px] text-muted">Resultado</dt>
            <dd className={terminada ? (etapa.alerta ? 'font-medium text-amber-800' : 'font-medium text-ink') : 'text-muted'}>{terminada ? etapa.resultado : etapa.interviene ? `${etapa.interviene}…` : 'En curso…'}</dd>
          </div>
          <div>
            <dt className="text-[11.5px] text-muted">Entrega</dt>
            <dd className={pideDecision ? 'font-medium text-amber-800' : 'text-ink'}>{pideDecision ? `Requiere la decisión de: ${flujo.persona}` : entregaA(flujo, foco)}</dd>
          </div>
        </dl>
      )}
    </div>
  )
}

/** Frase en lenguaje llano de lo que ocurre ahora en la demo (vista ejecutiva). */
export function fraseEjecutiva(demo, st) {
  const flujo = FLUJOS[demo]
  if (!flujo || !st || st.phase !== 'running') return null
  return flujo.etapas[st.stage - 1]?.hace ?? null
}

const hora = (t) => {
  const d = new Date(t)
  const p = (n, l = 2) => String(n).padStart(l, '0')
  return `${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}.${p(d.getMilliseconds(), 3)}`
}

/** Convierte un evento de la simulación en una fila de la línea de tiempo técnica. */
function fila(flujo, demo, ev) {
  const et = flujo.etapas[(ev.n || 1) - 1] ?? flujo.etapas[0]
  const quien = AGENTES[et.cursor ?? et.agentes[0]].nombre
  const todos = et.agentes.map((a) => AGENTES[a].nombre).join(' + ')
  switch (ev.tipo) {
    case 'inicio':
      return { quien: AGENTES.coordinador.nombre, llamada: `coordinador.iniciar_flujo("${demo}")`, fuente: flujo.pide, res: `Flujo asignado a ${flujo.etapas.length} etapas` }
    case 'etapa':
      return { quien: todos, llamada: `${et.herramienta}()`, fuente: et.fuente, res: ev.texto }
    case 'nota':
      return { quien, llamada: 'observación', fuente: et.fuente, res: ev.texto }
    case 'cursor':
      return { quien, llamada: `pantalla.ir_a("${ev.target}")`, fuente: et.usa, res: ev.label ?? 'Elemento enfocado' }
    case 'resultado':
      return { quien: todos, llamada: `${et.herramienta} → resultado`, fuente: et.fuente, res: `${ev.texto ?? et.resultado} · ${entregaA(flujo, (ev.n || 1) - 1)}` }
    case 'pausa':
      return { quien: 'Presentador', llamada: 'pausa entre pasos', fuente: '—', res: 'Espera a «Siguiente»' }
    case 'aprobacion':
      return { quien: AGENTES.coordinador.nombre, llamada: `aprobacion.solicitar("${flujo.persona ?? 'persona'}")`, fuente: '—', res: 'Esperando la decisión de una persona' }
    case 'herramienta':
      return { quien, llamada: `${ev.nombre}(${ev.args ?? ''})`, fuente: et.fuente, res: ev.texto }
    case 'fin':
      return { quien: ev.humano ? (flujo.persona ?? 'Persona') : AGENTES.coordinador.nombre, llamada: ev.humano ? 'decisión registrada' : 'flujo.cerrar()', fuente: '—', res: ev.texto }
    default:
      return null
  }
}

/** Vista técnica: línea de tiempo de eventos con llamadas (simuladas o reales), fuentes, horas y resultados. */
export function LineaTecnica({ demo }) {
  const { eventos, toggleTecnico } = useAgentShell()
  const flujo = FLUJOS[demo]
  if (!flujo) return null
  const lista = eventos[demo] ?? []
  const t0 = lista[0]?.t
  return (
    <section className="rounded-xl border border-line bg-white" aria-label="Detalle técnico" data-orq="tecnica">
      <header className="flex items-center justify-between gap-3 border-b border-line px-4 py-2.5">
        <div>
          <h2 className="text-[14.5px] font-semibold text-ink">Detalle técnico</h2>
          <p className="text-[12.5px] text-muted">{flujo.vivo || lista.some((x) => x.vivo) ? 'Eventos reales de la llamada; las consultas usan datos de la demo.' : 'Llamadas a herramientas simuladas: no se consulta ningún sistema real.'}</p>
        </div>
        <button type="button" onClick={toggleTecnico} className="h-8 shrink-0 rounded-lg border border-line px-2.5 text-[13px] font-medium text-ink hover:bg-subtle">
          Ocultar
        </button>
      </header>
      <div className="max-h-[230px] overflow-auto">
        <table className="num w-full min-w-[760px] text-left text-[12.5px]">
          <thead className="sticky top-0 bg-subtle text-[11.5px] text-muted">
            <tr>
              <th className="px-4 py-1.5 font-medium">Hora</th>
              <th className="px-2 py-1.5 font-medium">Agente</th>
              <th className="px-2 py-1.5 font-medium">Llamada</th>
              <th className="px-2 py-1.5 font-medium">Fuente de datos</th>
              <th className="px-2 py-1.5 font-medium">Resultado</th>
              <th className="px-4 py-1.5 font-medium">Origen</th>
            </tr>
          </thead>
          <tbody>
            {lista.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-4 text-muted">
                  Aún no hay eventos. Inicie la demostración para verlos aquí.
                </td>
              </tr>
            )}
            {lista
              .map((ev, i) => ({ ev, f: fila(flujo, demo, ev), i }))
              .filter((x) => x.f)
              .reverse()
              .map(({ ev, f, i }) => (
                <tr key={i} className="border-t border-line align-top">
                  <td className="whitespace-nowrap px-4 py-1.5 text-muted">
                    {hora(ev.t)} <span className="text-zinc-400">+{((ev.t - t0) / 1000).toFixed(1)} s</span>
                  </td>
                  <td className="px-2 py-1.5 text-ink">{f.quien}</td>
                  <td className="px-2 py-1.5 text-brand">{f.llamada}</td>
                  <td className="px-2 py-1.5 text-zinc-600">{f.fuente}</td>
                  <td className="px-2 py-1.5 text-ink">{f.res}</td>
                  <td className={`whitespace-nowrap px-4 py-1.5 ${ev.vivo ? 'font-medium text-emerald-700' : 'text-muted'}`}>{ev.vivo ? 'En vivo' : 'Simulado'}</td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}
