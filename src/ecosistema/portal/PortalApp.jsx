import { useEffect, useRef } from 'react'
import { useTienda } from '../../tienda/estado/TiendaContext.jsx'
import { producto } from '../../tienda/datos/catalogo.js'
import Catalogo from '../../tienda/ui/Catalogo.jsx'
import { ir } from '../rutas.js'
import AsistenteFlotante, { ConsultaWhatsApp } from '../AsistenteFlotante.jsx'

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
      <main>
        <Catalogo categoriaRuta={params.categoria} />
      </main>
      <ConsultaWhatsApp />
      <AsistenteFlotante />
    </div>
  )
}
