import { Loader2, Play, RotateCcw } from 'lucide-react'
import { PERMISOS, useAgentShell } from '../agent/AgentContext.jsx'

const dots = {
  idle: 'bg-zinc-300',
  running: 'bg-blue-600 animate-pulse-dot',
  awaiting: 'bg-amber-500 animate-pulse-dot',
  done: 'bg-emerald-500',
}

/** Barra de comando flotante: estado del agente en una línea, paso actual y disparador de la demo. */
export default function Dock({ demoId, collapsed }) {
  const { states, perms, play } = useAgentShell()
  const s = states[demoId] ?? { phase: 'idle', step: 0, total: 0 }
  const blocked = s.needs && !perms[s.needs] ? PERMISOS.find((p) => p.id === s.needs).label : null
  const running = s.phase === 'running'
  const replay = s.phase === 'awaiting' || s.phase === 'done'
  const status = blocked ? `Permiso desactivado: ${blocked}` : s.phase === 'idle' ? 'Agente listo para trabajar en esta pantalla' : s.status

  return (
    <div className={`pointer-events-none fixed inset-x-0 bottom-4 z-30 flex justify-center px-3 transition-[padding] duration-200 ${collapsed ? 'lg:pl-[76px]' : 'lg:pl-[242px]'}`}>
      <div className="pointer-events-auto flex w-full max-w-[620px] items-center gap-3 rounded-2xl border border-zinc-200 bg-white/95 py-2 pl-4 pr-2 shadow-[0_10px_40px_-12px_rgba(9,9,11,0.25)] backdrop-blur">
        <span className={`h-2 w-2 shrink-0 rounded-full ${blocked ? 'bg-zinc-300' : dots[s.phase]}`} aria-hidden />
        <p className="min-w-0 flex-1 truncate text-[13px] font-medium text-ink" role="status" aria-live="polite">
          {status}
        </p>
        {s.phase !== 'idle' && !blocked && (
          <span className="num hidden shrink-0 text-[11.5px] text-muted sm:block">
            Paso {s.step} de {s.total}
          </span>
        )}
        <button
          type="button"
          onClick={() => play(demoId)}
          disabled={running || !!blocked}
          className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-xl bg-ink px-3 text-[12.5px] font-medium text-white transition-colors hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {running ? <Loader2 size={13} className="animate-spin" aria-hidden /> : replay ? <RotateCcw size={13} aria-hidden /> : <Play size={13} aria-hidden />}
          {running ? 'Trabajando' : replay ? 'Repetir' : <><span className="sm:hidden">Ver al agente</span><span className="hidden sm:inline">Ver al agente trabajar</span></>}
        </button>
      </div>
    </div>
  )
}
