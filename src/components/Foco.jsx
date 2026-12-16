import { useEffect, useState } from 'react'
import { useAgentShell } from '../agent/AgentContext.jsx'

const visible = (target) => [...document.querySelectorAll(`[data-agent="${target}"]`)].find((el) => el.offsetParent !== null)
const zonasVisibles = () => [...document.querySelectorAll('[data-zona]')].filter((el) => el.offsetParent !== null)
const limpiar = () =>
  document.querySelectorAll('[data-foco]').forEach((el) => {
    delete el.dataset.foco
    delete el.dataset.zoom
  })

const RESULTADO_MS = 1500
/** Marca un momento lo que cambió y se retira solo, salvo que el agente haya vuelto a ese elemento. */
function marcarResultado(el) {
  el.dataset.dir = 'resultado'
  setTimeout(() => el.dataset.dir === 'resultado' && delete el.dataset.dir, RESULTADO_MS)
}
/** El dato es difícil de leer desde lejos: letra pequeña o un recuadro pequeño sobre un documento. */
const pequeno = (el) => {
  const r = el.getBoundingClientRect()
  return r.height < 30 || parseFloat(getComputedStyle(el).fontSize) < 14
}

/**
 * Director de la presentación. Se monta una sola vez y coordina, para todas las demos, lo que el
 * público mira en cada instante a partir de un único dato: dónde está el cursor del agente y qué hace.
 *
 * - OBSERVAR: al llegar a un elemento, el agente lo lee. Se marca la fuente exacta (`data-dir="observa"`).
 * - ACTUAR: cuando hace clic o escribe, el mismo elemento pasa a `data-dir="actua"`.
 * - RESULTADO: al irse de un elemento sobre el que actuó, este queda un momento en `data-dir="resultado"`.
 *   Las coreografías también pueden señalar un resultado con `a.resultado(destino)`.
 * - Cámara: la zona (`data-zona`) que contiene el destino se realza y las demás se atenúan; solo se
 *   amplía cuando el dato activo es pequeño y costaría leerlo.
 * - Traslado de datos: `a.transfer(origen, destino)` une el dato del documento con su campo.
 *
 * La narración vive en un solo lugar (la línea de acción de la cabecera) y el ritmo lo lleva el motor
 * de coreografías, así que pausar, reanudar o saltar no desincroniza nada: todo se deduce del cursor.
 */
export default function Foco() {
  const { cursor, traslado, resultado } = useAgentShell()

  // Observar → actuar → resultado sobre el elemento exacto donde está el agente.
  useEffect(() => {
    const el = cursor && visible(cursor.target)
    if (!el) return
    const modo = cursor.modo ?? 'observa'
    el.dataset.dir = modo
    return () => {
      if (modo === 'actua') marcarResultado(el)
      else if (el.dataset.dir === modo) delete el.dataset.dir
    }
  }, [cursor?.demo, cursor?.target, cursor?.modo])

  useEffect(() => {
    const el = resultado && visible(resultado.target)
    if (el) marcarResultado(el)
  }, [resultado?.k]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const el = cursor && visible(cursor.target)
    const activa = el ? (el.closest('[data-zona]') ?? el.querySelector('[data-zona]')) : null
    if (!activa) {
      limpiar()
      return
    }
    const todas = zonasVisibles()
    for (const z of todas) z.dataset.foco = z === activa ? 'activo' : 'fondo'
    // Zoom contextual: solo cuando el dato activo costaría leerlo a distancia.
    if (pequeno(el)) activa.dataset.zoom = ''
    else delete activa.dataset.zoom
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
