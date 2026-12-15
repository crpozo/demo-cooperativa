import { Lock } from 'lucide-react'

/**
 * Marco de ventana "Sistema de la Cooperativa": el agente opera aquí
 * el software de la cooperativa. `tabs`: [{ id, label, count?, agentId? }].
 */
export default function CoreWindow({ url, tabs = [], active, onTab, className = '', children }) {
  return (
    <section data-zona="Sistema de la Cooperativa" className={`flex min-w-0 flex-col overflow-hidden rounded-xl border border-line bg-white  ${className}`}>
      <div className="flex items-center gap-3 border-b border-zinc-200 bg-zinc-100/80 px-3 py-2">
        <span className="flex gap-1.5" aria-hidden>
          <i className="h-2.5 w-2.5 rounded-full bg-zinc-300" />
          <i className="h-2.5 w-2.5 rounded-full bg-zinc-300" />
          <i className="h-2.5 w-2.5 rounded-full bg-zinc-300" />
        </span>
        <span className="truncate text-[13px] font-medium text-zinc-600">Sistema de la Cooperativa · simulado</span>
        <span className="ml-auto flex items-center gap-1.5 whitespace-nowrap text-[11.5px] font-medium text-emerald-700">
          <span className="h-1.5 w-1.5 animate-pulse-dot rounded-full bg-emerald-500" /> Agente trabajando aquí
        </span>
      </div>
      <div className="no-scrollbar flex items-end gap-0.5 overflow-x-auto overflow-y-hidden border-b border-zinc-200 bg-zinc-50 px-2 pt-1.5">
        {tabs.map((t) => {
          const on = t.id === active
          const Tag = onTab ? 'button' : 'span'
          return (
            <Tag
              key={t.id}
              type={onTab ? 'button' : undefined}
              onClick={onTab ? () => onTab(t.id) : undefined}
              data-agent={t.agentId}
              className={`flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-t-md border border-b-0 px-3 py-1.5 text-[13.5px] transition-colors ${
                on ? 'border-zinc-200 bg-white font-medium text-ink' : 'border-transparent text-muted' + (onTab ? ' hover:text-ink' : '')
              }`}
            >
              {t.label}
              {t.count != null && <span className="num text-[12px] text-muted">{t.count}</span>}
            </Tag>
          )
        })}
      </div>
      <div className="flex items-center gap-2 border-b border-zinc-200 px-3 py-1.5">
        <span className="flex min-w-0 flex-1 items-center gap-1.5 rounded-md bg-zinc-100 px-2 py-1 text-[12px] text-zinc-600">
          <Lock size={10} className="shrink-0 text-emerald-600" aria-hidden />
          <span className="truncate">{url}</span>
        </span>
      </div>
      <div className="min-w-0 flex-1">{children}</div>
    </section>
  )
}
