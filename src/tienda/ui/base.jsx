import { useEffect, useState } from 'react'
import { X } from 'lucide-react'

const BASE = import.meta.env.BASE_URL

/** Fotografía local del catálogo, con versión pequeña y un respaldo sobrio si no carga. */
export function Foto({ img, alt = '', className = '', grande = false, prioridad = false }) {
  const [falla, setFalla] = useState(false)
  if (falla || !img) {
    return (
      <div className={`flex items-end bg-tn-deep p-4 ${className}`} role="img" aria-label={alt}>
        <span className="titulo text-[15px] font-semibold text-white/80">{alt}</span>
      </div>
    )
  }
  // Fotos con extensión (por ejemplo «mk/kia-sportage.jpg»): un solo archivo, sin versión pequeña.
  if (/\.(jpe?g|png|webp)$/.test(img)) {
    return <img src={`${BASE}tienda/${img}`} alt={alt} loading={prioridad ? 'eager' : 'lazy'} decoding="async" onError={() => setFalla(true)} className={`object-cover ${className}`} />
  }
  return (
    <img
      src={`${BASE}tienda/${img}${grande ? '' : '-s'}.webp`}
      srcSet={`${BASE}tienda/${img}-s.webp 640w, ${BASE}tienda/${img}.webp 1280w`}
      sizes={grande ? '(min-width: 1024px) 60vw, 100vw' : '(min-width: 1024px) 25vw, 50vw'}
      alt={alt}
      loading={prioridad ? 'eager' : 'lazy'}
      decoding="async"
      onError={() => setFalla(true)}
      className={`object-cover ${className}`}
    />
  )
}

const VARIANTES = {
  primario: 'bg-tn text-white hover:bg-tn-deep',
  acento: 'bg-ty text-tn-deep hover:bg-[#ffc61a]',
  whatsapp: 'bg-[#0E7A5F] text-white hover:bg-[#0a644e]',
  linea: 'border border-[#CBD5DF] bg-white text-ink hover:border-tn hover:text-tn',
  suave: 'bg-[#E9EEF4] text-tn hover:bg-[#dde5ee]',
  texto: 'text-tn hover:bg-[#E9EEF4]',
  oscuro: 'border border-white/25 text-white hover:bg-white/10',
  peligro: 'border border-[#E7B5BD] bg-white text-tr hover:bg-[#FCEEF0]',
}
export function Btn({ variante = 'primario', tam = 'md', icono: Icono, children, className = '', ...rest }) {
  const t = tam === 'sm' ? 'h-9 px-3 text-[14px]' : tam === 'lg' ? 'h-12 px-6 text-[16px]' : 'h-10 px-4 text-[15px]'
  return (
    <button type="button" className={`inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-lg font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${t} ${VARIANTES[variante]} ${className}`} {...rest}>
      {Icono && <Icono size={tam === 'sm' ? 15 : 17} strokeWidth={2} aria-hidden />}
      {children}
    </button>
  )
}

export const Etiqueta = ({ children, tono = 'neutro', className = '' }) => (
  <span
    className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[12.5px] font-semibold ${
      { neutro: 'bg-[#E9EEF4] text-[#3D5468]', azul: 'bg-tn text-white', amarillo: 'bg-[#FFF1C2] text-[#6B4E00]', verde: 'bg-[#DDF3E6] text-[#0B6B3A]', rojo: 'bg-[#FCE4E8] text-[#9F1239]' }[tono]
    } ${className}`}
  >
    {children}
  </span>
)

/** Texto pequeño de salvedad: datos simulados, tasas referenciales, supuestos. */
export const Nota = ({ children, className = '' }) => <p className={`text-[13px] leading-relaxed text-muted ${className}`}>{children}</p>

export const Dato = ({ k, v, fuerte, className = '', ...rest }) => (
  <div className={`flex items-baseline justify-between gap-4 border-b border-[#E6EBF0] py-2 last:border-0 ${className}`} {...rest}>
    <span className="text-[14px] text-muted">{k}</span>
    <span className={`num text-right ${fuerte ? 'titulo text-[19px] font-bold text-tn' : 'text-[15px] font-semibold text-ink'}`}>{v}</span>
  </div>
)

/** Panel lateral para fichas (oportunidad, registros de un indicador). */
export function Panel({ titulo, subtitulo, onClose, children, ancho = 'max-w-[560px]', pie }) {
  useEffect(() => {
    const k = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [onClose])
  return (
    <div className="fixed inset-0 z-[70] flex justify-end bg-tn-deep/40" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <aside role="dialog" aria-label={titulo} className={`tn-entra flex h-full w-full ${ancho} flex-col bg-white shadow-xl`}>
        <header className="flex items-start justify-between gap-4 border-b border-[#E6EBF0] px-6 py-4">
          <div className="min-w-0">
            <h2 className="truncate text-[20px] font-bold text-ink">{titulo}</h2>
            {subtitulo && <p className="mt-0.5 text-[14px] text-muted">{subtitulo}</p>}
          </div>
          <button type="button" onClick={onClose} aria-label="Cerrar" className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-muted hover:bg-[#E9EEF4] hover:text-ink">
            <X size={18} aria-hidden />
          </button>
        </header>
        <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>
        {pie && <footer className="flex flex-wrap items-center gap-2 border-t border-[#E6EBF0] px-6 py-3">{pie}</footer>}
      </aside>
    </div>
  )
}

export function Dialogo({ titulo, onClose, children, pie, ancho = 'max-w-[520px]' }) {
  useEffect(() => {
    const k = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [onClose])
  return (
    <div className="fixed inset-0 z-[80] grid place-items-center bg-tn-deep/50 p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-label={titulo} className={`tn-entra flex max-h-[90vh] w-full ${ancho} flex-col rounded-xl bg-white shadow-xl`}>
        <header className="flex items-center justify-between gap-4 px-6 pt-5">
          <h2 className="text-[20px] font-bold text-ink">{titulo}</h2>
          <button type="button" onClick={onClose} aria-label="Cerrar" className="grid h-9 w-9 place-items-center rounded-lg text-muted hover:bg-[#E9EEF4]">
            <X size={18} aria-hidden />
          </button>
        </header>
        <div className="overflow-y-auto px-6 py-4">{children}</div>
        {pie && <footer className="flex flex-wrap justify-end gap-2 border-t border-[#E6EBF0] px-6 py-3">{pie}</footer>}
      </div>
    </div>
  )
}

/** Campo numérico con deslizador: el valor se puede escribir o arrastrar. */
/**
 * Número con deslizador. Mientras se escribe, el texto es libre y solo se aplica cuando el valor es
 * válido (entre min y max), así el resultado no parpadea ni calcula con cifras a medio escribir.
 * Al salir del campo se ajusta al rango permitido.
 */
export function Campo({ etiqueta, valor, onChange, min = 0, max, paso = 1, prefijo = '$', sufijo, id }) {
  const [texto, setTexto] = useState(null) // null: muestra el valor recibido
  const limitar = (n) => Math.min(max ?? Infinity, Math.max(min, n))
  const escribir = (t) => {
    setTexto(t)
    const n = Number(t.replace(',', '.'))
    if (t.trim() !== '' && Number.isFinite(n) && n >= min && (max == null || n <= max)) onChange(n)
  }
  const salir = () => {
    if (texto == null) return
    const n = Number(texto.replace(',', '.'))
    onChange(limitar(Number.isFinite(n) && texto.trim() !== '' ? n : valor || min))
    setTexto(null)
  }
  return (
    <label className="block" htmlFor={id}>
      <span className="flex items-baseline justify-between gap-3">
        <span className="text-[14px] font-medium text-ink">{etiqueta}</span>
        <span className="flex items-center gap-1 rounded-lg border border-[#CBD5DF] bg-white px-2.5 focus-within:border-tn">
          {prefijo && <span className="text-[14px] text-muted">{prefijo}</span>}
          <input
            id={id}
            type="text"
            inputMode="decimal"
            value={texto ?? (Number.isFinite(valor) ? String(valor) : '')}
            onChange={(e) => escribir(e.target.value.replace(/[^\d.,]/g, ''))}
            onBlur={salir}
            onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
            className="num h-9 w-[104px] bg-transparent text-right text-[15px] font-semibold text-ink outline-none"
          />
          {sufijo && <span className="text-[14px] text-muted">{sufijo}</span>}
        </span>
      </span>
      {max != null && (
        <input
          type="range"
          aria-label={etiqueta}
          value={limitar(valor || 0)}
          min={min}
          max={max}
          step={paso}
          onChange={(e) => {
            setTexto(null)
            onChange(Number(e.target.value))
          }}
          className="mt-2 w-full"
        />
      )}
    </label>
  )
}

export const Segmento = ({ opciones, valor, onChange, className = '', oscuro = false }) => (
  <div role="tablist" className={`inline-flex rounded-lg p-0.5 ${oscuro ? 'bg-white/10' : 'bg-[#E9EEF4]'} ${className}`}>
    {opciones.map((o) => {
      const on = o.id === valor
      return (
        <button
          key={o.id}
          type="button"
          role="tab"
          aria-selected={on}
          onClick={() => onChange(o.id)}
          className={`inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-md px-3 text-[14px] font-semibold transition-colors ${on ? (oscuro ? 'bg-white text-tn-deep' : 'bg-white text-tn shadow-sm') : oscuro ? 'text-white/75 hover:text-white' : 'text-muted hover:text-ink'}`}
        >
          {o.icono && <o.icono size={15} aria-hidden />}
          {o.nombre}
        </button>
      )
    })}
  </div>
)
