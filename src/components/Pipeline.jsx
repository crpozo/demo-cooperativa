import { ArrowRight, Check, ChevronDown, FastForward, Loader2, Play, RotateCcw, ShieldCheck, Zap } from 'lucide-react'
import { useEffect } from 'react'
import { useAgentShell } from '../agent/AgentContext.jsx'
import Orquesta, { Ficha, LineaTecnica, agenteActivo } from './Orquesta.jsx'
import { FLUJOS } from '../agent/orquesta.js'

/**
 * Cabecera compacta de cada demo:
 *  1. título y botón de inicio en una línea;
 *  2. una franja con los agentes y los pasos (queda fija al desplazar la página);
 *  3. una sola línea con la acción en curso;
 *  4. un panel «Detalle» plegado con lo que recibió, usó y entregó cada paso y el historial técnico.
 * `nav` convierte los pasos en la navegación entre escenas (caso de crédito).
 */
export default function AgentHeader({ agent, title, description, stages, impact, onPlay, extra, nav }) {
  const { phase, stage, status, repetitivo, clave } = agent.state
  const { controles, pausado, tecnico, toggleTecnico, saltar } = useAgentShell()
  const flujo = FLUJOS[agent.id]
  // Expone «reproducir» y «siguiente paso» de esta demo a la barra de presentación.
  useEffect(() => {
    controles.current[agent.id] = { play: onPlay, next: agent.next, etapas: stages }
  })
  const running = phase === 'running'
  const paused = phase === 'paused'
  const again = phase === 'awaiting' || phase === 'done' || paused
  const estado = (i) => {
    if (phase === 'done') return 'done'
    if (phase === 'idle') return 'todo'
    if (i < stage || (paused && i === stage)) return 'done'
    if (i === stage) return phase === 'awaiting' ? 'wait' : 'active'
    return 'todo'
  }
  // En la pausa entre pasos se muestra el resultado del paso; si la coreografía no lo dio, el del flujo de agentes.
  const hecho = status === 'Paso completado.' ? (flujo?.etapas[stage - 1]?.resultado ?? status) : status
  const quien = phase === 'awaiting' && flujo?.persona ? `Decisión de: ${flujo.persona}` : running || paused ? agenteActivo(agent.id, agent.state) : null
  const texto = agent.blocked ? `Permiso desactivado: ${agent.blocked}` : phase === 'idle' ? 'Listo. Pulse «Ver al agente trabajar».' : paused ? hecho : status
  // Si la frase ya empieza nombrando al agente («El agente de atención lee…»), no se repite el nombre.
  const sinNombre = (t) => {
    if (!quien || typeof t !== 'string') return t
    const pre = `el ${quien.toLowerCase()} `
    if (!t.toLowerCase().startsWith(pre)) return t
    const resto = t.slice(pre.length).replace(/^está /, '')
    return resto.charAt(0).toUpperCase() + resto.slice(1)
  }
  const punto = agent.blocked ? 'bg-zinc-300' : running ? `bg-brand ${pausado ? '' : 'animate-pulse-dot'}` : phase === 'awaiting' ? 'animate-pulse-dot bg-amber-500' : phase === 'done' || paused ? 'bg-emerald-500' : 'bg-zinc-300'

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-2 lg:flex-nowrap">
        <div className="flex min-w-0 flex-1 basis-[320px] items-baseline gap-x-3">
          <h1 className="shrink-0 text-[26px] font-semibold leading-tight tracking-tight text-ink">{title}</h1>
          {description && <p className="hidden min-w-0 truncate text-[15.5px] text-muted xl:block">{description}</p>}
        </div>
        <div className="flex max-w-full flex-wrap items-center gap-2 lg:shrink-0">
          {extra}
          <span
            className={`inline-flex h-7 items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 text-[13px] font-medium transition-colors duration-200 ${
              agent.perms.auto ? 'border-amber-300 bg-amber-50 text-amber-800' : 'border-emerald-200 bg-emerald-50 text-emerald-700'
            }`}
            title="Se cambia en Ajustes"
          >
            {agent.perms.auto ? <Zap size={12} aria-hidden /> : <ShieldCheck size={12} aria-hidden />}
            {agent.perms.auto ? 'Sin revisión humana' : 'Con aprobación humana'}
          </span>
          <button
            type="button"
            onClick={onPlay}
            disabled={running || !!agent.blocked}
            className={`inline-flex h-9 items-center gap-2 whitespace-nowrap rounded-lg px-3.5 text-[14.5px] font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${paused ? 'border border-zinc-200 bg-white text-ink hover:bg-zinc-50' : 'bg-brand text-white hover:bg-brand-dark'}`}
          >
            {running ? <span className={`h-2 w-2 rounded-full bg-current ${pausado ? '' : 'animate-pulse-dot'}`} aria-hidden /> : again ? <RotateCcw size={14} aria-hidden /> : <Play size={14} aria-hidden />}
            {running ? (pausado ? 'En pausa' : 'Agente trabajando') : paused ? 'Reiniciar' : again ? 'Repetir' : 'Ver al agente trabajar'}
          </button>
        </div>
      </div>

      <div className="sticky top-[var(--barra,0px)] z-20 rounded-xl border border-line bg-white shadow-[0_6px_14px_-12px_rgba(23,43,58,0.45)]" data-demo={agent.id}>
        <div className="px-2 pt-1" data-cabecera="flujo">
          {flujo ? (
            <Orquesta demo={agent.id} etapas={stages} nav={nav} />
          ) : (
            <ol className="no-scrollbar flex h-[44px] flex-nowrap items-center gap-1 overflow-x-auto overflow-y-hidden whitespace-nowrap px-1" aria-label="Pasos del agente">
              {stages.map((label, idx) => {
                const e = estado(idx + 1)
                return (
                  <li key={label} className="flex shrink-0 items-center gap-1">
                    {idx > 0 && <span className={`h-px w-2.5 2xl:w-5 ${e === 'todo' ? 'bg-zinc-200' : 'bg-emerald-500'}`} aria-hidden />}
                    <span
                      className={`flex h-[26px] items-center gap-1.5 whitespace-nowrap rounded-full border pl-[3px] pr-2 text-[13px] font-medium transition-colors duration-300 ${
                        e === 'done' ? 'border-emerald-600 bg-emerald-600 text-white' : e === 'active' ? 'border-brand bg-brand-tint text-brand' : e === 'wait' ? 'border-amber-300 bg-amber-50 text-amber-800' : 'border-zinc-200 bg-white text-muted'
                      }`}
                    >
                      <span className={`num grid h-[18px] w-[18px] shrink-0 place-items-center rounded-full text-[11.5px] font-semibold ${e === 'done' ? 'bg-white/20' : e === 'active' ? 'bg-brand text-white' : e === 'wait' ? 'bg-amber-500 text-white' : 'bg-zinc-100 text-muted'}`}>
                        {e === 'done' ? <Check size={11} strokeWidth={3} aria-hidden /> : e === 'active' ? <Loader2 size={11} className="animate-spin" aria-hidden /> : idx + 1}
                      </span>
                      {label}
                    </span>
                  </li>
                )
              })}
            </ol>
          )}
        </div>

        {/* Una sola línea con la acción en curso. Es el único lugar donde se narra, además de la etiqueta del cursor. */}
        <div className={`flex h-10 items-center gap-2.5 border-t px-3 ${paused ? 'border-emerald-200 bg-emerald-50/70' : phase === 'awaiting' ? 'border-amber-200 bg-amber-50/60' : 'border-line'} ${tecnico ? '' : 'rounded-b-xl'}`} data-cabecera="accion">
          <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${punto}`} aria-hidden />
          <p className="min-w-0 flex-1 truncate text-[15.5px] leading-none text-zinc-700" role="status" aria-live="polite" title={typeof texto === 'string' ? texto : undefined} data-accion>
            {paused && (
              <span className="mr-1.5 font-semibold text-emerald-700">
                Paso {stage} de {stages.length} listo.
              </span>
            )}
            {quien && !paused && <span className={`font-semibold ${phase === 'awaiting' ? 'text-amber-800' : 'text-ink'}`}>{quien} — </span>}
            {paused ? texto : sinNombre(texto)}
            {pausado && running ? ' (en pausa)' : ''}
          </p>
          {running && clave && (
            <span className="animate-rise inline-flex h-7 shrink-0 items-center rounded-lg bg-[#fff1c9] px-2.5 text-[13px] font-semibold text-[#6b4d00]" data-momento-clave>
              Momento clave
            </span>
          )}
          {running && repetitivo && (
            <button type="button" onClick={() => saltar(agent.id)} className="inline-flex h-7 shrink-0 items-center gap-1.5 rounded-lg border border-line bg-white px-2.5 text-[13.5px] font-medium text-ink transition-colors hover:bg-subtle" title="Completa de una vez los datos repetitivos (S)">
              <FastForward size={14} aria-hidden /> Saltar repetición
            </button>
          )}
          {paused && (
            <button type="button" onClick={agent.next} autoFocus className="inline-flex h-7 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-brand px-3 text-[13.5px] font-medium text-white transition-colors hover:bg-brand-dark" data-accion-siguiente>
              Siguiente{stages[stage] ? <span className="hidden md:inline">: {stages[stage]}</span> : null}
              <ArrowRight size={14} aria-hidden />
            </button>
          )}
          {(flujo || impact) && (
            <button type="button" onClick={toggleTecnico} aria-expanded={tecnico} className="inline-flex h-7 shrink-0 items-center gap-1 rounded-lg px-2 text-[13.5px] font-medium text-muted transition-colors hover:bg-subtle hover:text-ink" data-accion-detalle>
              Detalle <ChevronDown size={14} className={`transition-transform duration-200 ${tecnico ? 'rotate-180' : ''}`} aria-hidden />
            </button>
          )}
        </div>

        {tecnico && (flujo || impact) && (
          <div className="max-h-[46dvh] space-y-3 overflow-y-auto rounded-b-xl border-t border-line bg-subtle/60 px-3 py-2.5" data-cabecera="detalle">
            {flujo && <Ficha demo={agent.id} />}
            {impact && (
              <p className="text-[13.5px] leading-snug text-zinc-700">
                <span className="text-[12px] font-semibold uppercase tracking-[0.05em] text-muted">Hoy</span> {impact.hoy} <ArrowRight size={13} className="mx-1 inline text-zinc-400" aria-hidden />
                <span className="text-[12px] font-semibold uppercase tracking-[0.05em] text-brand">Con los agentes</span> <span className="font-medium text-ink">{impact.agentes}</span>
              </p>
            )}
            {flujo && <LineaTecnica demo={agent.id} />}
          </div>
        )}
      </div>
    </>
  )
}
