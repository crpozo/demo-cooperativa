import { Fragment, useEffect, useState } from 'react'
import { Check, ChevronLeft, ChevronRight } from 'lucide-react'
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
const corto = (id) => {
  const n = AGENTES[id].nombre.replace(/^Agente (de )?/, '')
  return n.charAt(0).toUpperCase() + n.slice(1)
}

/**
 * Un paso del flujo: icono(s) del agente con su estado en color, el nombre del paso y el rol.
 * Con `nav` el paso es además un botón para ir a esa escena.
 */
function Paso({ agentes, estado, titulo, rol, n, nav }) {
  const activo = estado === 'trabajando' || estado === 'recibido' || estado === 'aprobacion'
  const actual = nav && n === nav.actual
  const libre = nav && n && n <= nav.alcanzada && !nav.bloqueado
  const cuerpo = (
    <>
      <span className="relative flex">
        {agentes.map((id, i) => {
          const Icono = AGENTES[id].icon
          return (
            <span key={id} className={`grid h-7 w-7 place-items-center rounded-lg border transition-colors duration-300 ${CAJA[estado]} ${i ? '-ml-1.5' : ''}`}>
              <Icono size={15} strokeWidth={1.75} aria-hidden />
            </span>
          )
        })}
        {estado === 'completado' && (
          <span className="absolute -right-1.5 -top-1.5 grid h-3.5 w-3.5 place-items-center rounded-full bg-emerald-600 text-white">
            <Check size={9} strokeWidth={3.5} aria-hidden />
          </span>
        )}
      </span>
      <span className={`mt-1 block max-w-full truncate text-[12.5px] leading-[15px] ${activo || actual ? 'font-semibold text-ink' : estado === 'espera' ? 'text-muted' : 'font-medium text-ink'}`}>{titulo}</span>
      <span className={`block max-w-full truncate text-[11.5px] leading-[14px] ${estado === 'aprobacion' || estado === 'atencion' ? 'font-medium text-amber-700' : activo ? 'font-medium text-brand' : 'text-muted'}`}>{rol}</span>
    </>
  )
  const comun = {
    role: nav ? undefined : 'listitem',
    title: `${titulo} · ${agentes.map((a) => AGENTES[a].nombre).join(' y ')} · ${ESTADOS[estado]}`,
    'data-estado': estado,
    'data-agente': agentes.join(' '),
    'data-etapa': n,
  }
  const cls = `flex min-w-0 ${agentes.length > 1 ? 'flex-[1.6_1_0]' : 'flex-[1_1_0]'} flex-col items-center rounded-lg px-0.5 pb-0.5 pt-1.5 text-center transition-colors duration-200 ${actual ? 'bg-brand-tint' : ''}`
  if (nav && n)
    return (
      <button type="button" onClick={() => nav.ir(n)} disabled={!libre} aria-current={actual ? 'step' : undefined} data-escena={n} {...comun} className={`${cls} ${libre ? 'hover:bg-subtle' : 'cursor-default'}`}>
        {cuerpo}
      </button>
    )
  return (
    <div {...comun} className={cls}>
      {cuerpo}
    </div>
  )
}

/** Conexión entre dos pasos: gris (pendiente), animada (la información está viajando) o verde (entregada). */
const Enlace = ({ estado }) => <span aria-hidden className={`mt-[19px] h-[2px] w-2 shrink-0 rounded-full 2xl:w-6 ${estado === 'activo' ? 'orq-flow' : estado === 'hecho' ? 'bg-emerald-500' : 'bg-line'}`} />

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

function useFlujo(demo) {
  const { states, eventos } = useAgentShell()
  const flujo = FLUJOS[demo]
  const st = states[demo] ?? { phase: 'idle', stage: 0 }
  // «En vivo» si el flujo es una integración real o si esta ejecución usó una (por ejemplo, el micrófono).
  const vivo = Boolean(flujo?.vivo || eventos[demo]?.some((x) => x.vivo))
  return { flujo, st, vivo }
}

/**
 * Flujo de agentes de una demo en una sola franja: quién ya terminó, quién trabaja ahora y quién sigue.
 * Sincronizado con la simulación (o con sus eventos reales). El flujo se declara en `agent/orquesta.js`.
 * `nav` ({ actual, alcanzada, ir, bloqueado }) convierte los pasos en la navegación entre escenas.
 */
export default function Orquesta({ demo, etapas = [], nav }) {
  const { flujo, st } = useFlujo(demo)
  const recien = useRecienRecibido(st.phase, st.stage)
  if (!flujo) return null
  const e = estadoFlujo(flujo, st, recien)
  const flecha = 'grid h-8 w-7 shrink-0 place-items-center self-center rounded-lg text-muted transition-colors hover:bg-subtle hover:text-ink disabled:opacity-30 disabled:hover:bg-transparent'

  return (
    <div className="no-scrollbar flex items-start overflow-x-auto" role={nav ? 'navigation' : 'list'} aria-label={nav ? 'Escenas del caso y agentes del flujo' : 'Agentes del flujo'} data-orq="flujo">
      {nav && (
        <button type="button" onClick={() => nav.ir(nav.actual - 1)} disabled={nav.bloqueado || nav.actual === 1} aria-label="Escena anterior" className={flecha}>
          <ChevronLeft size={17} aria-hidden />
        </button>
      )}
      <Paso agentes={['coordinador']} estado={e.coordinador} titulo="Inicio" rol="Coordinador" />
      {flujo.etapas.map((et, i) => (
        <Fragment key={i}>
          <Enlace estado={e.enlaces[i]} />
          <Paso agentes={et.agentes} estado={e.etapas[i]} titulo={etapas[i] ?? `Paso ${i + 1}`} rol={et.agentes.map(corto).join(' + ')} n={i + 1} nav={nav} />
        </Fragment>
      ))}
      {flujo.persona && (
        <>
          <Enlace estado={e.enlacePersona} />
          <Paso agentes={['persona']} estado={e.persona} titulo="Decisión" rol={flujo.persona} />
        </>
      )}
      {nav && (
        <button type="button" onClick={() => nav.ir(nav.actual + 1)} disabled={nav.bloqueado || nav.actual >= nav.alcanzada} aria-label="Escena siguiente" className={flecha}>
          <ChevronRight size={17} aria-hidden />
        </button>
      )}
    </div>
  )
}

/** Quién actúa ahora en la demo, para la línea de acción: «Agente documental». */
export function agenteActivo(demo, st) {
  const flujo = FLUJOS[demo]
  if (!flujo || !st || !st.stage) return null
  const et = flujo.etapas[Math.min(st.stage, flujo.etapas.length) - 1]
  if (!et) return null
  if (et.cursor || et.agentes.length === 1) return AGENTES[et.cursor ?? et.agentes[0]].nombre
  return `Agentes ${et.agentes.map((a) => corto(a).toLowerCase()).join(' y ')}`
}

/** Panel secundario: lo que el paso recibió, usó, produjo y a quién lo entrega. */
export function Ficha({ demo }) {
  const { flujo, st, vivo } = useFlujo(demo)
  if (!flujo) return null
  const n = flujo.etapas.length
  const foco = st.phase === 'idle' ? -1 : Math.min(Math.max(st.stage, 1), n) - 1
  const etapa = flujo.etapas[foco]
  const terminada = etapa && (st.phase !== 'running' || foco + 1 < st.stage)
  const pideDecision = st.phase === 'awaiting' && flujo.persona
  const dato = 'text-[11.5px] text-muted'
  return (
    <div data-orq="ficha">
      <p className="flex items-center justify-between gap-3 text-[12px] text-muted">
        <span className="font-semibold uppercase tracking-[0.05em]">{etapa ? `Paso ${foco + 1} de ${n} · ${etapa.agentes.map((a) => AGENTES[a].nombre).join(' y ')}` : 'El flujo aún no empieza'}</span>
        <span className="flex items-center gap-1.5" title={vivo ? 'Usa micrófono y voz reales' : 'Los agentes trabajan sobre datos ficticios'}>
          <span className={`h-1.5 w-1.5 rounded-full ${vivo ? 'bg-emerald-500' : 'bg-zinc-300'}`} />
          {vivo ? 'Conexión real de voz' : 'Simulación'}
        </span>
      </p>
      {etapa && (
        <dl className="mt-1.5 grid gap-x-4 gap-y-1.5 text-[13.5px] leading-snug sm:grid-cols-2 xl:grid-cols-4">
          <div>
            <dt className={dato}>Recibió</dt>
            <dd className="text-ink">{etapa.recibe}</dd>
          </div>
          <div>
            <dt className={dato}>Usa</dt>
            <dd className="text-ink">{etapa.usa}</dd>
          </div>
          <div>
            <dt className={dato}>Resultado</dt>
            <dd className={terminada ? (etapa.alerta ? 'font-medium text-amber-800' : 'font-medium text-ink') : 'text-muted'}>{terminada ? etapa.resultado : etapa.interviene ? `${etapa.interviene}…` : 'En curso…'}</dd>
          </div>
          <div>
            <dt className={dato}>Entrega</dt>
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
  const { eventos } = useAgentShell()
  const flujo = FLUJOS[demo]
  if (!flujo) return null
  const lista = eventos[demo] ?? []
  const t0 = lista[0]?.t
  return (
    <section aria-label="Eventos técnicos" data-orq="tecnica">
      <p className="text-[12px] text-muted">
        <span className="font-semibold uppercase tracking-[0.05em]">Historial de ejecución</span> · {flujo.vivo || lista.some((x) => x.vivo) ? 'Eventos reales de la llamada; las consultas usan datos de la demo.' : 'Llamadas a herramientas simuladas: no se consulta ningún sistema real.'}
      </p>
      <div className="mt-1.5 max-h-[190px] overflow-auto rounded-lg border border-line">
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
