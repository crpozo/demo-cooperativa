import { useCallback, useEffect, useState } from 'react'
import { ChevronRight, PanelLeft, Presentation, Settings } from 'lucide-react'
import Sidebar from './components/Sidebar.jsx'
import AgentCursor from './components/AgentCursor.jsx'
import SettingsPanel from './components/SettingsPanel.jsx'
import Hub from './components/Hub.jsx'
import PresentationBar from './components/PresentationBar.jsx'
import Foco from './components/Foco.jsx'
import { AgentProvider, useAgentShell } from './agent/AgentContext.jsx'
import { EXPERIENCIAS } from './data/experiencias.js'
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
import CentroTab from './tabs/CentroTab.jsx'
import ImpactoTab from './tabs/ImpactoTab.jsx'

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
  centro: CentroTab,
  impacto: ImpactoTab,
}
const SUBS = Object.fromEntries(NAV.filter((n) => n.sub).map((n) => [n.id, n.sub]))

export default function App() {
  return (
    <AgentProvider>
      <Shell />
    </AgentProvider>
  )
}

function Shell() {
  const { setGuiado, setPausado, reducido } = useAgentShell()
  // Movimiento reducido: lo leen las hojas de estilo para quitar zoom, recorridos y trazos animados.
  useEffect(() => {
    document.documentElement.dataset.motion = reducido ? 'reducido' : 'completo'
  }, [reducido])
  const [inicio, setInicio] = useState(true) // pantalla de inicio con las experiencias
  const [presentando, setPresentando] = useState(false) // sin menú ni cabecera, con barra de controles
  const [active, setActive] = useState('credito')
  const [collapsed, setCollapsed] = useState(false)
  const [menu, setMenu] = useState(false)
  const [ajustes, setAjustes] = useState(false)
  const [subs, setSubs] = useState(SUBS)
  const current = NAV.find((n) => n.id === active)
  const demoId = subs[active] ? `${active}-${subs[active]}` : active
  const indice = EXPERIENCIAS.findIndex((e) => e.tab === active && (!e.sub || e.sub === subs[active]))
  const exp = EXPERIENCIAS[indice]

  const abrir = useCallback(
    ({ tab, sub }) => {
      setPausado(false)
      setActive(tab)
      if (sub) setSubs((x) => ({ ...x, [tab]: sub }))
      setInicio(false)
      setMenu(false)
      window.scrollTo({ top: 0 })
    },
    [setPausado],
  )
  const go = (id) => abrir({ tab: id })
  const volver = useCallback(() => {
    setPausado(false)
    setInicio(true)
    setPresentando(false)
    window.scrollTo({ top: 0 })
  }, [setPausado])
  const salir = useCallback(() => {
    setPausado(false)
    setPresentando(false)
    if (document.fullscreenElement) document.exitFullscreen?.()
  }, [setPausado])
  const mover = useCallback(
    (d) => {
      const n = EXPERIENCIAS.length
      abrir(EXPERIENCIAS[indice < 0 ? 0 : (indice + d + n) % n])
    },
    [abrir, indice],
  )
  const anterior = useCallback(() => mover(-1), [mover])
  const siguiente = useCallback(() => mover(1), [mover])
  const presentar = (e) => {
    abrir(e)
    setPresentando(true)
  }
  const guiada = () => {
    setGuiado(true)
    presentar(EXPERIENCIAS[0])
  }
  // En escritorio el botón colapsa el sidebar; en móvil abre el menú lateral.
  const toggleSidebar = () => (window.matchMedia('(min-width: 1024px)').matches ? setCollapsed((c) => !c) : setMenu(true))
  const lateral = presentando ? '' : collapsed ? 'lg:pl-[64px]' : 'lg:pl-[240px]'

  return (
    <>
      {inicio && <Hub onGuided={guiada} onStart={presentar} onModule={abrir} onSettings={() => setAjustes(true)} />}

      {!inicio && !presentando && (
        <Sidebar active={active} onChange={go} onHome={volver} collapsed={collapsed} open={menu} onClose={() => setMenu(false)} onSettings={() => { setMenu(false); setAjustes(true) }} />
      )}

      {/* Los módulos permanecen montados aunque se muestre el inicio: cada uno conserva su estado. */}
      <div className={`min-h-screen transition-[padding] duration-200 ${lateral} ${inicio ? 'hidden' : ''}`}>
        <div className="min-h-screen">
          {!presentando && (
            <header className="sticky top-0 z-30 flex h-[64px] items-center gap-3 border-b border-line bg-white px-3 sm:px-6">
              <button type="button" onClick={toggleSidebar} aria-label="Mostrar u ocultar menú" className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-zinc-600 transition-colors hover:bg-subtle hover:text-ink">
                <PanelLeft size={18} strokeWidth={1.75} aria-hidden />
              </button>
              <span className="h-4 w-px bg-zinc-200" />
              <nav aria-label="Ubicación" className="flex min-w-0 items-center gap-1.5 text-[15px]">
                <span className="hidden text-muted sm:inline">{current.grupo}</span>
                <ChevronRight size={14} className="hidden text-zinc-400 sm:inline" aria-hidden />
                <span className="truncate font-semibold text-brand">{current.label}</span>
              </nav>
              <span className="ml-auto hidden whitespace-nowrap text-[14px] text-muted xl:inline">Demostración con datos simulados</span>
              <button type="button" onClick={() => setPresentando(true)} className="ml-auto inline-flex h-9 shrink-0 items-center gap-2 rounded-lg bg-brand px-3 text-[14.5px] font-medium text-white transition-colors hover:bg-brand-dark xl:ml-0">
                <Presentation size={16} strokeWidth={1.75} aria-hidden />
                Presentar
              </button>
              <button type="button" onClick={() => setAjustes(true)} className="inline-flex h-9 shrink-0 items-center gap-2 rounded-lg border border-line px-3 text-[14.5px] font-medium text-ink transition-colors hover:bg-subtle">
                <Settings size={16} strokeWidth={1.75} aria-hidden />
                <span className="hidden sm:inline">Ajustes</span>
              </button>
            </header>
          )}

          <main className={`mx-auto px-4 pt-6 sm:px-6 2xl:px-8 ${presentando ? 'max-w-[1720px] pb-[84px]' : 'max-w-[1560px] pb-8'}`}>
            {NAV.map((n) => {
              const View = VIEWS[n.id]
              return (
                <div key={n.id} role="tabpanel" className={n.id === active ? 'animate-rise' : 'hidden'}>
                  <View view={subs[n.id]} onView={(v) => setSubs((x) => ({ ...x, [n.id]: v }))} visible={!inicio && n.id === active} />
                </div>
              )
            })}
            {!presentando && <p className="mt-8 text-[13px] text-muted">Prototipo conceptual con datos ficticios · Uso exclusivo para demostración</p>}
          </main>
        </div>
      </div>

      {!inicio && <Foco fondo={presentando ? 60 : 0} />}
      {presentando && !inicio && (
        <PresentationBar
          titulo={exp?.titulo ?? current.label}
          indice={indice}
          total={EXPERIENCIAS.length}
          demo={exp ? exp.demo : demoId === 'llamada' || demoId === 'centro' || demoId === 'impacto' || demoId === 'agencias' || demoId === 'campo-indicadores' ? null : demoId}
          onPrev={anterior}
          onNext={siguiente}
          onHub={volver}
          onExit={salir}
          bloqueado={ajustes}
        />
      )}
      <SettingsPanel open={ajustes} onClose={() => setAjustes(false)} />
      {!inicio && <AgentCursor demoId={demoId} role={current.rol} />}
    </>
  )
}
