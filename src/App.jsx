import { useState } from 'react'
import Header from './components/Header.jsx'
import AgentPanel from './components/AgentPanel.jsx'
import { useAgentEngine } from './hooks/useAgentEngine.js'
import { TABS } from './data/agents.js'
import CreditTab from './tabs/CreditTab.jsx'
import ComplianceTab from './tabs/ComplianceTab.jsx'
import OperationsTab from './tabs/OperationsTab.jsx'
import CommercialTab from './tabs/CommercialTab.jsx'

const VIEWS = { credito: CreditTab, cumplimiento: ComplianceTab, operacion: OperationsTab, comercial: CommercialTab }

export default function App() {
  const [active, setActive] = useState('credito')
  const [session, setSession] = useState(0)
  const engine = useAgentEngine()
  const context = TABS.find((t) => t.id === active)

  const reset = () => {
    engine.reset()
    setSession((s) => s + 1)
    setActive('credito')
    window.scrollTo({ top: 0 })
  }

  return (
    <div className="min-h-screen pt-28 lg:pt-16">
      <Header tabs={TABS} active={active} onChange={setActive} onReset={reset} />
      <div className="lg:grid lg:grid-cols-[68fr_32fr]">
        <main className="flex min-h-[calc(100vh-4rem)] min-w-0 flex-col">
          <div className="flex-1 px-5 py-7 sm:px-8">
            {/* Las 4 pestañas permanecen montadas: cada una conserva su estado al navegar. */}
            {TABS.map((t) => {
              const View = VIEWS[t.id]
              return (
                <div key={`${t.id}-${session}`} role="tabpanel" className={t.id === active ? 'animate-rise' : 'hidden'}>
                  <View
                    busy={!!engine.running[t.id]}
                    run={(script, opts) => engine.run(t.id, script, opts)}
                    audit={(event) => engine.audit(t.id, event)}
                  />
                </div>
              )
            })}
          </div>
          <footer className="border-t border-line px-5 py-4 text-[11.5px] text-graphite sm:px-8">
            Prototipo conceptual con datos ficticios · Uso exclusivo para demostración
          </footer>
        </main>
        <AgentPanel context={context} timeline={engine.timelines[active]} running={!!engine.running[active]} />
      </div>
    </div>
  )
}
