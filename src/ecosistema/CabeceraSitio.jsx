import { useEffect, useRef, useState } from 'react'
import { ChevronDown, ShoppingBag, UserRound } from 'lucide-react'
import Logo from '../components/Logo.jsx'
import { CATEGORIAS } from '../tienda/datos/catalogo.js'
import { href } from './rutas.js'
import AppSwitcher, { IndicadorDemo } from './AppSwitcher.jsx'

/** Desplegable «Productos» cuando no caben las seis categorías en la cabecera. */
function Productos({ categoria }) {
  const [abierto, setAbierto] = useState(false)
  const raiz = useRef(null)
  useEffect(() => {
    if (!abierto) return
    const fuera = (e) => !raiz.current?.contains(e.target) && setAbierto(false)
    const tecla = (e) => e.key === 'Escape' && setAbierto(false)
    document.addEventListener('mousedown', fuera)
    document.addEventListener('keydown', tecla)
    return () => {
      document.removeEventListener('mousedown', fuera)
      document.removeEventListener('keydown', tecla)
    }
  }, [abierto])
  return (
    <div ref={raiz} className="relative xl:hidden">
      <button type="button" onClick={() => setAbierto((v) => !v)} aria-expanded={abierto} aria-haspopup="true" className="inline-flex h-10 items-center gap-1.5 rounded-lg px-3 text-[15px] font-semibold text-white/90 hover:bg-white/10">
        Productos <ChevronDown size={16} className={`transition-transform ${abierto ? 'rotate-180' : ''}`} aria-hidden />
      </button>
      {abierto && (
        <ul className="eco-pop absolute left-0 top-[calc(100%+8px)] z-50 w-[240px] rounded-xl border border-[#DCE3EA] bg-white py-1.5 text-ink shadow-[0_16px_40px_-20px_rgba(6,25,43,0.5)]">
          {CATEGORIAS.map((c) => (
            <li key={c.id}>
              <a href={href('/portal', { categoria: c.id })} onClick={() => setAbierto(false)} aria-current={categoria === c.id ? 'true' : undefined} className={`block px-4 py-2 text-[15px] hover:bg-[#F1F5F9] ${categoria === c.id ? 'font-semibold text-tn' : ''}`}>
                {c.nombre}
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

/**
 * Menú superior único del ecosistema. App lo dibuja una sola vez para los cuatro espacios, así el
 * selector, el logotipo y los enlaces no cambian de lugar al pasar de uno a otro. Lo propio de cada
 * espacio (buscador, vistas, periodo) va en su segunda barra, justo debajo.
 */
export default function CabeceraSitio({ ruta }) {
  const categoria = ruta.espacio === 'portal' ? ruta.params.categoria : undefined
  const mk = ruta.espacio === 'marketplace'
  return (
    <header className="sticky top-0 z-50 bg-tn-deep text-white" data-cabecera-sitio data-no-imprimir>
      <div className="mx-auto flex h-[68px] max-w-[1440px] items-center gap-2 px-3 sm:gap-3 sm:px-6">
        <AppSwitcher tono="oscuro" />
        <span className="h-7 w-px shrink-0 bg-white/20" aria-hidden />
        <a href={href('/portal')} className="ml-1 shrink-0" aria-label="Cooperativa Politécnica · inicio del portal">
          <span className="hidden sm:block"><Logo /></span>
          <span className="sm:hidden"><Logo compact /></span>
        </a>
        <nav aria-label="Productos" className="ml-4 hidden h-full min-w-0 items-stretch xl:flex">
          {CATEGORIAS.map((c) => (
            <a key={c.id} href={href('/portal', { categoria: c.id })} aria-current={categoria === c.id ? 'true' : undefined} className={`flex items-center whitespace-nowrap border-b-[3px] px-2.5 pt-[3px] min-[1360px]:px-3 text-[15px] font-semibold transition-colors ${categoria === c.id ? 'border-ty text-white' : 'border-transparent text-white/80 hover:text-white'}`}>
              {c.nombre}
            </a>
          ))}
        </nav>
        <Productos categoria={categoria} />
        <span className="ml-auto" />
        <IndicadorDemo tono="oscuro" className="hidden lg:inline-flex" />
        <a href={href('/marketplace')} className={`inline-flex h-10 shrink-0 items-center gap-2 rounded-lg px-3 text-[15px] font-semibold text-white hover:bg-white/10 ${mk ? 'bg-white/10' : ''}`} aria-current={mk ? 'true' : undefined} data-ir-marketplace>
          <ShoppingBag size={17} className="text-ty" aria-hidden /> <span className="hidden sm:inline">PoliMarket</span>
        </a>
        <span className="hidden h-10 shrink-0 items-center gap-2 rounded-lg border border-white/30 px-3 text-[14.5px] font-semibold text-white/90 sm:inline-flex" title="La banca en línea no forma parte de esta demostración">
          <UserRound size={16} aria-hidden /> Banca en línea
        </span>
      </div>
    </header>
  )
}
