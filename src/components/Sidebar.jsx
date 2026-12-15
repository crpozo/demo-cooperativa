import { ShieldCheck, X } from 'lucide-react'
import Logo from './Logo.jsx'
import { Switch } from './ui.jsx'
import { GRUPOS, NAV } from '../data/nav.js'
import { PERMISOS, useAgentShell } from '../agent/AgentContext.jsx'

const seccion = 'px-2.5 font-mono text-[10.5px] font-medium uppercase tracking-[0.1em] text-white/50'

export default function Sidebar({ active, onChange, collapsed, open, onClose }) {
  const { perms, toggle, guiado, toggleGuiado } = useAgentShell()
  const slim = collapsed && !open
  return (
    <>
      {open && <div className="fixed inset-0 z-40 bg-ink/25 lg:hidden" onClick={onClose} aria-hidden />}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[264px] flex-col bg-brand-dark transition-[width,transform] duration-200 ease-out ${
          slim ? 'lg:w-[64px]' : 'lg:w-[230px]'
        } ${open ? 'translate-x-0 shadow-xl' : '-translate-x-full'} lg:translate-x-0 lg:shadow-none`}
        aria-label="Navegación principal"
      >
        <div className="p-2.5 pb-1">
          <div className={`flex items-center justify-between gap-2 rounded-xl bg-white ${slim ? 'justify-center p-1.5' : 'p-2.5'}`}>
            <Logo compact={slim} subtitle="Demo IA" />
            <button type="button" onClick={onClose} aria-label="Cerrar menú" className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-muted hover:bg-zinc-100 lg:hidden">
              <X size={16} strokeWidth={1.75} aria-hidden />
            </button>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto px-2.5 py-3">
          {GRUPOS.map((grupo, g) => (
            <div key={grupo} className={g ? (slim ? 'mt-2 border-t border-white/10 pt-2' : 'mt-4') : ''}>
              {!slim && <p className={`${seccion} pb-2`}>{grupo}</p>}
              <ul className="space-y-0.5">
            {NAV.filter((n) => n.grupo === grupo).map((item) => {
                  const on = item.id === active
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => onChange(item.id)}
                        aria-current={on ? 'page' : undefined}
                        title={slim ? item.label : undefined}
                        className={`relative flex h-9 w-full items-center gap-2.5 rounded-lg text-[13.5px] transition-colors duration-150 ${slim ? 'justify-center' : 'px-2.5'} ${
                          on ? 'bg-white/[0.12] font-semibold text-white shadow-[inset_3px_0_0_var(--brand-accent)]' : 'text-white/75 hover:bg-white/[0.07] hover:text-white'
                        }`}
                      >
                        <item.icon size={16} strokeWidth={1.75} aria-hidden />
                        {!slim && <span className="flex-1 truncate text-left">{item.label}</span>}
                        {item.badge && !slim && (
                          <span className={`num min-w-[20px] rounded-md px-1.5 text-center text-[11px] font-medium leading-[18px] ${on ? 'bg-accent text-white' : 'bg-white/15 text-white/80'}`}>
                            {item.badge}
                          </span>
                        )}
                        {item.badge && slim && <span className="absolute right-3 top-2 h-1.5 w-1.5 rounded-full bg-accent" />}
                      </button>
                    </li>
                  )
                })}
              </ul>
            </div>
          ))}
        </nav>

        {slim ? (
          <div className="grid place-items-center py-4 text-white/60" title="Permisos del agente">
            <ShieldCheck size={16} strokeWidth={1.75} aria-hidden />
          </div>
        ) : (
          <div className="px-2.5 pb-3">
            <p className={`${seccion} pb-2`}>Permisos del agente</p>
            <ul className="space-y-2.5 rounded-xl border border-white/10 bg-white/[0.06] p-3">
              {PERMISOS.map((p) => (
                <li key={p.id} className="flex items-center justify-between gap-3">
                  <span className="text-[12.5px] leading-snug text-white/85">{p.label}</span>
                  <Switch checked={perms[p.id]} onChange={() => toggle(p.id)} label={p.label} />
                </li>
              ))}
            </ul>
            <p className={`${seccion} pb-2 pt-3`}>Presentación</p>
            <div className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.06] p-3">
              <span className="text-[12.5px] leading-snug text-white/85">Avanzar paso a paso</span>
              <Switch checked={guiado} onChange={toggleGuiado} label="Avanzar paso a paso" />
            </div>
            <p className="px-2.5 pt-3 text-[11px] text-white/50">Prototipo conceptual · Datos simulados</p>
          </div>
        )}
      </aside>
    </>
  )
}
