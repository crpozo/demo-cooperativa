import { ExternalLink } from 'lucide-react'
import { Etiqueta } from '../../tienda/ui/base.jsx'
import { ALIADOS, AVISO_CONVENIOS, OFERTAS, ahorro, categoria } from '../datos/marketplace.js'
import { href } from '../rutas.js'

/**
 * Convenios: estructura base para administrar los aliados y ofertas de PoliMarket.
 * Lee los mismos datos simulados que muestra el marketplace.
 */
export default function Convenios() {
  const filas = ALIADOS.map((a) => {
    const os = OFERTAS.filter((o) => o.aliado === a.id)
    const desc = os.length ? Math.round((os.reduce((t, o) => t + ahorro(o) / o.precio, 0) / os.length) * 100) : 0
    return { ...a, ofertas: os.length, desc }
  })
  return (
    <div className="tienda mx-auto max-w-[1560px] px-4 py-5 sm:px-6" data-convenios>
      <div className="overflow-x-auto rounded-xl border border-[#DCE3EA] bg-white">
        <table className="w-full min-w-[860px] text-left text-[14.5px]">
          <thead className="bg-[#F1F5F9] text-[13px] text-muted">
            <tr>{['Aliado', 'Categoría', 'Ofertas publicadas', 'Beneficio promedio', 'Estado del convenio', 'Marketplace'].map((h) => <th key={h} className="px-4 py-2.5 font-semibold">{h}</th>)}</tr>
          </thead>
          <tbody>
            {filas.map((a) => (
              <tr key={a.id} className="border-t border-[#EEF2F5]" data-convenio={a.id}>
                <td className="px-4 py-2.5 font-semibold text-ink">{a.nombre}</td>
                <td className="px-4 py-2.5">{categoria(a.categoria).nombre}</td>
                <td className="num px-4 py-2.5">{a.ofertas}</td>
                <td className="num px-4 py-2.5">{a.desc ? `${a.desc} %` : '—'}</td>
                <td className="px-4 py-2.5"><Etiqueta tono="amarillo">Simulado</Etiqueta></td>
                <td className="px-4 py-2.5"><a href={href('/marketplace', { categoria: a.categoria })} className="inline-flex items-center gap-1 font-semibold text-tn hover:underline">Ver ofertas <ExternalLink size={13} aria-hidden /></a></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-4 text-[13px] text-muted">{AVISO_CONVENIOS}</p>
    </div>
  )
}
