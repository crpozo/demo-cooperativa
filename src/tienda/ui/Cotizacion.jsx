import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Download, FileText, X } from 'lucide-react'
import { usd } from '../calc/finanzas.js'
import { archivoCotizacion, detalleCotizacion } from '../motor/cotizacion.js'
import { AVISO_COTIZACION, condicionesCotizacion, descargarCotizacion, hoy } from '../pdfs.js'

const Seccion = ({ titulo, children }) => (
  <section className="mt-[2em]">
    <h3 className="border-b border-[#DFE4EA] pb-[0.3em] text-[1.25em] font-bold text-[#0a2f4e]">{titulo}</h3>
    {children}
  </section>
)

/**
 * La misma página A4 del PDF, dibujada en HTML: así se ve igual en cualquier navegador y celular.
 * Todo se mide en `em` y 1em = 10 puntos, por lo que la hoja se ajusta al ancho de su contenedor.
 */
function Hoja({ c }) {
  const d = detalleCotizacion(c)
  return (
    <div style={{ containerType: 'inline-size' }}>
      <div className="flex min-h-[84.2em] flex-col bg-white leading-[1.4] text-[#172B3A]" style={{ fontSize: 'calc(100cqw / 59.5)' }}>
        <header className="flex items-end justify-between border-b-[0.4em] border-[#e0a81b] bg-[#0a2f4e] px-[4.8em] py-[1.6em] text-white">
          <span>
            <span className="block text-[0.9em] font-bold text-[#C9D8E6]">COOPERATIVA DE AHORRO Y CRÉDITO</span>
            <span className="block text-[2.1em] font-bold leading-tight">POLITÉCNICA</span>
          </span>
          <span className="text-[0.95em] text-[#C9D8E6]">Documento de demostración</span>
        </header>
        <div className="flex-1 px-[4.8em] pt-[2em]">
          <h2 className="text-[2em] font-bold leading-tight">Cotización · {d.titulo}</h2>
          <p className="mt-[0.4em] text-[1.05em] text-[#5B6B79]">{d.ref} · Preparada para {d.cliente} · {hoy()}</p>
          <p className="mt-[1.4em] border border-[#e0a81b] bg-[#FFF6DC] px-[1.4em] py-[0.9em] text-[0.95em] text-[#5C4300]"><b className="block">DATOS SIMULADOS</b>{AVISO_COTIZACION}</p>
          <Seccion titulo="Datos de la cotización">
            <dl>
              {d.datos.map(([k, v]) => (
                <div key={k} className="flex justify-between border-b border-[#DFE4EA] px-[0.6em] py-[0.4em]"><dt>{k}</dt><dd className="font-bold">{v}</dd></div>
              ))}
            </dl>
          </Seccion>
          <Seccion titulo="Opciones">
            <table className="num w-full text-right">
              <thead>
                <tr className="bg-[#F5F7FA] text-[0.85em] text-[#5B6B79]">
                  {['Opción', 'Detalle', 'Prima anual', '12 cuotas de'].map((t, i) => <th key={t} className={`px-[0.6em] py-[0.4em] ${i ? '' : 'text-left'}`}>{t}</th>)}
                </tr>
              </thead>
              <tbody>
                {d.opciones.map((o) => (
                  <tr key={o.nombre} className="border-b border-[#DFE4EA]">
                    <td className="px-[0.6em] py-[0.5em] text-left font-bold">{o.nombre}</td>
                    <td className="px-[0.6em]">{o.detalle}</td>
                    <td className="px-[0.6em] font-bold">{usd(o.anual)}</td>
                    <td className="px-[0.6em]">{usd(o.mensual, 2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Seccion>
          <Seccion titulo="Qué incluye">
            <ul className="mt-[0.6em] list-disc pl-[1.6em]">{d.incluye.map((x) => <li key={x}>{x}</li>)}</ul>
          </Seccion>
          <Seccion titulo="Condiciones"><p className="mt-[0.6em]">{condicionesCotizacion(d)}</p></Seccion>
        </div>
        <footer className="mx-[4.8em] mb-[2em] mt-[2em] flex justify-between border-t border-[#DFE4EA] pt-[0.8em] text-[0.85em] text-[#5B6B79]">
          <span>Cotización de demostración · datos ficticios</span><span>Página 1 de 1</span>
        </footer>
      </div>
    </div>
  )
}

function VistaPrevia({ c, onCerrar }) {
  const ref = useRef(null)
  useEffect(() => {
    ref.current.showModal()
    // Escape cierra solo la vista previa, no el chat que está detrás.
    const tecla = (e) => {
      if (e.key !== 'Escape') return
      e.preventDefault()
      e.stopImmediatePropagation()
      onCerrar()
    }
    window.addEventListener('keydown', tecla, true)
    return () => window.removeEventListener('keydown', tecla, true)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  return createPortal(
    <dialog
      ref={ref}
      onClose={onCerrar}
      onClick={(e) => e.target === e.currentTarget && onCerrar()}
      aria-label={`Vista previa de ${archivoCotizacion(c)}`}
      className="m-auto h-[min(900px,calc(100dvh-24px))] max-h-none w-[min(720px,calc(100vw-24px))] max-w-none overflow-hidden rounded-xl bg-[#DDE3E9] p-0 shadow-2xl backdrop:bg-[#06192B]/60"
      data-vista-previa
    >
      <div className="flex h-full flex-col">
        <header className="flex shrink-0 items-center gap-3 bg-tn-deep px-4 py-2.5 text-white">
          <FileText size={20} className="shrink-0" aria-hidden />
          <span className="min-w-0 flex-1 truncate text-[15px] font-semibold">{archivoCotizacion(c)}</span>
          <button type="button" onClick={() => descargarCotizacion(c)} className="inline-flex h-9 shrink-0 items-center gap-2 rounded-lg bg-white px-3 text-[14px] font-semibold text-tn-deep hover:bg-[#E9EEF4]" data-descargar-cotizacion>
            <Download size={16} aria-hidden /> <span className="sr-only sm:not-sr-only">Descargar</span>
          </button>
          <button type="button" onClick={onCerrar} aria-label="Cerrar la vista previa" className="grid h-9 w-9 shrink-0 place-items-center rounded-lg hover:bg-white/10"><X size={18} aria-hidden /></button>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto p-3 sm:p-6">
          <div className="mx-auto max-w-[620px] shadow-lg"><Hoja c={c} /></div>
        </div>
      </div>
    </dialog>,
    document.body,
  )
}

/** Documento dentro del chat: miniatura de la primera página que abre la vista previa. */
export default function DocumentoCotizacion({ c }) {
  const [abierta, setAbierta] = useState(false)
  return (
    <>
      <button type="button" onClick={() => setAbierta(true)} className="mt-1.5 block w-full overflow-hidden rounded-md border border-[#D8E0E7] bg-[#F0F2F5] text-left hover:bg-[#E4E8EC]" data-doc>
        <span className="block h-[150px] overflow-hidden border-b border-[#D8E0E7]" aria-hidden><Hoja c={c} /></span>
        <span className="flex items-center gap-2.5 px-2.5 py-2">
          <FileText size={26} className="shrink-0 text-[#D93025]" aria-hidden />
          <span className="min-w-0">
            <span className="block truncate text-[13px] font-semibold">{archivoCotizacion(c)}</span>
            <span className="block text-[11.5px] text-[#667781]">PDF · 1 página · Toca para ver</span>
          </span>
        </span>
      </button>
      {abierta && <VistaPrevia c={c} onCerrar={() => setAbierta(false)} />}
    </>
  )
}
