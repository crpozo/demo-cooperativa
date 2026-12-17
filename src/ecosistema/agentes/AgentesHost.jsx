import { useCallback, useEffect, useState } from 'react'
import AgentCursor from '../../components/AgentCursor.jsx'
import Foco from '../../components/Foco.jsx'
import PresentationBar from '../../components/PresentationBar.jsx'
import { useAgentShell } from '../../agent/AgentContext.jsx'
import { EXPERIENCIAS } from '../../data/experiencias.js'
import { NAV } from '../../data/nav.js'
import CreditTab from '../../tabs/CreditTab.jsx'
import ComplianceTab from '../../tabs/ComplianceTab.jsx'
import OperationsTab from '../../tabs/OperationsTab.jsx'
import CommercialTab from '../../tabs/CommercialTab.jsx'
import CollectionsTab from '../../tabs/CollectionsTab.jsx'
import CallTab from '../../tabs/CallTab.jsx'
import ShieldTab from '../../tabs/ShieldTab.jsx'
import AgenciasTab from '../../tabs/AgenciasTab.jsx'
import FieldTab from '../../tabs/FieldTab.jsx'
import CentroTab from '../../tabs/CentroTab.jsx'
import ImpactoTab from '../../tabs/ImpactoTab.jsx'
import { ir, rutaDeAgente } from '../rutas.js'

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
const SIN_CONTROL = new Set(['llamada', 'centro', 'impacto', 'agencias', 'campo-indicadores'])

/** Abre una experiencia de la presentación guiada en su ruta del ecosistema. */
export const rutaDeExperiencia = (e) => rutaDeAgente(e.tab, e.sub)

/**
 * Motor de las demostraciones de agentes. Permanece montado mientras dura la demo (oculto si la
 * ruta no es de un agente), de modo que cada demostración conserva su estado al cambiar de espacio.
 * La ruta decide qué agente se ve; los selectores internos de sub‑vista navegan a su ruta.
 */
export default function AgentesHost({ ruta, presentando, onPresentando, ajustesAbiertos }) {
  const { setPausado } = useAgentShell()
  const visible = !!ruta.agente
  const [active, setActive] = useState(ruta.agente?.tab ?? 'credito')
  const [subs, setSubs] = useState(SUBS)

  useEffect(() => {
    if (ruta.agente) {
      setActive(ruta.agente.tab)
      if (ruta.agente.sub) setSubs((x) => ({ ...x, [ruta.agente.tab]: ruta.agente.sub }))
      window.scrollTo({ top: 0 })
    }
  }, [ruta.ruta]) // eslint-disable-line react-hooks/exhaustive-deps
  // Fuera de un agente, toda secuencia en curso queda en pausa (como al abrir la Tienda antes).
  useEffect(() => {
    setPausado(!visible)
  }, [visible, ruta.ruta, setPausado])
  useEffect(() => {
    if (!visible && presentando) onPresentando(false)
  }, [visible, presentando, onPresentando])

  const current = NAV.find((n) => n.id === active)
  const demoId = subs[active] ? `${active}-${subs[active]}` : active
  const indice = EXPERIENCIAS.findIndex((e) => e.tab === active && (!e.sub || e.sub === subs[active]))
  const exp = EXPERIENCIAS[indice]

  const mover = useCallback(
    (d) => {
      const n = EXPERIENCIAS.length
      ir(rutaDeExperiencia(EXPERIENCIAS[indice < 0 ? 0 : (indice + d + n) % n]))
    },
    [indice],
  )
  const salir = useCallback(() => {
    setPausado(false)
    onPresentando(false)
    if (document.fullscreenElement) document.exitFullscreen?.()
  }, [setPausado, onPresentando])
  const alIndice = useCallback(() => {
    onPresentando(false)
    ir('/gestion/automatizaciones')
  }, [onPresentando])

  return (
    <div className={visible ? '' : 'hidden'} style={presentando ? { '--barra': '0px', '--margen': '80px' } : { '--margen': '32px' }} data-agentes>
      <main className={`mx-auto px-4 sm:px-6 2xl:px-8 ${presentando ? 'max-w-[1720px] pb-[68px] pt-3' : 'max-w-[1560px] pb-4 pt-4'}`}>
        {NAV.map((n) => {
          const View = VIEWS[n.id]
          return (
            <div key={n.id} role="tabpanel" aria-label={n.label} className={n.id === active ? 'animate-rise' : 'hidden'}>
              <View view={subs[n.id]} onView={(v) => ir(rutaDeAgente(n.id, v))} visible={visible && n.id === active} separadas />
            </div>
          )
        })}
      </main>
      {visible && <Foco />}
      {visible && presentando && (
        <PresentationBar
          titulo={exp?.titulo ?? current.label}
          indice={indice}
          total={EXPERIENCIAS.length}
          demo={exp ? exp.demo : SIN_CONTROL.has(demoId) ? null : demoId}
          onPrev={() => mover(-1)}
          onNext={() => mover(1)}
          onHub={alIndice}
          onExit={salir}
          bloqueado={ajustesAbiertos}
        />
      )}
      {visible && <AgentCursor demoId={demoId} role={current.rol} />}
    </div>
  )
}
