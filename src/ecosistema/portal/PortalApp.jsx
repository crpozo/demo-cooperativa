import { useEffect, useRef, useState } from 'react'
import { ChevronDown, ShoppingBag, UserRound } from 'lucide-react'
import Logo from '../../components/Logo.jsx'
import * as E from '../../tienda/estado/estado.js'
import { useTienda } from '../../tienda/estado/TiendaContext.jsx'
import { CATEGORIAS, producto } from '../../tienda/datos/catalogo.js'
import { descargarSimulacion } from '../../tienda/pdfs.js'
import { Btn } from '../../tienda/ui/base.jsx'
import Catalogo from '../../tienda/ui/Catalogo.jsx'
import Movil from '../../tienda/ui/Movil.jsx'
import { href, ir } from '../rutas.js'
import AppSwitcher, { IndicadorDemo } from '../AppSwitcher.jsx'

/** Consulta por WhatsApp desde una ficha del catálogo, en el mismo teléfono de la demostración. */
function Consulta() {
  const { s, set, hacer } = useTienda()
  const id = s.ui.consulta
  const conv = id && s.convs[id]
  if (!conv) return null
  const cerrar = () => set((x) => ({ ...x, ui: { ...x.ui, consulta: null } }))
  const ultimo = conv.mensajes.at(-1)
  return (
    <div className="fixed inset-0 z-[80] grid place-items-center bg-tn-deep/55 p-4" onMouseDown={(e) => e.target === e.currentTarget && cerrar()} role="dialog" aria-label="Consulta por WhatsApp">
      <div className="flex flex-col items-center gap-3">
        <Movil
          alto="min(640px, calc(100dvh - 90px))"
          mensajes={conv.mensajes}
          botones={ultimo?.de === 'agente' ? ultimo.botones ?? [] : []}
          interactivo
          onBoton={(b) => hacer(E.enviar, id, { boton: b.id, texto: b.texto })}
          onTexto={(texto) => hacer(E.enviar, id, { texto })}
          onDoc={() => conv.sim && descargarSimulacion(conv.sim)}
        />
        <Btn variante="oscuro" tam="sm" onClick={cerrar}>Cerrar</Btn>
      </div>
    </div>
  )
}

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
 * Cabecera del sitio web de la Cooperativa: selector de aplicaciones, logotipo y navegación del
 * socio en una sola fila, sin herramientas internas.
 */
function Cabecera({ categoria }) {
  return (
    <header className="sticky top-0 z-40 bg-tn-deep text-white" data-portal-cabecera>
      <div className="mx-auto flex h-[68px] max-w-[1440px] items-center gap-2 px-3 sm:gap-3 sm:px-6">
        <AppSwitcher tono="oscuro" />
        <span className="h-7 w-px shrink-0 bg-white/20" aria-hidden />
        <a href={href('/portal')} className="ml-1 shrink-0" aria-label="Cooperativa Politécnica · inicio del portal">
          <span className="hidden sm:block"><Logo /></span>
          <span className="sm:hidden"><Logo compact /></span>
        </a>
        <nav aria-label="Productos" className="ml-4 hidden h-full min-w-0 items-stretch xl:flex">
          {CATEGORIAS.map((c) => (
            <a key={c.id} href={href('/portal', { categoria: c.id })} aria-current={categoria === c.id ? 'true' : undefined} className={`flex items-center whitespace-nowrap border-b-[3px] px-3 pt-[3px] text-[15px] font-semibold transition-colors ${categoria === c.id ? 'border-ty text-white' : 'border-transparent text-white/80 hover:text-white'}`}>
              {c.nombre}
            </a>
          ))}
        </nav>
        <Productos categoria={categoria} />
        <span className="ml-auto" />
        <IndicadorDemo tono="oscuro" className="hidden lg:inline-flex" />
        <a href={href('/marketplace')} className="inline-flex h-10 shrink-0 items-center gap-2 rounded-lg px-3 text-[15px] font-semibold text-white hover:bg-white/10" data-ir-marketplace>
          <ShoppingBag size={17} className="text-ty" aria-hidden /> <span className="hidden sm:inline">PoliMarket</span>
        </a>
        <span className="hidden h-10 shrink-0 items-center gap-2 rounded-lg border border-white/30 px-3 text-[14.5px] font-semibold text-white/90 sm:inline-flex" title="La banca en línea no forma parte de esta demostración">
          <UserRound size={16} aria-hidden /> Banca en línea
        </span>
      </div>
    </header>
  )
}

/**
 * Portal financiero: la página comercial de la Cooperativa con su catálogo de productos.
 * La ficha abierta y la categoría viven en la ruta (`#/portal?producto=…`), así que se pueden
 * enlazar desde otros espacios y responden a atrás/adelante.
 */
export default function PortalApp({ ruta }) {
  const { s, set } = useTienda()
  const params = ruta.params
  const productoRuta = params.producto && producto(params.producto) ? params.producto : null
  const previo = useRef(s.ui.productoId ?? null)

  // Ruta → estado.
  useEffect(() => {
    if ((s.ui.productoId ?? null) !== productoRuta) set((x) => ({ ...x, ui: { ...x.ui, productoId: productoRuta } }))
  }, [productoRuta]) // eslint-disable-line react-hooks/exhaustive-deps
  // Estado → ruta (abrir o cerrar una ficha desde el catálogo).
  // Solo reacciona a cambios reales del estado (no al montaje ni a la doble ejecución de StrictMode).
  useEffect(() => {
    const id = s.ui.productoId ?? null
    if (id === previo.current) return
    previo.current = id
    if (id !== productoRuta) ir('/portal', id ? { producto: id } : { categoria: params.categoria })
  }, [s.ui.productoId]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="tienda min-h-screen" style={{ '--chrome': '68px' }} data-espacio-portal>
      <Cabecera categoria={params.categoria} />
      <main>
        <Catalogo categoriaRuta={params.categoria} />
      </main>
      <Consulta />
    </div>
  )
}
