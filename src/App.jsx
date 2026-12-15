import { useState } from 'react'
import { ChevronRight, PanelLeft } from 'lucide-react'
import Sidebar from './components/Sidebar.jsx'
import AgentCursor from './components/AgentCursor.jsx'
import { AgentProvider } from './agent/AgentContext.jsx'
import { NAV } from './data/nav.js'
import CreditTab from './tabs/CreditTab.jsx'
import ComplianceTab from './tabs/ComplianceTab.jsx'
import OperationsTab from './tabs/OperationsTab.jsx'
import CommercialTab from './tabs/CommercialTab.jsx'
import CollectionsTab from './tabs/CollectionsTab.jsx'
import CallTab from './tabs/CallTab.jsx'
import ShieldTab from './tabs/ShieldTab.jsx'
import AgenciasTab from './tabs/AgenciasTab.jsx'
import FieldTab from './tabs/FieldTab.jsx'

const VIEWS = {
  credito: CreditTab,
  cumplimiento: ComplianceTab,
  operacion: OperationsTab,
  comercial: CommercialTab,
  llamada: CallTab,
  cobranza: CollectionsTab,
  agencias: AgenciasTab,
  escudo: ShieldTab,
  campo: FieldTab,
}
const SUBS = Object.fromEntries(NAV.filter((n) => n.sub).map((n) => [n.id, n.sub]))

export default function App() {
  const [active, setActive] = useState('credito')
  const [collapsed, setCollapsed] = useState(false)
  const [menu, setMenu] = useState(false)
  const [subs, setSubs] = useState(SUBS)
  const current = NAV.find((n) => n.id === active)
  const demoId = subs[active] ? `${active}-${subs[active]}` : active

  const go = (id) => {
    setActive(id)
    setMenu(false)
    window.scrollTo({ top: 0 })
  }
  // En escritorio el botón colapsa el sidebar; en móvil abre el menú lateral.
  const toggleSidebar = () => (window.matchMedia('(min-width: 1024px)').matches ? setCollapsed((c) => !c) : setMenu(true))

  return (
    <AgentProvider>
      <Sidebar active={active} onChange={go} collapsed={collapsed} open={menu} onClose={() => setMenu(false)} />

      <div className={`min-h-screen transition-[padding] duration-200 lg:py-2 lg:pr-2 ${collapsed ? 'lg:pl-[64px]' : 'lg:pl-[230px]'}`}>
        <div className="min-h-screen bg-white lg:min-h-[calc(100vh-16px)] lg:overflow-clip lg:rounded-2xl">
          <header className="sticky top-0 z-30 flex h-[52px] items-center gap-3 border-b border-zinc-200 bg-white/95 px-3 shadow-[inset_0_3px_0_var(--brand-accent)] backdrop-blur sm:px-5 lg:rounded-t-2xl">
            <button type="button" onClick={toggleSidebar} aria-label="Mostrar u ocultar menú" className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-ink">
              <PanelLeft size={16} strokeWidth={1.75} aria-hidden />
            </button>
            <span className="h-4 w-px bg-zinc-200" />
            <nav aria-label="Ubicación" className="flex min-w-0 items-center gap-1.5 text-[13.5px]">
              <span className="hidden text-muted sm:inline">{current.grupo}</span>
              <ChevronRight size={14} className="hidden text-zinc-400 sm:inline" aria-hidden />
              <span className="truncate font-semibold text-brand">{current.label}</span>
            </nav>
            <span className="ml-auto hidden items-center gap-2 whitespace-nowrap rounded-full border border-zinc-200 bg-subtle px-3 py-1 font-mono text-[10.5px] uppercase tracking-[0.08em] text-zinc-600 sm:flex">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              SEPS Seg. 2 · Datos simulados
            </span>
          </header>

          <main className="mx-auto max-w-[1360px] px-4 pb-8 pt-5 sm:px-6">
            {/* Las pestañas permanecen montadas: cada una conserva su estado al navegar. */}
            {NAV.map((n) => {
              const View = VIEWS[n.id]
              return (
                <div key={n.id} role="tabpanel" className={n.id === active ? 'animate-rise' : 'hidden'}>
                  <View view={subs[n.id]} onView={(v) => setSubs((x) => ({ ...x, [n.id]: v }))} visible={n.id === active} />
                </div>
              )
            })}
            <p className="mt-8 text-[11.5px] text-muted">Prototipo conceptual con datos ficticios · Uso exclusivo para demostración</p>
          </main>
        </div>
      </div>

      <AgentCursor demoId={demoId} role={current.rol} />
    </AgentProvider>
  )
}
