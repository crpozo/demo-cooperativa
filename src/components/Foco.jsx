import { useEffect, useState } from 'react'
import { useAgentShell } from '../agent/AgentContext.jsx'

const visible = (target) => [...document.querySelectorAll(`[data-agent="${target}"]`)].find((el) => el.offsetParent !== null)
const zonasVisibles = () => [...document.querySelectorAll('[data-zona]')].filter((el) => el.offsetParent !== null)
const limpiar = () => document.querySelectorAll('[data-foco]').forEach((el) => delete el.dataset.foco)

/**
 * Sistema de foco de la presentación. Se monta una sola vez y sirve a todas las demos:
 *
 * - Foco y zoom: la zona (`data-zona="Nombre"`) que contiene el destino del cursor se realza y
 *   las demás se atenúan. No hay que tocar las coreografías: se deduce del cursor.
 * - Traslado de datos: `a.transfer(origen, destino)` une el dato del documento con su campo.
 * La acción en curso se narra en un solo lugar: la línea de acción de la cabecera de la demo.
 *
 * Todo se limpia al pausar, reiniciar, terminar o cambiar de módulo.
 */
export default function Foco() {
  const { cursor, traslado } = useAgentShell()

  useEffect(() => {
    const el = cursor && visible(cursor.target)
    const activa = el ? (el.closest('[data-zona]') ?? el.querySelector('[data-zona]')) : null
    if (!activa) {
      limpiar()
      return
    }
    const todas = zonasVisibles()
    for (const z of todas) z.dataset.foco = z === activa ? 'activo' : 'fondo'
  }, [cursor?.demo, cursor?.target])
  useEffect(() => limpiar, [])

  return <Traslado t={traslado} />
}

/** Línea que une el dato leído en un documento con el campo donde se escribe. */
function Traslado({ t }) {
  const [g, setG] = useState(null)
  useEffect(() => {
    if (!t) return setG(null)
    let raf
    const fin = performance.now() + 900
    const medir = () => {
      const a = visible(t.from)
      const b = visible(t.to)
      if (!a || !b) return setG(null)
      const ra = a.getBoundingClientRect()
      const rb = b.getBoundingClientRect()
      setG({ ra, rb })
      if (performance.now() < fin) raf = requestAnimationFrame(medir)
    }
    medir()
    const out = setTimeout(() => setG(null), 1000)
    return () => {
      cancelAnimationFrame(raf)
      clearTimeout(out)
    }
  }, [t?.k]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!g || !t) return null
  const { ra, rb } = g
  const derecha = rb.left >= ra.left + ra.width / 2
  const x1 = derecha ? ra.right : ra.left
  const y1 = ra.top + ra.height / 2
  const x2 = derecha ? rb.left : rb.right
  const y2 = rb.top + Math.min(rb.height / 2, 22)
  const c = Math.max(40, Math.abs(x2 - x1) * 0.45) * (derecha ? 1 : -1)
  return (
    <svg key={t.k} className="foco-traslado pointer-events-none fixed inset-0 z-[66] h-full w-full" aria-hidden data-foco-traslado>
      <rect x={ra.left - 3} y={ra.top - 3} width={ra.width + 6} height={ra.height + 6} rx="5" fill="rgba(224,168,27,0.18)" stroke="var(--brand-accent, #e0a81b)" strokeWidth="2" />
      <path className="foco-traslado-linea" pathLength="1" d={`M${x1},${y1} C${x1 + c},${y1} ${x2 - c},${y2} ${x2},${y2}`} fill="none" stroke="var(--brand-accent, #e0a81b)" strokeWidth="2.5" strokeLinecap="round" />
      <circle className="foco-traslado-punto" cx={x2} cy={y2} r="5" fill="var(--brand-accent, #e0a81b)" stroke="#fff" strokeWidth="2" />
    </svg>
  )
}
