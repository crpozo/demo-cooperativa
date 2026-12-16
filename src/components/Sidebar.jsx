import { LayoutGrid, Settings, Store, X } from 'lucide-react'
import Logo from './Logo.jsx'
import { GRUPOS, NAV } from '../data/nav.js'

const seccion = 'px-2.5 text-[12px] font-semibold uppercase tracking-[0.06em] text-white/45'

export default function Sidebar({ active, onChange, collapsed, open, onClose, onSettings, onHome, onTienda }) {
  const slim = collapsed && !open
  return (
    <>
      {open && <div className="fixed inset-0 z-40 bg-ink/25 lg:hidden" onClick={onClose} aria-hidden />}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[264px] flex-col bg-brand-dark transition-[width,transform] duration-200 ease-out ${
          slim ? 'lg:w-[64px]' : 'lg:w-[240px]'
        } ${open ? 'translate-x-0 shadow-xl' : '-translate-x-full'} lg:translate-x-0 lg:shadow-none`}
        aria-label="Navegación principal"
      >
        <div className="border-b border-white/10">
          <div className={`flex h-[64px] items-center justify-between gap-2 ${slim ? 'justify-center px-1.5' : 'px-4'}`}>
            <Logo compact={slim} subtitle="Agentes de IA" />
            <button type="button" onClick={onClose} aria-label="Cerrar menú" className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-white/70 hover:bg-white/10 lg:hidden">
              <X size={16} strokeWidth={1.75} aria-hidden />
            </button>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto px-2.5 py-3">
          <button
            type="button"
            onClick={onHome}
            title={slim ? 'Inicio' : undefined}
            className={`flex h-10 w-full items-center gap-2.5 rounded-lg text-[15px] text-white/75 transition-colors hover:bg-white/[0.07] hover:text-white ${slim ? 'justify-center' : 'px-2.5'}`}
          >
            <LayoutGrid size={17} strokeWidth={1.75} aria-hidden />
            {!slim && <span>Inicio</span>}
          </button>
          <button
            type="button"
            onClick={onTienda}
            title={slim ? 'Tienda financiera' : undefined}
            data-area="tienda"
            className={`mb-3 flex h-10 w-full items-center gap-2.5 rounded-lg text-[15px] text-white/75 transition-colors hover:bg-white/[0.07] hover:text-white ${slim ? 'justify-center' : 'px-2.5'}`}
          >
            <Store size={17} strokeWidth={1.75} aria-hidden />
            {!slim && <span>Tienda financiera</span>}
          </button>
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
                        className={`relative flex h-10 w-full items-center gap-2.5 rounded-lg text-[15px] transition-colors duration-150 ${slim ? 'justify-center' : 'px-2.5'} ${
                          on ? 'bg-white/[0.12] font-semibold text-white shadow-[inset_3px_0_0_var(--brand-accent)]' : 'text-white/75 hover:bg-white/[0.07] hover:text-white'
                        }`}
                      >
                        <item.icon size={17} strokeWidth={1.75} aria-hidden />
                        {!slim && <span className="flex-1 truncate text-left">{item.corto ?? item.label}</span>}
                        {item.badge && !slim && (
                          <span className={`num min-w-[20px] rounded-md px-1.5 text-center text-[12.5px] font-semibold leading-[20px] ${on ? 'bg-accent text-brand-dark' : 'bg-white/12 text-white/75'}`}>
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

        <div className="border-t border-white/10 p-2.5">
          <button
            type="button"
            onClick={onSettings}
            title={slim ? 'Ajustes' : undefined}
            className={`flex h-10 w-full items-center gap-2.5 rounded-lg text-[15px] text-white/75 transition-colors hover:bg-white/[0.07] hover:text-white ${slim ? 'justify-center' : 'px-2.5'}`}
          >
            <Settings size={17} strokeWidth={1.75} aria-hidden />
            {!slim && <span>Ajustes</span>}
          </button>
          {!slim && <p className="px-2.5 pt-2 text-[12.5px] text-white/45">Prototipo · datos ficticios</p>}
        </div>
      </aside>
    </>
  )
}
