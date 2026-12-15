import { ArrowRight, Check, Loader2, Play, RotateCcw, ShieldCheck, Zap } from 'lucide-react'
import { useEffect } from 'react'
import { PageHeader } from './ui.jsx'
import { useAgentShell } from '../agent/AgentContext.jsx'
import Orquesta, { LineaTecnica, fraseEjecutiva } from './Orquesta.jsx'
import { FLUJOS } from '../agent/orquesta.js'

/**
 * Cabecera de cada demo: título + botón, pipeline persistente de 4 cápsulas
 * y la comparativa HOY vs CON LOS AGENTES.
 */
export default function AgentHeader({ agent, title, description, stages, impact, onPlay, extra }) {
  const { phase, stage, status } = agent.state
  const { controles, pausado, tecnico } = useAgentShell()
  const conFlujo = Boolean(FLUJOS[agent.id])
  const frase = fraseEjecutiva(agent.id, agent.state)
  // En la pausa entre pasos se muestra el resultado del paso; si la coreografía no lo dio, el del flujo de agentes.
  const hecho = status === 'Paso completado.' ? (FLUJOS[agent.id]?.etapas[stage - 1]?.resultado ?? status) : status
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
  const line = agent.blocked ? `Permiso desactivado: ${agent.blocked}` : phase === 'idle' ? 'El agente está listo. Pulsa el botón para verlo trabajar.' : status

  return (
    <div className="space-y-3" data-demo={agent.id}>
      <PageHeader
        title={title}
        description={description}
        right={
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
              {running ? <span className={`h-2 w-2 rounded-full bg-current ${pausado ? "" : "animate-pulse-dot"}`} aria-hidden /> : again ? <RotateCcw size={14} aria-hidden /> : <Play size={14} aria-hidden />}
              {running ? (pausado ? 'En pausa' : 'Agente trabajando') : paused ? 'Reiniciar' : again ? 'Repetir' : 'Ver al agente trabajar'}
            </button>
          </div>
        }
      />

      <div className={`grid gap-3 ${impact ? "xl:grid-cols-[minmax(0,1fr)_minmax(0,300px)]" : ""}`}>
        <div className="min-w-0 rounded-xl border border-line bg-white px-3 py-2.5">
          {conFlujo ? (
            <Orquesta demo={agent.id} etapas={stages} />
          ) : (
          <ol className="no-scrollbar flex flex-nowrap items-center gap-1 overflow-x-auto overflow-y-hidden whitespace-nowrap" aria-label="Pasos del agente">
            {stages.map((label, idx) => {
              const e = estado(idx + 1)
              return (
                <li key={label} className="flex shrink-0 items-center gap-1">
                  {idx > 0 && <span className={`h-px w-2.5 2xl:w-5 ${e === 'todo' ? 'bg-zinc-200' : 'bg-emerald-500'}`} aria-hidden />}
                  <span
                    className={`flex h-[26px] items-center gap-1.5 whitespace-nowrap rounded-full border pl-[3px] pr-2 text-[13px] font-medium transition-colors duration-300 ${
                      e === 'done'
                        ? 'border-emerald-600 bg-emerald-600 text-white'
                        : e === 'active'
                          ? 'border-brand bg-brand-tint text-brand'
                          : e === 'wait'
                            ? 'border-amber-300 bg-amber-50 text-amber-800'
                            : 'border-zinc-200 bg-white text-muted'
                    }`}
                  >
                    <span
                      className={`num grid h-[18px] w-[18px] shrink-0 place-items-center rounded-full text-[11.5px] font-semibold ${
                        e === 'done' ? 'bg-white/20' : e === 'active' ? 'bg-brand text-white' : e === 'wait' ? 'bg-amber-500 text-white' : 'bg-zinc-100 text-muted'
                      }`}
                    >
                      {e === 'done' ? <Check size={11} strokeWidth={3} aria-hidden /> : e === 'active' ? <Loader2 size={11} className="animate-spin" aria-hidden /> : idx + 1}
                    </span>
                    {label}
                  </span>
                </li>
              )
            })}
          </ol>
          )}
          {paused ? (
            <div className="animate-rise mt-2.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-lg border border-emerald-200 bg-emerald-50/70 px-3 py-2.5" role="status" aria-live="polite">
              <p className="min-w-0 flex-1 basis-[260px] text-[16px] leading-snug text-ink">
                <span className="mr-1.5 font-semibold text-emerald-700">
                  Paso {stage} de {stages.length} listo.
                </span>
                {hecho}
              </p>
              <button type="button" onClick={agent.next} autoFocus className="inline-flex h-9 shrink-0 items-center gap-2 whitespace-nowrap rounded-lg bg-brand px-3.5 text-[14.5px] font-medium text-white transition-colors hover:bg-brand-dark">
                Siguiente: {stages[stage]}
                <ArrowRight size={14} aria-hidden />
              </button>
            </div>
          ) : (
            <p className="mt-2.5 flex min-w-0 items-start gap-2 px-1 text-[16px] leading-snug text-zinc-700" role="status" aria-live="polite">
              <span
                className={`mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full ${
                  agent.blocked ? 'bg-zinc-300' : running ? 'animate-pulse-dot bg-brand' : phase === 'awaiting' ? 'animate-pulse-dot bg-amber-500' : phase === 'done' ? 'bg-emerald-500' : 'bg-zinc-300'
                }`}
              />
              <span className="min-w-0">
                {running && (
                  <span className="mr-1.5 font-semibold text-brand">
                    Paso {stage} de {stages.length}.
                  </span>
                )}
                {running && frase && <span className="mr-1.5 text-ink">{frase}</span>}
                <span className={running && frase ? 'text-muted' : ''}>{line}</span>
              </span>
            </p>
          )}
        </div>

        {impact && (
        <div className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 rounded-xl border border-line bg-white px-3 py-2.5">
          <div className="min-w-0">
            <p className="text-[11.5px] font-medium uppercase tracking-[0.06em] text-muted">Hoy</p>
            <p className="mt-0.5 text-[14px] leading-snug text-zinc-600">{impact.hoy}</p>
          </div>
          <ArrowRight size={14} className="text-zinc-400" aria-hidden />
          <div className="min-w-0 rounded-lg bg-brand-tint px-2.5 py-1.5">
            <p className="text-[11.5px] font-medium uppercase tracking-[0.06em] text-brand">Con los agentes</p>
            <p className="mt-0.5 text-[14px] font-medium leading-snug text-ink">{impact.agentes}</p>
          </div>
        </div>
        )}
      </div>
      {tecnico && conFlujo && <LineaTecnica demo={agent.id} />}
    </div>
  )
}
