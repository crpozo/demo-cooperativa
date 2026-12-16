import { useEffect, useState } from 'react'
import { X } from 'lucide-react'

/** Interruptor compacto de dos o más opciones (modo, velocidad). */
export function Alternar({ opciones, valor, onChange, etiqueta, oscuro = false }) {
  return (
    <div role="radiogroup" aria-label={etiqueta} className={`no-scrollbar inline-flex h-9 max-w-full overflow-x-auto rounded-lg p-0.5 ${oscuro ? 'bg-white/10' : 'bg-[#E9EEF4]'}`}>
      {opciones.map((o) => {
        const on = o.id === valor
        return (
          <button key={o.id} type="button" role="radio" aria-checked={on} onClick={() => onChange(o.id)} className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 text-[13.5px] font-semibold transition-colors ${on ? 'bg-white text-tn shadow-sm' : 'text-muted hover:text-ink'}`}>
            {o.icono && <o.icono size={15} aria-hidden />}
            {o.nombre}
          </button>
        )
      })}
    </div>
  )
}

/** Botón de icono con texto corto para los controles de reproducción. */
export const Control = ({ icono: Icono, children, activo, className = '', ...rest }) => (
  <button type="button" className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg px-3 text-[14px] font-semibold transition-colors disabled:opacity-40 ${activo ? 'bg-tn text-white hover:bg-tn-deep' : 'border border-[#CBD5DF] bg-white text-ink hover:border-tn hover:text-tn'} ${className}`} {...rest}>
    {Icono && <Icono size={15} aria-hidden />}
    {children}
  </button>
)

/** Vista avanzada a pantalla completa: conserva las herramientas anteriores sin recargar la vista principal. */
export function Avanzado({ titulo, onClose, children }) {
  useEffect(() => {
    const k = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [onClose])
  return (
    <div className="fixed inset-0 z-[75] flex flex-col bg-[#F5F7FA]" role="dialog" aria-label={titulo}>
      <header className="flex h-12 shrink-0 items-center gap-3 border-b border-[#DCE3EA] bg-white px-4 sm:px-6">
        <span className="text-[13px] font-semibold text-muted">Vista avanzada</span>
        <h2 className="titulo truncate text-[16px] font-bold text-ink">{titulo}</h2>
        <button type="button" onClick={onClose} className="ml-auto inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-[14px] font-semibold text-tn hover:bg-[#E9EEF4]">
          <X size={16} aria-hidden /> Cerrar
        </button>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
    </div>
  )
}

/** Valores del ejemplo (precio, entrada, cuota máxima). Al aplicarlos, la conversación empieza de nuevo. */
export function EditorDatos({ params, onAplicar, onClose }) {
  const [v, setV] = useState({ precio: params.precio, entrada: params.entrada, presupuesto: params.presupuesto })
  const valido = v.precio > 0 && v.entrada >= 0 && v.entrada < v.precio && v.presupuesto > 0
  const campo = (k, etiqueta) => (
    <label className="flex items-center justify-between gap-3 text-[14px] text-ink">
      {etiqueta}
      <span className="flex items-center gap-1 rounded-lg border border-[#CBD5DF] bg-white px-2.5 focus-within:border-tn">
        <span className="text-muted">$</span>
        <input type="number" min="0" step="100" value={v[k]} onChange={(e) => setV((x) => ({ ...x, [k]: Number(e.target.value) }))} className="num h-9 w-[92px] bg-transparent text-right font-semibold outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none" aria-label={etiqueta} />
      </span>
    </label>
  )
  return (
    <div className="absolute right-0 top-11 z-50 w-[300px] rounded-xl border border-[#DCE3EA] bg-white p-4 shadow-xl" data-editor-datos>
      <p className="titulo text-[15px] font-bold text-ink">Datos del ejemplo</p>
      <p className="mt-0.5 text-[13px] text-muted">La conversación vuelve a empezar con estos valores.</p>
      <div className="mt-3 space-y-2">
        {campo('precio', 'Valor del vehículo')}
        {campo('entrada', 'Entrada')}
        {campo('presupuesto', 'Cuota máxima')}
      </div>
      {!valido && <p className="mt-2 text-[13px] text-tr">La entrada debe ser menor que el valor del vehículo.</p>}
      <div className="mt-4 flex justify-end gap-2">
        <button type="button" onClick={onClose} className="h-9 rounded-lg px-3 text-[14px] font-semibold text-tn hover:bg-[#E9EEF4]">Cancelar</button>
        <button type="button" disabled={!valido} onClick={() => onAplicar(v)} className="h-9 rounded-lg bg-tn px-4 text-[14px] font-semibold text-white disabled:opacity-40">Aplicar</button>
      </div>
    </div>
  )
}
