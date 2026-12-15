import { useCallback, useEffect, useState } from 'react'
import { ChevronLeft, ChevronRight, FastForward, Footprints, Gauge, LayoutGrid, Maximize, Minimize, Pause, Play, RotateCcw, SkipForward, X } from 'lucide-react'
import { useAgentShell } from '../agent/AgentContext.jsx'

const boton = 'inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-lg px-3 text-[14.5px] font-medium text-white/85 transition-colors hover:bg-white/10 hover:text-white disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:bg-transparent'

/**
 * Barra del modo presentación: cambia de experiencia, inicia, pausa, continúa y reinicia la demo en curso.
 * Teclado: ← → cambian de experiencia · Espacio inicia, pausa o continúa · R reinicia · F pantalla completa · Esc vuelve al inicio.
 */
export default function PresentationBar({ titulo, indice, total, demo, onPrev, onNext, onHub, onExit, bloqueado }) {
  const { states, controles, pausado, setPausado, velocidad, setVelocidad, guiado, toggleGuiado, saltar } = useAgentShell()
  const repetitivo = Boolean(demo && states[demo]?.repetitivo && states[demo]?.phase === 'running')
  const ritmo = useCallback(() => setVelocidad((v) => (v === 'rapida' ? 'normal' : 'rapida')), [setVelocidad])
  const [completa, setCompleta] = useState(Boolean(document.fullscreenElement))
  const fase = demo ? (states[demo]?.phase ?? 'idle') : null
  const ctl = () => (demo ? controles.current[demo] : null)

  const principal = useCallback(() => {
    if (!fase || fase === 'awaiting') return
    if (fase === 'running') return setPausado((p) => !p)
    setPausado(false)
    if (fase === 'paused') ctl()?.next()
    else ctl()?.play()
  }, [fase, demo]) // eslint-disable-line react-hooks/exhaustive-deps
  const reiniciar = useCallback(() => {
    if (!demo) return
    setPausado(false)
    ctl()?.play()
  }, [demo]) // eslint-disable-line react-hooks/exhaustive-deps
  const pantalla = useCallback(() => {
    if (document.fullscreenElement) document.exitFullscreen?.()
    else document.documentElement.requestFullscreen?.().catch(() => {})
  }, [])

  useEffect(() => {
    const cambio = () => setCompleta(Boolean(document.fullscreenElement))
    document.addEventListener('fullscreenchange', cambio)
    return () => document.removeEventListener('fullscreenchange', cambio)
  }, [])

  useEffect(() => {
    const tecla = (e) => {
      if (bloqueado || e.ctrlKey || e.metaKey || e.altKey) return
      const t = e.target
      const escribiendo = t instanceof HTMLElement && (t.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName))
      if (escribiendo) return
      const enControl = t instanceof HTMLElement && ['BUTTON', 'A'].includes(t.tagName)
      const k = e.key
      if (k === 'ArrowRight' || k === 'PageDown') onNext()
      else if (k === 'ArrowLeft' || k === 'PageUp') onPrev()
      else if (k === ' ' && !enControl) principal()
      else if (k === 'r' || k === 'R') reiniciar()
      else if (k === 'f' || k === 'F') pantalla()
      else if (k === 'v' || k === 'V') ritmo()
      else if (k === 'p' || k === 'P') toggleGuiado()
      else if ((k === 's' || k === 'S') && demo) saltar(demo)
      else if (k === 'Escape') onHub()
      else return
      e.preventDefault()
    }
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  }, [bloqueado, onNext, onPrev, onHub, principal, reiniciar, pantalla, ritmo, toggleGuiado, saltar, demo])

  const accion =
    fase === 'running'
      ? pausado
        ? { label: 'Reanudar', icon: Play }
        : { label: 'Pausar', icon: Pause }
      : fase === 'paused'
        ? { label: 'Siguiente paso', icon: SkipForward }
        : fase === 'awaiting'
          ? { label: 'Esperando su decisión', icon: Pause, off: true }
          : fase === 'done'
            ? { label: 'Repetir', icon: RotateCcw }
            : { label: 'Iniciar', icon: Play }

  return (
    <div role="toolbar" aria-label="Controles de la presentación" className="fixed inset-x-0 bottom-0 z-[60] flex h-[60px] items-center gap-2 border-t border-white/10 bg-brand-dark px-3 sm:px-5">
      <button type="button" onClick={onHub} className={boton} title="Volver al inicio (Esc)">
        <LayoutGrid size={17} strokeWidth={1.75} aria-hidden />
        <span className="hidden md:inline">Inicio</span>
      </button>
      <span className="h-5 w-px bg-white/15" aria-hidden />
      <p className="min-w-0 truncate px-1 text-[15px] text-white">
        {indice >= 0 && (
          <span className="num mr-2 text-white/55">
            {indice + 1} de {total}
          </span>
        )}
        <span className="font-semibold">{titulo}</span>
      </p>

      <div className="ml-auto flex items-center gap-1">
        <button type="button" onClick={onPrev} className={boton} title="Experiencia anterior (←)" aria-label="Experiencia anterior">
          <ChevronLeft size={18} aria-hidden />
          <span className="hidden lg:inline">Anterior</span>
        </button>
        {demo ? (
          <>
            <button
              type="button"
              onClick={principal}
              disabled={accion.off}
              title="Espacio"
              className="inline-flex h-10 min-w-[168px] shrink-0 items-center justify-center gap-2 rounded-lg bg-accent px-4 text-[15px] font-semibold text-brand-dark transition-colors hover:bg-[#f0bb33] disabled:cursor-default disabled:bg-white/15 disabled:text-white/70"
            >
              <accion.icon size={16} aria-hidden />
              {accion.label}
            </button>
            <button type="button" onClick={reiniciar} disabled={fase === 'idle'} className={boton} title="Reiniciar (R)" aria-label="Reiniciar">
              <RotateCcw size={16} aria-hidden />
              <span className="hidden lg:inline">Reiniciar</span>
            </button>
            <button type="button" onClick={() => saltar(demo)} disabled={!repetitivo} className={boton} title="Saltar las acciones repetitivas (S)" aria-label="Saltar las acciones repetitivas">
              <FastForward size={16} aria-hidden />
            </button>
            <button type="button" onClick={ritmo} aria-pressed={velocidad === 'rapida'} className={`${boton} ${velocidad === 'rapida' ? 'bg-white/15 text-white' : ''}`} title="Cambiar el ritmo: normal o rápido (V)">
              <Gauge size={16} aria-hidden />
              <span className="hidden xl:inline">{velocidad === 'rapida' ? 'Rápido' : 'Normal'}</span>
            </button>
            <button type="button" onClick={toggleGuiado} aria-pressed={guiado} className={`${boton} ${guiado ? 'bg-white/15 text-white' : ''}`} title="Detenerse al terminar cada paso (P)" aria-label="Paso a paso">
              <Footprints size={16} aria-hidden />
              <span className="hidden xl:inline">Paso a paso</span>
            </button>
          </>
        ) : (
          <span className="px-3 text-[14px] text-white/60">Se controla desde la pantalla</span>
        )}
        <button type="button" onClick={onNext} className={boton} title="Experiencia siguiente (→)" aria-label="Experiencia siguiente">
          <span className="hidden lg:inline">Siguiente</span>
          <ChevronRight size={18} aria-hidden />
        </button>
        <span className="mx-1 h-5 w-px bg-white/15" aria-hidden />
        <button type="button" onClick={pantalla} className={boton} title="Pantalla completa (F)" aria-label={completa ? 'Salir de pantalla completa' : 'Pantalla completa'}>
          {completa ? <Minimize size={17} aria-hidden /> : <Maximize size={17} aria-hidden />}
        </button>
        <button type="button" onClick={onExit} className={boton} title="Salir del modo presentación" aria-label="Salir del modo presentación">
          <X size={18} aria-hidden />
        </button>
      </div>
    </div>
  )
}
