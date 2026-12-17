import { useEffect, useRef, useState } from 'react'
import { BriefcaseBusiness, ChartNoAxesCombined, Check, ChevronDown, Landmark, Maximize, Minimize, RotateCcw, Settings, ShoppingBag } from 'lucide-react'
import { ESPACIOS, href } from './rutas.js'

export const ICONOS = { portal: Landmark, marketplace: ShoppingBag, gestion: BriefcaseBusiness, gerencia: ChartNoAxesCombined }

const icono = 'grid h-8 w-8 shrink-0 place-items-center rounded-md text-white/70 transition-colors hover:bg-white/10 hover:text-white'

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

/** Selector compacto para pantallas pequeñas: muestra el espacio actual y despliega los cuatro. */
function MenuEspacios({ actual }) {
  const [abierto, setAbierto] = useState(false)
  const raiz = useRef(null)
  const e = ESPACIOS.find((x) => x.id === actual)
  const Icono = ICONOS[actual]
  useEffect(() => {
    if (!abierto) return
    const fuera = (ev) => !raiz.current?.contains(ev.target) && setAbierto(false)
    const tecla = (ev) => ev.key === 'Escape' && setAbierto(false)
    document.addEventListener('mousedown', fuera)
    document.addEventListener('keydown', tecla)
    return () => {
      document.removeEventListener('mousedown', fuera)
      document.removeEventListener('keydown', tecla)
    }
  }, [abierto])
  return (
    <div ref={raiz} className="relative min-w-0 md:hidden">
      <button type="button" onClick={() => setAbierto((v) => !v)} aria-expanded={abierto} aria-haspopup="menu" className="flex h-9 min-w-0 items-center gap-2 rounded-md px-2 text-[14.5px] font-semibold text-white hover:bg-white/10">
        <Icono size={16} strokeWidth={1.9} className="shrink-0 text-[#F4B400]" aria-hidden />
        <span className="truncate">{e.nombre}</span>
        <ChevronDown size={15} className={`shrink-0 text-white/60 transition-transform ${abierto ? 'rotate-180' : ''}`} aria-hidden />
      </button>
      {abierto && (
        <ul role="menu" className="eco-menu absolute left-0 top-11 z-[80] w-[272px] overflow-hidden rounded-lg border border-[#DCE3EA] bg-white py-1 text-ink shadow-[0_16px_40px_-20px_rgba(6,25,43,0.55)]">
          {ESPACIOS.map((x) => {
            const I = ICONOS[x.id]
            const on = x.id === actual
            return (
              <li key={x.id} role="none">
                <a role="menuitem" href={href(x.ruta)} onClick={() => setAbierto(false)} aria-current={on ? 'page' : undefined} className={`flex items-center gap-3 px-3 py-2.5 hover:bg-[#F1F5F9] ${on ? 'bg-[#F5F7FA]' : ''}`}>
                  <I size={17} strokeWidth={1.8} className="shrink-0 text-tn" aria-hidden />
                  <span className="min-w-0 flex-1">
                    <span className="block text-[15px] font-semibold">{x.nombre}</span>
                    <span className="block text-[12.5px] text-muted">{x.publico}</span>
                  </span>
                  {on && <Check size={15} className="text-tn" aria-hidden />}
                </a>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

/**
 * Barra global de la demostración: cambia entre los cuatro espacios del ecosistema y reúne los
 * controles de la demo (reiniciar, ajustes, pantalla completa). En producción no existiría:
 * un socio solo vería el portal y el marketplace.
 */
export default function EcosistemaBar({ espacio, fija, onReiniciar, onAjustes }) {
  const [completa, alternar] = usePantallaCompleta()
  const nav = useRef(null)
  // Flechas izquierda/derecha recorren los espacios, como un grupo de pestañas.
  const teclas = (ev) => {
    if (ev.key !== 'ArrowRight' && ev.key !== 'ArrowLeft') return
    const links = [...nav.current.querySelectorAll('a')]
    const i = links.indexOf(document.activeElement)
    if (i < 0) return
    ev.preventDefault()
    links[(i + (ev.key === 'ArrowRight' ? 1 : -1) + links.length) % links.length].focus()
  }

  return (
    <header className={`eco-bar z-[60] h-12 border-b border-black/20 bg-[#061A2C] text-white ${fija ? 'sticky top-0' : 'relative'}`} data-eco-bar>
      <div className="flex h-full items-center gap-2 pl-2 pr-2 sm:gap-3 sm:pl-3">
        <a href={href('/portal')} className="flex shrink-0 items-center gap-2.5 rounded-md pr-1" aria-label="Ecosistema Digital Politécnica · inicio">
          {/* Marca de la demo: cuatro espacios, uno resaltado. El logotipo institucional vive en cada espacio. */}
          <span className="grid h-7 w-7 shrink-0 grid-cols-2 gap-[3px] rounded-md bg-white/[0.08] p-[5px]" aria-hidden>
            <i className="rounded-[2px] bg-[#F4B400]" />
            <i className="rounded-[2px] bg-white/70" />
            <i className="rounded-[2px] bg-white/45" />
            <i className="rounded-[2px] bg-white/25" />
          </span>
          <span className="hidden leading-none lg:block">
            <span className="block font-manrope text-[14.5px] font-bold tracking-[-0.01em]">Ecosistema Digital</span>
            <span className="mt-0.5 block text-[11.5px] font-medium text-white/55">Cooperativa Politécnica</span>
          </span>
        </a>
        <span className="mx-1 hidden h-6 w-px bg-white/15 md:block" aria-hidden />

        <nav ref={nav} aria-label="Espacios de la demostración" onKeyDown={teclas} className="hidden h-full items-stretch md:flex">
          {ESPACIOS.map((x) => {
            const I = ICONOS[x.id]
            const on = x.id === espacio
            return (
              <a
                key={x.id}
                href={href(x.ruta)}
                aria-current={on ? 'page' : undefined}
                title={x.publico}
                data-espacio={x.id}
                className={`eco-tab group relative flex items-center gap-2 px-3 text-[14px] font-semibold transition-colors duration-150 xl:px-3.5 ${on ? 'text-white' : 'text-white/65 hover:text-white'}`}
              >
                <I size={16} strokeWidth={1.9} className={`shrink-0 transition-colors ${on ? 'text-[#F4B400]' : 'text-white/55 group-hover:text-white/85'}`} aria-hidden />
                <span className="whitespace-nowrap"><span className="lg:hidden">{x.corto}</span><span className="hidden lg:inline">{x.nombre}</span></span>
                <span className={`absolute inset-x-2.5 bottom-0 h-[2px] rounded-t-sm bg-[#F4B400] transition-transform duration-200 ${on ? 'scale-x-100' : 'scale-x-0'}`} aria-hidden />
              </a>
            )
          })}
        </nav>
        <MenuEspacios actual={espacio} />

        <span className="ml-auto" />
        <span className="hidden items-center gap-2 rounded-md border border-white/15 px-2.5 py-1 text-[12.5px] font-medium text-white/70 lg:inline-flex" title="Todos los datos son simulados. Los socios no verían Gestión interna ni Gerencia.">
          <span className="h-1.5 w-1.5 rounded-full bg-[#F4B400]" aria-hidden />
          <span className="2xl:hidden">Demo</span>
          <span className="hidden 2xl:inline">Entorno de demostración · datos simulados</span>
        </span>
        <button type="button" onClick={onReiniciar} className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md px-2 text-[13.5px] font-semibold text-white/75 transition-colors hover:bg-white/10 hover:text-white" title="Reiniciar demostración" data-restablecer>
          <RotateCcw size={15} aria-hidden />
          <span className="hidden xl:inline">Reiniciar</span>
          <span className="sr-only xl:hidden">Reiniciar demostración</span>
        </button>
        <button type="button" onClick={onAjustes} className={icono} aria-label="Ajustes de la demostración" title="Ajustes">
          <Settings size={16} aria-hidden />
        </button>
        <button type="button" onClick={alternar} className={`${icono} hidden sm:grid`} aria-label={completa ? 'Salir de pantalla completa' : 'Pantalla completa'} title={completa ? 'Salir de pantalla completa' : 'Pantalla completa'} data-pantalla-completa>
          {completa ? <Minimize size={16} aria-hidden /> : <Maximize size={16} aria-hidden />}
        </button>
      </div>
    </header>
  )
}
