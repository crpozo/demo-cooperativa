import { useState } from 'react'
import { ChevronRight, PanelLeft, Settings } from 'lucide-react'
import Sidebar from './components/Sidebar.jsx'
import AgentCursor from './components/AgentCursor.jsx'
import SettingsPanel from './components/SettingsPanel.jsx'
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
  const [ajustes, setAjustes] = useState(false)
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
      <Sidebar active={active} onChange={go} collapsed={collapsed} open={menu} onClose={() => setMenu(false)} onSettings={() => { setMenu(false); setAjustes(true) }} />

      <div className={`min-h-screen transition-[padding] duration-200 ${collapsed ? 'lg:pl-[64px]' : 'lg:pl-[240px]'}`}>
        <div className="min-h-screen">
          <header className="sticky top-0 z-30 flex h-[56px] items-center gap-3 border-b border-line bg-white px-3 sm:px-6">
            <button type="button" onClick={toggleSidebar} aria-label="Mostrar u ocultar menú" className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-zinc-600 transition-colors hover:bg-subtle hover:text-ink">
              <PanelLeft size={18} strokeWidth={1.75} aria-hidden />
            </button>
            <span className="h-4 w-px bg-zinc-200" />
            <nav aria-label="Ubicación" className="flex min-w-0 items-center gap-1.5 text-[15px]">
              <span className="hidden text-muted sm:inline">{current.grupo}</span>
              <ChevronRight size={14} className="hidden text-zinc-400 sm:inline" aria-hidden />
              <span className="truncate font-semibold text-brand">{current.label}</span>
            </nav>
            <span className="ml-auto hidden whitespace-nowrap text-[14px] text-muted md:inline">Demostración con datos ficticios</span>
            <button type="button" onClick={() => setAjustes(true)} className="ml-auto inline-flex h-9 shrink-0 items-center gap-2 rounded-lg border border-line px-3 text-[14.5px] font-medium text-ink transition-colors hover:bg-subtle md:ml-0">
              <Settings size={16} strokeWidth={1.75} aria-hidden />
              Ajustes
            </button>
          </header>

          <main className="mx-auto max-w-[1560px] px-4 pb-8 pt-6 sm:px-6 2xl:px-8">
            {/* Las pestañas permanecen montadas: cada una conserva su estado al navegar. */}
            {NAV.map((n) => {
              const View = VIEWS[n.id]
              return (
                <div key={n.id} role="tabpanel" className={n.id === active ? 'animate-rise' : 'hidden'}>
                  <View view={subs[n.id]} onView={(v) => setSubs((x) => ({ ...x, [n.id]: v }))} visible={n.id === active} />
                </div>
              )
            })}
            <p className="mt-8 text-[13px] text-muted">Prototipo conceptual con datos ficticios · Uso exclusivo para demostración</p>
          </main>
        </div>
      </div>

      <SettingsPanel open={ajustes} onClose={() => setAjustes(false)} />
      <AgentCursor demoId={demoId} role={current.rol} />
    </AgentProvider>
  )
}
