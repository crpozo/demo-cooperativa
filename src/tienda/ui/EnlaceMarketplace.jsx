import { ShoppingBag } from 'lucide-react'
import { DESDE_PORTAL } from '../../ecosistema/datos/marketplace.js'
import { href } from '../../ecosistema/rutas.js'

/** Enlace contextual del portal hacia PoliMarket. */
const EnlaceMarketplace = ({ productoId, categoria, texto, className = '' }) => {
  const d = productoId ? DESDE_PORTAL[productoId] : null
  const cat = categoria ?? d?.categoria
  return (
    <a href={href('/marketplace', { categoria: cat, desde: productoId })} className={`inline-flex items-center gap-1.5 text-[15px] font-semibold text-tn underline-offset-4 hover:underline ${className}`} data-enlace-marketplace={cat ?? 'todo'}>
      <ShoppingBag size={15} className="shrink-0" aria-hidden />
      {texto ?? d?.texto ?? 'Explorar beneficios en PoliMarket'}
    </a>
  )
}
export default EnlaceMarketplace
