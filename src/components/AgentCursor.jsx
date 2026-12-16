import { useEffect, useLayoutEffect, useState } from 'react'
import { useAgentShell } from '../agent/AgentContext.jsx'
import { Eye, MousePointerClick } from 'lucide-react'
import { agenteDelCursor } from '../agent/orquesta.js'

const visible = (target) => [...document.querySelectorAll(`[data-agent="${target}"]`)].find((el) => el.offsetParent !== null)

// Momento del último desplazamiento hecho a mano (rueda, toque o teclado).
const manual = { t: -1e9 }
if (typeof window !== 'undefined') {
  const marcar = () => (manual.t = performance.now())
  window.addEventListener('wheel', marcar, { passive: true })
  window.addEventListener('touchmove', marcar, { passive: true })
  window.addEventListener('keydown', (e) => ['PageDown', 'PageUp', 'Home', 'End', 'ArrowDown', 'ArrowUp'].includes(e.key) && marcar())
}

/**
 * Cursor del agente: flecha con etiqueta de rol que viaja entre los elementos
 * marcados con `data-agent`, mantiene a la vista su destino y pulsa al hacer clic.
 */
export default function AgentCursor({ demoId, role }) {
  const { cursor, states } = useAgentShell()
  // La etiqueta nombra al agente que está actuando en la etapa actual del flujo.
  const quien = agenteDelCursor(demoId, states[demoId]?.stage) ?? role
  const active = cursor?.demo === demoId ? cursor : null
  const [pos, setPos] = useState(null)

  useLayoutEffect(() => {
    if (!active) return
    const el = visible(active.target)
    if (!el) return
    // Mantiene a la vista el elemento activo, salvo que la persona acabe de desplazar la página por su cuenta.
    if (performance.now() - manual.t > 4000) el.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' })
    const place = () => {
      const r = el.getBoundingClientRect()
      const x = r.left + Math.min(Math.max(r.width * 0.3, 12), r.width - 6, 120)
      const y = r.top + Math.min(r.height * 0.6, 34)
      setPos((p) => (p && Math.abs(p.x - x) < 0.5 && Math.abs(p.y - y) < 0.5 ? p : { x, y }))
    }
    place()
    // El destino se desplaza unos píxeles mientras su zona se amplía: se vuelve a medir durante la transición.
    let raf
    const hasta = performance.now() + 650
    const seguir = () => {
      place()
      if (performance.now() < hasta) raf = requestAnimationFrame(seguir)
    }
    raf = requestAnimationFrame(seguir)
    window.addEventListener('scroll', place, true)
    window.addEventListener('resize', place)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('scroll', place, true)
      window.removeEventListener('resize', place)
    }
  }, [active?.target, demoId])

  useEffect(() => {
    if (!active) setPos(null)
  }, [active])

  if (!active || !pos) return null
  return (
    <div
      className="pointer-events-none fixed left-0 top-0 z-[70] transition-transform ease-[cubic-bezier(0.5,0,0.15,1)] will-change-transform"
      style={{ transform: `translate(${pos.x}px, ${pos.y}px)`, transitionDuration: `${active.ms ?? 520}ms` }}
      aria-hidden
    >
      {active.clicks > 0 && <span key={active.clicks} className="cursor-click absolute -left-3 -top-3 h-6 w-6 rounded-full border-2 border-brand" />}
      <svg width="20" height="22" viewBox="0 0 20 22" className="drop-shadow-[0_2px_3px_rgba(9,9,11,0.25)]">
        <path d="M2 1.5 L2 17.5 L6.6 13.6 L9.6 20.4 L12.6 19.1 L9.7 12.4 L15.8 12.2 Z" fill="var(--brand-primary)" stroke="#fff" strokeWidth="1.6" strokeLinejoin="round" />
      </svg>
      <span className="absolute left-4 top-5 flex items-center gap-1 whitespace-nowrap rounded-md rounded-tl-none bg-brand px-1.5 py-[3px] text-[11.5px] font-medium leading-none text-white shadow-md" data-cursor-modo={active.modo ?? 'observa'}>
        {active.modo === 'actua' ? <MousePointerClick size={11} strokeWidth={2.25} /> : <Eye size={11} strokeWidth={2.25} />}
        {quien}
        {active.label && <span className="text-white/70"> · {active.label}</span>}
      </span>
    </div>
  )
}
