import { useEffect, useState } from 'react'
import { ChevronRight, FastForward, SkipForward } from 'lucide-react'
import { useAgentShell } from '../agent/AgentContext.jsx'
import { FLUJOS } from '../agent/orquesta.js'

const visible = (target) => [...document.querySelectorAll(`[data-agent="${target}"]`)].find((el) => el.offsetParent !== null)
const zonasVisibles = () => [...document.querySelectorAll('[data-zona]')].filter((el) => el.offsetParent !== null)
const limpiar = () => document.querySelectorAll('[data-foco]').forEach((el) => delete el.dataset.foco)

/**
 * Sistema de foco de la presentación. Se monta una sola vez y sirve a todas las demos:
 *
 * - Foco y zoom: la zona (`data-zona="Nombre"`) que contiene el destino del cursor se realza y
 *   las demás se atenúan. No hay que tocar las coreografías: se deduce del cursor.
 * - Traslado de datos: `a.transfer(origen, destino)` une el dato del documento con su campo.
 * - Narración: una frase con la acción en curso y la aplicación donde trabaja el agente.
 *
 * Todo se limpia al pausar, reiniciar, terminar o cambiar de módulo.
 */
export default function Foco({ fondo = 0 }) {
  const { cursor, traslado, states, controles, saltar, pausado } = useAgentShell()
  const [zona, setZona] = useState(null) // { activa, todas }

  useEffect(() => {
    const el = cursor && visible(cursor.target)
    const activa = el ? (el.closest('[data-zona]') ?? el.querySelector('[data-zona]')) : null
    if (!activa) {
      limpiar()
      setZona(null)
      return
    }
    const todas = zonasVisibles()
    for (const z of todas) z.dataset.foco = z === activa ? 'activo' : 'fondo'
    setZona({ activa: activa.dataset.zona, todas: [...new Set(todas.map((z) => z.dataset.zona))] })
  }, [cursor?.demo, cursor?.target])
  useEffect(() => limpiar, [])

  // La demo en pantalla es la que tiene su cabecera visible.
  const demo = [...document.querySelectorAll('[data-demo]')].find((el) => el.offsetParent !== null)?.dataset.demo
  const st = demo ? states[demo] : null
  const corriendo = st?.phase === 'running'
  const enPausa = st?.phase === 'paused'

  return (
    <>
      <Traslado t={traslado} />
      {(corriendo || enPausa) && st.status && (
        <div className="pointer-events-none fixed inset-x-0 z-[58] flex justify-center px-4" style={{ bottom: fondo + 14 }} data-foco-narracion>
          <div className="pointer-events-auto flex max-w-[860px] items-center gap-3 rounded-xl bg-brand-dark py-2.5 pl-4 pr-2.5 text-white shadow-[0_12px_32px_-12px_rgba(10,47,78,0.6)]">
            {corriendo && zona && zona.todas.length > 1 && (
              <ol className="hidden shrink-0 items-center gap-1 md:flex" aria-label="Aplicación en uso">
                {zona.todas.map((z, i) => (
                  <li key={z} className="flex items-center gap-1">
                    {i > 0 && <ChevronRight size={13} className="text-white/35" aria-hidden />}
                    <span
                      className={`whitespace-nowrap rounded-md px-2 py-1 text-[13px] font-medium transition-colors duration-200 ${z === zona.activa ? 'bg-accent text-brand-dark' : 'text-white/55'}`}
                      aria-current={z === zona.activa || undefined}
                    >
                      {z}
                    </span>
                  </li>
                ))}
              </ol>
            )}
            <p className="min-w-0 py-0.5 text-[16px] font-medium leading-snug" aria-hidden>
              {enPausa ? `Paso ${st.stage} listo. ` : ''}
              {st.status === 'Paso completado.' && enPausa ? (FLUJOS[demo]?.etapas[st.stage - 1]?.resultado ?? '') : st.status}
              {pausado && corriendo ? ' (en pausa)' : ''}
            </p>
            {corriendo && st.repetitivo && (
              <button type="button" onClick={() => saltar(demo)} className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg bg-white/10 px-3 text-[14px] font-medium text-white transition-colors hover:bg-white/20" title="Completa de una vez los datos repetitivos (S)">
                <FastForward size={15} aria-hidden /> Saltar repetición
              </button>
            )}
            {enPausa && (
              <button type="button" onClick={() => controles.current[demo]?.next()} className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg bg-accent px-3 text-[14px] font-semibold text-brand-dark transition-colors hover:bg-[#f0bb33]">
                <SkipForward size={15} aria-hidden /> Siguiente
              </button>
            )}
          </div>
        </div>
      )}
    </>
  )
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
