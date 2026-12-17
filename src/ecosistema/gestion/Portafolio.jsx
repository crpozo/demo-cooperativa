import { useMemo, useState } from 'react'
import { ExternalLink } from 'lucide-react'
import { PRODUCTOS } from '../../tienda/datos/catalogo.js'
import { VIGENCIA } from '../../tienda/datos/tasas.js'
import { useTienda } from '../../tienda/estado/TiendaContext.jsx'
import { Etiqueta, Segmento } from '../../tienda/ui/base.jsx'
import { bandeja } from '../datos/solicitudes.js'
import { href } from '../rutas.js'

const GRUPOS = [
  { id: 'creditos', nombre: 'Créditos' },
  { id: 'ahorros', nombre: 'Ahorros' },
  { id: 'inversiones', nombre: 'Inversiones' },
]
/** Producto del catálogo ↔ nombre con que llega en la bandeja de solicitudes. */
const EN_BANDEJA = { 'cred-vehicular': 'Crédito vehicular', 'cred-consumo': 'Crédito de consumo', 'cred-inmobiliario': 'Crédito de vivienda', 'micro-minorista': 'Microcrédito' }
const DISPONIBLE = { comercial: ['Comercial', 'verde'], cotizacion: ['Por cotización', 'amarillo'] }

/**
 * Portafolio: administración de los productos propios de la Cooperativa. A diferencia del
 * catálogo público, muestra estado de publicación, canales, campañas y solicitudes en trámite.
 */
export default function Portafolio() {
  const { s } = useTienda()
  const [grupo, setGrupo] = useState('creditos')
  const solicitudes = useMemo(() => bandeja(s), [s.demo])
  const filas = PRODUCTOS.filter((p) => p.tipo === 'propio' && p.categoria === grupo && !p.secundario)
  const campanas = (id) => s.campanas.filter((c) => c.productoId === id).length
  const enTramite = (id) => (EN_BANDEJA[id] ? solicitudes.filter((x) => x.producto === EN_BANDEJA[id]).length : null)

  return (
    <div className="tienda mx-auto max-w-[1560px] px-4 py-5 sm:px-6" data-portafolio>
      <div className="flex flex-wrap items-center gap-3">
        <Segmento opciones={GRUPOS} valor={grupo} onChange={setGrupo} />
        <span className="ml-auto text-[13.5px] text-muted">Tarifario de referencia vigente desde {VIGENCIA.periodo}</span>
      </div>
      <div className="mt-4 overflow-x-auto rounded-xl border border-[#DCE3EA] bg-white">
        <table className="w-full min-w-[980px] text-left text-[14.5px]">
          <thead className="bg-[#F1F5F9] text-[13px] text-muted">
            <tr>{['Producto', 'Tasa de referencia', 'Disponibilidad', 'Simulador', 'Asesoría', 'Campañas', 'Solicitudes en trámite', 'Portal'].map((h) => <th key={h} className="px-4 py-2.5 font-semibold">{h}</th>)}</tr>
          </thead>
          <tbody>
            {filas.map((p) => {
              const d = DISPONIBLE[p.disponibilidad]
              const n = enTramite(p.id)
              return (
                <tr key={p.id} className="border-t border-[#EEF2F5]" data-portafolio-producto={p.id}>
                  <td className="px-4 py-2.5"><span className="block font-semibold text-ink">{p.nombre}</span><span className="block text-[12.5px] text-muted">{p.familia ?? p.id}</span></td>
                  <td className="num px-4 py-2.5">{p.tasaTexto ?? '—'}</td>
                  <td className="px-4 py-2.5">{d ? <Etiqueta tono={d[1]}>{d[0]}</Etiqueta> : <Etiqueta>Informativo</Etiqueta>}</td>
                  <td className="px-4 py-2.5">{p.sim ? 'Sí' : '—'}</td>
                  <td className="px-4 py-2.5">{p.asesor ? 'Sí' : '—'}</td>
                  <td className="num px-4 py-2.5">{campanas(p.id) || '—'}</td>
                  <td className="num px-4 py-2.5">{n == null ? '—' : <a href={href('/gestion/solicitudes')} className="font-semibold text-tn hover:underline">{n}</a>}</td>
                  <td className="px-4 py-2.5"><a href={href('/portal', { producto: p.id })} className="inline-flex items-center gap-1 font-semibold text-tn hover:underline">Ficha <ExternalLink size={13} aria-hidden /></a></td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      <p className="mt-4 text-[13px] text-muted">Condiciones tomadas del tarifario de referencia. Edición de condiciones, metas y publicación en el portal: siguiente fase.</p>
    </div>
  )
}
