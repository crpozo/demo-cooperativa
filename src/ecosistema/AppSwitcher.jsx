import { createContext, useCallback, useContext, useEffect, useId, useRef, useState } from 'react'
import { BriefcaseBusiness, Calculator, ChartNoAxesCombined, Check, Grip, Landmark, Maximize, Minimize, RotateCcw, Settings, ShoppingBag } from 'lucide-react'
import { href, useRuta } from './rutas.js'

/** Controles de la demostración que comparten todos los selectores (los provee App). */
export const ControlesDemo = createContext({ reiniciar: () => {}, ajustes: () => {} })

export const APPS = [
  { id: 'portal', nombre: 'Portal financiero', texto: 'Productos y servicios financieros.', ruta: '/portal', icono: Landmark },
  { id: 'marketplace', nombre: 'PoliMarket', texto: 'Beneficios exclusivos para socios.', ruta: '/marketplace', icono: ShoppingBag },
  { id: 'gestion', nombre: 'Gestión interna', texto: 'Operaciones y gestión comercial.', ruta: '/gestion', icono: BriefcaseBusiness },
  { id: 'gerencia', nombre: 'Gerencia', texto: 'Indicadores y análisis ejecutivo.', ruta: '/gerencia', icono: ChartNoAxesCombined },
]

const AVISO = 'Entorno de demostración · Datos simulados'
const EVENTO = 'eco:selector'
const esMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform)

/** Ctrl + K / Cmd + K abre el selector visible. Se registra una sola vez desde App. */
export function useAtajoSelector() {
  useEffect(() => {
    const f = (e) => {
      if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        window.dispatchEvent(new Event(EVENTO))
      }
    }
    window.addEventListener('keydown', f)
    return () => window.removeEventListener('keydown', f)
  }, [])
}

function usePantallaCompleta() {
  const [completa, setCompleta] = useState(!!document.fullscreenElement)
  useEffect(() => {
    const f = () => setCompleta(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', f)
    return () => document.removeEventListener('fullscreenchange', f)
  }, [])
  const alternar = () => (document.fullscreenElement ? document.exitFullscreen?.() : document.documentElement.requestFullscreen?.().catch(() => {}))
  return [completa, alternar]
}

/** Etiqueta discreta «Demo» para los encabezados. */
export function IndicadorDemo({ tono = 'claro', className = '' }) {
  return (
    <span
      title={AVISO}
      aria-label={AVISO}
      className={`inline-flex h-[22px] shrink-0 cursor-default items-center gap-1.5 rounded-[5px] border px-1.5 text-[11.5px] font-semibold uppercase tracking-[0.06em] ${tono === 'oscuro' ? 'border-white/20 text-white/70' : 'border-[#D5DCE4] text-[#5B6B79]'} ${className}`}
      data-indicador-demo
    >
      <span className="h-1.5 w-1.5 rounded-full bg-[#E0A81B]" aria-hidden />
      Demo
    </span>
  )
}

const TONOS = {
  oscuro: 'text-white/80 hover:bg-white/10 hover:text-white focus-visible:outline-white aria-expanded:bg-white/15 aria-expanded:text-white',
  claro: 'text-[#3D5468] hover:bg-[#EEF2F6] hover:text-ink aria-expanded:bg-[#E4EAF0] aria-expanded:text-ink',
}

/**
 * Selector de aplicaciones del Ecosistema Digital: botón de nueve puntos que abre un panel con las
 * cuatro aplicaciones y los controles de la demostración. Se integra en el encabezado de cada app.
 * `alinear`: lado del botón hacia el que se abre el panel.
 */
export default function AppSwitcher({ tono = 'claro', alinear = 'izquierda', className = '' }) {
  const { espacio } = useRuta()
  const { reiniciar, ajustes } = useContext(ControlesDemo)
  const [abierto, setAbierto] = useState(false)
  const [completa, alternarCompleta] = usePantallaCompleta()
  const boton = useRef(null)
  const panel = useRef(null)
  const id = useId()

  const cerrar = useCallback((devolverFoco = true) => {
    setAbierto(false)
    if (devolverFoco) boton.current?.focus()
  }, [])

  // Atajo de teclado: solo responde el selector que está a la vista.
  useEffect(() => {
    const f = () => {
      if (boton.current?.offsetParent !== null) setAbierto((v) => !v)
    }
    window.addEventListener(EVENTO, f)
    return () => window.removeEventListener(EVENTO, f)
  }, [])

  useEffect(() => {
    if (!abierto) return
    // Foco inicial en la aplicación actual.
    requestAnimationFrame(() => (panel.current?.querySelector('[aria-current="page"]') ?? panel.current?.querySelector('a,button'))?.focus())
    const fuera = (e) => !panel.current?.contains(e.target) && !boton.current?.contains(e.target) && cerrar(false)
    const tecla = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        cerrar()
      }
    }
    document.addEventListener('mousedown', fuera)
    document.addEventListener('keydown', tecla, true)
    return () => {
      document.removeEventListener('mousedown', fuera)
      document.removeEventListener('keydown', tecla, true)
    }
  }, [abierto, cerrar])

  // Flechas: recorren la cuadrícula de 2 × 2.
  const flechas = (e) => {
    const apps = [...panel.current.querySelectorAll('[data-app]')]
    const i = apps.indexOf(document.activeElement)
    if (i < 0) return
    const paso = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 2, ArrowUp: -2 }[e.key]
    if (!paso) return
    e.preventDefault()
    apps[(i + paso + apps.length) % apps.length].focus()
  }
  // Tab y Mayús + Tab no salen del panel mientras está abierto.
  const atrapar = (e) => {
    if (e.key !== 'Tab') return
    const xs = [...panel.current.querySelectorAll('a,button')]
    if (e.shiftKey && document.activeElement === xs[0]) {
      e.preventDefault()
      xs.at(-1).focus()
    } else if (!e.shiftKey && document.activeElement === xs.at(-1)) {
      e.preventDefault()
      xs[0].focus()
    }
  }
  const accion = (fn) => () => {
    cerrar(false)
    fn()
  }

  return (
    <div className={`relative shrink-0 ${className}`}>
      <button
        ref={boton}
        type="button"
        onClick={() => setAbierto((v) => !v)}
        aria-haspopup="dialog"
        aria-expanded={abierto}
        aria-controls={abierto ? id : undefined}
        aria-label="Cambiar aplicación"
        aria-keyshortcuts="Control+K Meta+K"
        className={`group/sw peer grid h-10 w-10 place-items-center rounded-lg transition-colors duration-150 active:scale-[0.96] ${TONOS[tono]}`}
        data-app-switcher
      >
        <Grip size={21} strokeWidth={2.1} aria-hidden />
      </button>
      {!abierto && (
        <span role="tooltip" className="pointer-events-none absolute left-1/2 top-[calc(100%+6px)] z-[95] -translate-x-1/2 whitespace-nowrap rounded-md bg-[#0B1B2B] px-2 py-1 text-[12.5px] font-medium text-white opacity-0 transition-opacity delay-0 peer-hover:opacity-100 peer-hover:delay-500 peer-focus-visible:opacity-100" aria-hidden>
          Cambiar aplicación <span className="ml-1 text-white/55">{esMac ? '⌘K' : 'Ctrl K'}</span>
        </span>
      )}

      {abierto && (
        <div
          ref={panel}
          id={id}
          role="dialog"
          aria-label="Aplicaciones del Ecosistema Digital"
          onKeyDown={(e) => {
            flechas(e)
            atrapar(e)
          }}
          className={`eco-pop absolute top-[calc(100%+8px)] z-[95] w-[364px] max-w-[calc(100vw-16px)] overflow-hidden rounded-xl border border-[#D9E0E7] bg-white text-ink shadow-[0_18px_44px_-18px_rgba(6,25,43,0.45),0_2px_6px_-2px_rgba(6,25,43,0.12)] ${alinear === 'derecha' ? 'right-0' : 'left-0'}`}
          data-app-switcher-panel
        >
          <div className="px-4 pb-3 pt-3.5">
            <p className="font-manrope text-[15.5px] font-bold leading-tight tracking-[-0.01em] text-ink">Ecosistema Digital</p>
            <p className="text-[13px] text-muted">Cooperativa Politécnica</p>
          </div>
          <ul className="grid grid-cols-2 gap-1.5 px-2.5 pb-2.5">
            {APPS.map((a) => {
              const on = a.id === espacio
              return (
                <li key={a.id}>
                  <a
                    href={href(a.ruta)}
                    onClick={() => cerrar(false)}
                    aria-current={on ? 'page' : undefined}
                    data-app={a.id}
                    className={`group relative flex h-full flex-col gap-2 rounded-lg border p-3 outline-none transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-brand ${on ? 'border-[#BFD3E6] bg-[#F1F6FB]' : 'border-transparent hover:bg-[#F4F6F9]'}`}
                  >
                    <span className={`grid h-9 w-9 place-items-center rounded-lg transition-colors ${on ? 'bg-brand text-white' : 'bg-[#EAEFF4] text-brand group-hover:bg-[#E0E8F0]'}`}>
                      <a.icono size={18} strokeWidth={1.9} aria-hidden />
                    </span>
                    <span>
                      <span className="flex items-center gap-1 text-[14.5px] font-semibold leading-tight text-ink">
                        {a.nombre}
                        {on && <Check size={14} strokeWidth={2.4} className="text-brand" aria-label="(actual)" />}
                      </span>
                      <span className="mt-0.5 block text-[12.5px] leading-snug text-muted">{a.texto}</span>
                    </span>
                  </a>
                </li>
              )
            })}
          </ul>
          <div className="border-t border-[#E6EBF0] px-2.5 py-2">
            <p className="px-2 pb-1 pt-1 text-[11.5px] font-semibold uppercase tracking-[0.06em] text-muted">Herramientas de demostración</p>
            <a href={href('/gerencia/impacto')} onClick={() => cerrar(false)} className="flex h-9 w-full items-center gap-2.5 rounded-md px-2 text-[14px] font-medium text-ink outline-none transition-colors hover:bg-[#F4F6F9] focus-visible:bg-[#F4F6F9] focus-visible:ring-2 focus-visible:ring-brand" data-herramienta="impacto">
              <Calculator size={16} className="text-muted" aria-hidden /> Impacto estimado de la automatización
            </a>
          </div>
          <div className="border-t border-[#E6EBF0] px-2.5 py-2">
            <p className="flex items-center gap-2 px-2 pb-1.5 pt-1 text-[12.5px] text-muted">
              <span className="h-1.5 w-1.5 rounded-full bg-[#E0A81B]" aria-hidden /> {AVISO}
            </p>
            {[
              { nombre: 'Reiniciar demostración', icono: RotateCcw, fn: reiniciar, data: 'restablecer' },
              { nombre: 'Configuración', icono: Settings, fn: ajustes, data: 'ajustes' },
              { nombre: completa ? 'Salir de pantalla completa' : 'Pantalla completa', icono: completa ? Minimize : Maximize, fn: alternarCompleta, data: 'pantalla-completa' },
            ].map((x) => (
              <button key={x.data} type="button" onClick={accion(x.fn)} className="flex h-9 w-full items-center gap-2.5 rounded-md px-2 text-left text-[14px] font-medium text-ink outline-none transition-colors hover:bg-[#F4F6F9] focus-visible:bg-[#F4F6F9] focus-visible:ring-2 focus-visible:ring-brand" data-control={x.data}>
                <x.icono size={16} className="text-muted" aria-hidden /> {x.nombre}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
