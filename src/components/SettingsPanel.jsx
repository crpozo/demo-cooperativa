import { useEffect } from 'react'
import { X } from 'lucide-react'
import { Switch } from './ui.jsx'
import { PERMISOS, useAgentShell } from '../agent/AgentContext.jsx'

const AYUDA = {
  forms: 'El agente escribe los datos en los formularios del sistema.',
  tables: 'El agente ordena y filtra listados y gráficos por su cuenta.',
  auto: 'El agente ejecuta la acción final sin esperar la firma de una persona.',
}

function Fila({ titulo, ayuda, checked, onChange }) {
  return (
    <li className="flex items-start justify-between gap-4 py-3.5">
      <div className="min-w-0">
        <p className="text-[16px] font-medium text-ink">{titulo}</p>
        <p className="mt-0.5 text-[14px] leading-snug text-muted">{ayuda}</p>
      </div>
      <Switch tone="light" checked={checked} onChange={onChange} label={titulo} />
    </li>
  )
}

/** Panel lateral de ajustes: ritmo de la presentación y permisos del agente. */
export default function SettingsPanel({ open, onClose }) {
  const { perms, toggle, guiado, toggleGuiado, tecnico, toggleTecnico, velocidad, setVelocidad, reducido, setReducido } = useAgentShell()
  useEffect(() => {
    if (!open) return
    const key = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [open, onClose])
  if (!open) return null
  return (
    <div className="fixed inset-0 z-[70] bg-ink/25" onClick={onClose}>
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Ajustes de la demostración"
        onClick={(e) => e.stopPropagation()}
        className="animate-rise absolute inset-y-0 right-0 flex w-full max-w-[400px] flex-col border-l border-line bg-white"
      >
        <header className="flex h-[56px] shrink-0 items-center justify-between border-b border-line px-5">
          <h2 className="text-[18px] font-semibold text-ink">Ajustes</h2>
          <button type="button" onClick={onClose} aria-label="Cerrar ajustes" className="grid h-9 w-9 place-items-center rounded-lg text-muted hover:bg-subtle hover:text-ink">
            <X size={18} strokeWidth={1.75} aria-hidden />
          </button>
        </header>
        <div className="flex-1 overflow-y-auto px-5 py-4">
          <h3 className="text-[13px] font-semibold uppercase tracking-[0.06em] text-muted">Presentación</h3>
          <ul className="divide-y divide-line border-b border-line">
            <Fila titulo="Avanzar paso a paso" ayuda="El agente se detiene al terminar cada paso y espera a que usted pulse «Siguiente»." checked={guiado} onChange={toggleGuiado} />
            <Fila titulo="Ritmo rápido" ayuda="El agente trabaja al doble de velocidad. Útil para repasar una demostración que el público ya vio." checked={velocidad === 'rapida'} onChange={() => setVelocidad(velocidad === 'rapida' ? 'normal' : 'rapida')} />
            <Fila titulo="Reducir movimiento" ayuda="Quita el zoom, los recorridos del cursor y el tecleo letra por letra. Los pasos y resultados se muestran igual." checked={reducido} onChange={() => setReducido(!reducido)} />
            <Fila titulo="Mostrar detalle técnico" ayuda="Añade una línea de tiempo con las acciones de cada agente, sus fuentes de datos y horas. Pensado para el equipo de tecnología." checked={tecnico} onChange={toggleTecnico} />
          </ul>
          <h3 className="mt-6 text-[13px] font-semibold uppercase tracking-[0.06em] text-muted">Qué puede hacer el agente</h3>
          <ul className="divide-y divide-line">
            {PERMISOS.map((p) => (
              <Fila key={p.id} titulo={p.label} ayuda={AYUDA[p.id]} checked={perms[p.id]} onChange={() => toggle(p.id)} />
            ))}
          </ul>
        </div>
        <p className="border-t border-line px-5 py-3 text-[13px] text-muted">Prototipo con datos ficticios. Estos ajustes solo afectan a la demostración.</p>
      </aside>
    </div>
  )
}
