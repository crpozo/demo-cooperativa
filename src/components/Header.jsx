import { Lock, RotateCcw } from 'lucide-react'
import Logo from './Logo.jsx'

export default function Header({ tabs, active, onChange, onReset }) {
  return (
    <header className="fixed inset-x-0 top-0 z-40 border-b border-line bg-canvas/95 backdrop-blur">
      <div className="flex h-16 items-center gap-3 px-5">
        <div className="flex shrink-0 items-center gap-3">
          <Logo />
          <span className="hidden h-5 w-px bg-line sm:block lg:hidden xl:block" />
          <span className="hidden whitespace-nowrap text-[12px] font-medium text-graphite sm:block lg:hidden xl:block">AI Operating System</span>
          <span className="hidden whitespace-nowrap rounded-full border border-line px-2 py-0.5 text-[11px] font-medium text-graphite md:inline-block lg:hidden min-[1380px]:inline-block">
            Prototipo conceptual · Datos simulados
          </span>
        </div>

        <nav className="hidden min-w-0 flex-1 justify-center lg:flex" aria-label="Soluciones">
          <TabList tabs={tabs} active={active} onChange={onChange} />
        </nav>

        <div className="flex flex-1 shrink-0 items-center justify-end gap-3 lg:flex-none">
          <span className="hidden items-center gap-1.5 whitespace-nowrap text-[12px] font-medium text-graphite min-[1440px]:flex">
            <Lock size={12} strokeWidth={2.2} aria-hidden />
            Entorno privado · SEPS Seg. 2
          </span>
          <button
            type="button"
            onClick={onReset}
            className="inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-md border border-line bg-surface px-3 text-[12px] font-semibold text-ink transition-colors hover:border-[#C9C6BC]"
          >
            <RotateCcw size={13} strokeWidth={2.2} aria-hidden />
            Reiniciar demo
          </button>
        </div>
      </div>
      <nav className="overflow-x-auto border-t border-line px-3 lg:hidden" aria-label="Soluciones">
        <TabList tabs={tabs} active={active} onChange={onChange} />
      </nav>
    </header>
  )
}

function TabList({ tabs, active, onChange }) {
  return (
    <div role="tablist" className="flex h-12 items-stretch gap-1 lg:h-16">
      {tabs.map((t) => {
        const on = t.id === active
        return (
          <button
            key={t.id}
            role="tab"
            aria-selected={on}
            onClick={() => onChange(t.id)}
            className={`relative flex items-center gap-2 whitespace-nowrap px-2.5 text-[13px] transition-colors duration-200 ${
              on ? 'font-semibold text-ink' : 'font-medium text-graphite hover:text-ink'
            }`}
          >
            <span className={`num text-[11px] ${on ? 'text-brand' : 'text-graphite/70'}`}>{t.num}</span>
            {t.label}
            <span
              className={`absolute inset-x-2.5 bottom-0 h-[2px] origin-left bg-brand transition-transform duration-300 ${
                on ? 'scale-x-100' : 'scale-x-0'
              }`}
            />
          </button>
        )
      })}
    </div>
  )
}
