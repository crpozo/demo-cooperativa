import { useEffect, useRef, useState } from 'react'
import { Check, ChevronRight, FileSignature, Loader2, ShieldCheck, UserCheck } from 'lucide-react'

const toneColor = { neutral: 'text-agent-text', emerald: 'text-agent-ok', amber: 'text-agent-run', crimson: 'text-[#E58BA0]' }

export default function AgentPanel({ context, timeline, running }) {
  const scroller = useRef(null)
  const steps = timeline.filter((e) => e.kind === 'run').flatMap((r) => r.steps)
  const verified = steps.filter((s) => s.status === 'done').length
  const audits = timeline.filter((e) => e.kind === 'audit').length
  const lastRun = [...timeline].reverse().find((e) => e.kind === 'run')
  const agentName = running && lastRun ? lastRun.agent : lastRun?.agent ?? context.agent

  useEffect(() => {
    const el = scroller.current
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' })
  }, [timeline])

  const state = running
    ? { label: 'Ejecutando', cls: 'text-agent-run', dot: 'bg-agent-run animate-pulse-dot' }
    : timeline.length
      ? { label: 'Esperando decisión humana', cls: 'text-agent-ok', dot: 'bg-agent-ok' }
      : { label: 'En espera', cls: 'text-agent-muted', dot: 'bg-agent-muted' }

  return (
    <aside
      className="flex h-[70vh] flex-col border-t border-agent-line bg-agent-bg text-agent-text lg:sticky lg:top-16 lg:h-[calc(100vh-4rem)] lg:border-l lg:border-t-0"
      aria-label="Agente en ejecución"
    >
      <div className="border-b border-agent-line px-5 pb-4 pt-5">
        <div className="flex items-center justify-between gap-3">
          <p className="font-mono text-[11px] uppercase tracking-wider text-agent-muted">Agente en ejecución</p>
          <span className={`flex items-center gap-1.5 font-mono text-[11px] ${state.cls}`}>
            <span className={`h-1.5 w-1.5 rounded-full ${state.dot}`} />
            {state.label}
          </span>
        </div>
        <h2 className="mt-2 font-serif text-[26px] leading-tight text-agent-text">{agentName}</h2>
        <p className="mt-1 text-[12px] leading-relaxed text-agent-muted">{context.role}</p>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {context.tools.map((t) => (
            <span key={t} className="rounded border border-agent-line px-1.5 py-0.5 font-mono text-[10.5px] text-agent-muted">
              {t}
            </span>
          ))}
        </div>
      </div>

      <div ref={scroller} className="agent-scroll flex-1 space-y-4 overflow-y-auto px-5 py-4">
        {timeline.length === 0 ? (
          <div className="font-mono text-[12px] leading-relaxed text-agent-muted">
            <p>
              <span className="text-agent-ok">›</span> sesión iniciada · entorno privado
            </p>
            <p>
              <span className="text-agent-ok">›</span> {context.tools.length} herramientas disponibles
            </p>
            <p>
              <span className="text-agent-ok">›</span> en espera de una acción del funcionario
              <span className="animate-blink ml-0.5 text-agent-text">▍</span>
            </p>
            <p className="mt-5 border-t border-agent-line pt-4 font-sans text-[12px] text-agent-muted">
              Cada paso que ejecute el agente quedará registrado aquí con su herramienta, duración y fuente verificable.
              Ninguna decisión se aplica sin firma humana.
            </p>
          </div>
        ) : (
          timeline.map((entry) =>
            entry.kind === 'run' ? <Run key={entry.id} run={entry} /> : <Audit key={entry.id} entry={entry} />,
          )
        )}
      </div>

      <div className="flex items-center justify-between gap-3 border-t border-agent-line px-5 py-2.5 font-mono text-[10.5px] text-agent-muted">
        <span className="flex items-center gap-1.5">
          <ShieldCheck size={12} aria-hidden /> trazabilidad
        </span>
        <span className="whitespace-nowrap tabular-nums">
          {verified} pasos verificados · {audits} en auditoría
        </span>
      </div>
    </aside>
  )
}

function Run({ run }) {
  const total = run.steps.filter((s) => s.status === 'done').reduce((a, s) => a + s.ms, 0)
  return (
    <article className="animate-rise">
      <div className="flex items-baseline justify-between gap-3 font-mono text-[11px] text-agent-muted">
        <span className="tabular-nums">
          {run.at} · {run.traza}
        </span>
        <span className="tabular-nums">{(total / 1000).toFixed(1)}s</span>
      </div>
      <p className="mt-1 text-[13px] font-semibold text-agent-text">{run.title}</p>

      <ol className="mt-2.5 border-l border-agent-line">
        {run.steps.map((step, i) => (
          <Step key={i} step={step} />
        ))}
      </ol>

      {run.status === 'done' && (
        <div className="animate-rise mt-3 rounded-md border border-[#4A3A1E] bg-[#1B1811] p-3.5">
          <p className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-agent-run">
            <UserCheck size={13} aria-hidden /> Control humano · Human-in-the-Loop
          </p>
          <p className="mt-1.5 text-[12.5px] leading-relaxed text-agent-text">{run.hitl.text}</p>
          <p className="mt-2 flex items-center gap-1.5 font-mono text-[11px] text-agent-muted">
            <FileSignature size={12} aria-hidden /> Firma requerida: {run.hitl.signer}
          </p>
        </div>
      )}
    </article>
  )
}

function Step({ step }) {
  const [open, setOpen] = useState(false)
  const pending = step.status === 'pending'
  const isRunning = step.status === 'running'
  const done = step.status === 'done'
  return (
    <li className={`relative py-1.5 pl-5 transition-opacity duration-300 ${pending ? 'opacity-35' : 'opacity-100'}`}>
      <span className="absolute -left-[7px] top-[9px] grid h-[13px] w-[13px] place-items-center rounded-full bg-agent-bg">
        {isRunning ? (
          <Loader2 size={12} className="animate-spin text-agent-run" aria-hidden />
        ) : done ? (
          <Check size={12} strokeWidth={3} className="text-agent-ok" aria-hidden />
        ) : (
          <span className="h-1.5 w-1.5 rounded-full bg-agent-line" />
        )}
      </span>
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-[12.5px] leading-snug text-agent-text">{step.label}</p>
        <span className="shrink-0 font-mono text-[11px] tabular-nums text-agent-muted">
          {done ? `${(step.ms / 1000).toFixed(1)}s` : isRunning ? '···' : ''}
        </span>
      </div>
      <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono text-[10.5px]">
        <span className="rounded bg-agent-raised px-1.5 py-0.5 text-agent-muted">{step.tool}</span>
        {!pending && (
          <span className={isRunning ? 'text-agent-run' : 'text-agent-ok'}>{isRunning ? 'Ejecutando' : 'Verificado'}</span>
        )}
        {done && step.result && <span className="text-agent-text">→ {step.result}</span>}
      </div>
      {done && step.cite && (
        <div className="mt-1.5">
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            className="flex items-center gap-1 font-mono text-[10.5px] text-agent-muted underline decoration-agent-line underline-offset-4 transition-colors hover:text-agent-text"
          >
            <ChevronRight size={11} className={`transition-transform duration-200 ${open ? 'rotate-90' : ''}`} aria-hidden />
            fuente: {step.cite.source}
          </button>
          {open && (
            <blockquote className="animate-rise mt-1.5 rounded border border-agent-line bg-agent-raised px-2.5 py-2 font-mono text-[11px] leading-relaxed text-agent-text">
              {step.cite.excerpt}
            </blockquote>
          )}
        </div>
      )}
    </li>
  )
}

function Audit({ entry }) {
  return (
    <article className="animate-rise rounded-md border border-agent-line bg-agent-raised px-3.5 py-3">
      <div className="flex items-baseline justify-between gap-3 font-mono text-[10.5px] text-agent-muted">
        <span className="uppercase tracking-wider">Registro de auditoría</span>
        <span className="tabular-nums">
          {entry.at} · {entry.folio}
        </span>
      </div>
      <p className={`mt-1.5 text-[13px] font-semibold ${toneColor[entry.tone] ?? toneColor.neutral}`}>{entry.action}</p>
      {entry.detail && <p className="mt-0.5 text-[12px] leading-relaxed text-agent-muted">{entry.detail}</p>}
      <p className="mt-1.5 font-mono text-[10.5px] text-agent-muted">firmado por: {entry.actor}</p>
    </article>
  )
}
