import { useEffect, useId, useRef, useState } from 'react'
import { ArrowDownRight, ArrowUpDown, ArrowUpRight, ChevronDown, ChevronUp, CircleAlert, CircleCheck, Info, Minus, TriangleAlert, X } from 'lucide-react'
import { Line, LineChart, ResponsiveContainer, YAxis } from 'recharts'
import { lectura, textoVariacion, valor } from '../datos/indicadores.js'

/* ───────── Paleta financiera ───────── */
export const C = {
  azul: '#0c5795',
  azulOscuro: '#0a2f4e',
  azul2: '#3E83C2',
  azul3: '#7FA9D1',
  azul4: '#B9CFE5',
  bien: '#0B6B3A',
  mal: '#B42318',
  alerta: '#B54708',
  ambar: '#E0A81B',
  gris: '#5B6B79',
  linea: '#E3E8EE',
  rejilla: '#EEF1F4',
}
export const TONO_TEXTO = { bien: 'text-[#0B6B3A]', mal: 'text-[#B42318]', alerta: 'text-[#B54708]', neutro: 'text-muted' }
export const eje = { fill: '#5B6B79', fontSize: 12 }
export const tooltipEstilo = { borderRadius: 6, border: '1px solid #DFE4EA', fontSize: 13, boxShadow: '0 8px 20px -12px rgba(10,47,78,0.35)', padding: '8px 10px' }

/** Sección de un tablero: título compacto, acción opcional y contenido. Sin tarjetas anidadas. */
export function Seccion({ titulo, sub, accion, children, className = '', cuerpo = 'p-4', id }) {
  return (
    <section id={id} className={`flex min-w-0 flex-col rounded-lg border border-line bg-white ${className}`} aria-label={titulo}>
      <header className="flex min-h-[46px] flex-wrap items-center gap-x-3 gap-y-1 border-b border-line px-4 py-2">
        <h2 className="text-[15px] font-semibold text-ink">{titulo}</h2>
        {sub && <span className="text-[13px] text-muted">{sub}</span>}
        {accion && <span className="ml-auto flex items-center gap-2">{accion}</span>}
      </header>
      <div className={`min-h-0 flex-1 ${cuerpo}`}>{children}</div>
    </section>
  )
}

/** Ayuda financiera: definición y método de cálculo, accesible con teclado y ratón. */
export function InfoTip({ titulo, texto, className = '' }) {
  const [ver, setVer] = useState(false)
  const id = useId()
  return (
    <span className={`relative inline-flex ${className}`} onMouseEnter={() => setVer(true)} onMouseLeave={() => setVer(false)}>
      <button type="button" aria-label={`Qué es ${titulo}`} aria-describedby={ver ? id : undefined} onFocus={() => setVer(true)} onBlur={() => setVer(false)} onClick={(e) => { e.stopPropagation(); setVer((v) => !v) }} className="grid h-5 w-5 place-items-center rounded text-[#8A99A8] hover:text-ink focus-visible:text-ink">
        <Info size={13} aria-hidden />
      </button>
      {ver && (
        <span id={id} role="tooltip" className="absolute left-1/2 top-[calc(100%+6px)] z-50 w-[260px] -translate-x-1/2 rounded-md bg-[#0B1B2B] px-3 py-2 text-left text-[12.5px] font-normal leading-snug text-white shadow-lg">
          <span className="block font-semibold">{titulo}</span>
          {texto}
        </span>
      )}
    </span>
  )
}

/** Variación con flecha, signo y color según el significado financiero; también legible sin color. */
export function Cambio({ k, c, contra, className = '' }) {
  if (c == null) return <span className={`text-[13px] text-muted ${className}`}>Sin periodo comparable</span>
  const l = lectura(k, c)
  const Icono = c > 0 ? ArrowUpRight : c < 0 ? ArrowDownRight : Minus
  return (
    <span className={`inline-flex items-center gap-1 text-[13px] ${className}`}>
      <span className={`inline-flex items-center gap-0.5 font-semibold ${TONO_TEXTO[l]}`}>
        <Icono size={14} strokeWidth={2.4} aria-hidden />
        <span className="num">{textoVariacion(k, c)}</span>
        <span className="sr-only">{l === 'bien' ? '(favorable)' : l === 'mal' ? '(desfavorable)' : ''}</span>
      </span>
      {contra && <span className="text-muted">{contra}</span>}
    </span>
  )
}

const ESTADO = {
  cumple: { icono: CircleCheck, clase: 'text-[#0B6B3A]', texto: 'Cumple' },
  alerta: { icono: TriangleAlert, clase: 'text-[#B54708]', texto: 'Atención' },
  riesgo: { icono: CircleAlert, clase: 'text-[#B42318]', texto: 'Fuera de rango' },
}
export function Estado({ estado, children, className = '' }) {
  const e = ESTADO[estado] ?? ESTADO.alerta
  return (
    <span className={`inline-flex items-center gap-1 text-[12.5px] font-medium ${e.clase} ${className}`}>
      <e.icono size={13} strokeWidth={2.2} aria-hidden />
      <span className="sr-only">{e.texto}:</span>
      {children}
    </span>
  )
}

/** Minigráfico de tendencia de 12 meses. */
export function Sparkline({ datos, color = C.azul, alto = 34 }) {
  return (
    <div style={{ height: alto }} className="w-full" aria-hidden>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={datos} margin={{ top: 3, right: 2, bottom: 3, left: 2 }}>
          <YAxis hide domain={['dataMin', 'dataMax']} />
          <Line type="monotone" dataKey="v" stroke={color} strokeWidth={1.75} dot={false} isAnimationActive={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}

/** Indicador del tablero. Seleccionable para ver su detalle. */
export function Indicador({ k, activo, onClick, contra }) {
  const ref = k.referencia
  const color = lectura(k, k.cambio) === 'mal' ? C.mal : C.azul
  return (
    <div className={`group relative flex min-w-0 flex-col bg-white px-4 pb-3 pt-3 text-left transition-colors hover:bg-[#FAFBFC] ${activo ? 'bg-[#F7FAFD]' : ''}`} data-kpi={k.id}>
      {/* Toda la celda selecciona el indicador; la ayuda queda por encima y es un control aparte. */}
      <button type="button" onClick={onClick} aria-pressed={activo} aria-label={`${k.nombre}: ${valor(k, k.actual)}. Ver detalle`} className="absolute inset-0 z-0 outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand" />
      <span className={`pointer-events-none absolute inset-x-0 top-0 h-[3px] transition-colors ${activo ? 'bg-brand' : 'bg-transparent group-hover:bg-[#C9D8E8]'}`} aria-hidden />
      <span className="pointer-events-none flex items-center gap-1 text-[13.5px] font-medium text-muted">
        <span className="truncate">{k.nombre}</span>
        <InfoTip titulo={k.nombre} texto={k.definicion} className="pointer-events-auto relative z-10" />
      </span>
      <span className="pointer-events-none mt-1 flex items-end justify-between gap-3">
        <span className="num text-[27px] font-semibold leading-none tracking-tight text-ink 2xl:text-[30px]">{valor(k, k.actual)}</span>
        <span className="w-[88px] shrink-0"><Sparkline datos={k.serie} color={color} /></span>
      </span>
      <Cambio k={k} c={k.cambio} contra={contra} className="pointer-events-none mt-1.5" />
      <span className="pointer-events-none mt-2 flex items-center justify-between gap-2 border-t border-[#EEF1F4] pt-2 text-[12.5px]">
        <span className="truncate text-muted">{ref.texto}</span>
        <Estado estado={ref.estado} className="shrink-0">{ref.etiqueta}</Estado>
      </span>
      {ref.avance != null && k.id !== 'provisiones' && (
        <span className="pointer-events-none mt-1.5 block h-1 overflow-hidden rounded-full bg-[#EEF1F4]" aria-hidden>
          <span className={`block h-full rounded-full ${ref.estado === 'cumple' ? 'bg-[#0B6B3A]' : ref.estado === 'alerta' ? 'bg-[#E0A81B]' : 'bg-[#B42318]'}`} style={{ width: `${Math.min(100, ref.avance * 100)}%` }} />
        </span>
      )}
    </div>
  )
}

/** Indicador secundario compacto (vistas de detalle). */
export function Dato({ etiqueta, valor: v, nota, tono, ayuda }) {
  return (
    <div className="min-w-0 bg-white px-4 py-3">
      <p className="flex items-center gap-1 text-[13px] font-medium text-muted">
        <span className="truncate">{etiqueta}</span>
        {ayuda && <InfoTip titulo={etiqueta} texto={ayuda} />}
      </p>
      <p className={`num mt-0.5 text-[22px] font-semibold leading-tight tracking-tight ${tono ? TONO_TEXTO[tono] : 'text-ink'}`}>{v}</p>
      {nota && <p className="mt-0.5 truncate text-[12.5px] text-muted">{nota}</p>}
    </div>
  )
}
/** Fila de datos compactos separados por líneas finas. */
export const Franja = ({ children, cols = 'grid-cols-2 md:grid-cols-3 xl:grid-cols-6' }) => (
  <div className={`grid overflow-hidden rounded-lg border border-line bg-line ${cols}`} style={{ gap: 1 }}>
    {children}
  </div>
)

/** Panel lateral de detalle. Escape o clic fuera lo cierran; el foco entra al panel. */
export function Drawer({ titulo, sub, onClose, children, pie, ancho = 'max-w-[560px]' }) {
  const ref = useRef(null)
  useEffect(() => {
    const k = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', k)
    ref.current?.focus()
    return () => window.removeEventListener('keydown', k)
  }, [onClose])
  return (
    <div className="fixed inset-0 z-[70] flex justify-end bg-[#0a2f4e]/30" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <aside ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label={titulo} className={`ger-drawer flex h-full w-full ${ancho} flex-col bg-white shadow-[0_0_40px_-12px_rgba(10,47,78,0.45)] outline-none`}>
        <header className="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
          <div className="min-w-0">
            <h2 className="truncate text-[18px] font-semibold text-ink">{titulo}</h2>
            {sub && <p className="mt-0.5 text-[13.5px] text-muted">{sub}</p>}
          </div>
          <button type="button" onClick={onClose} aria-label="Cerrar" className="grid h-9 w-9 shrink-0 place-items-center rounded-md text-muted hover:bg-subtle hover:text-ink">
            <X size={18} aria-hidden />
          </button>
        </header>
        <div className="flex-1 overflow-y-auto px-5 py-4">{children}</div>
        {pie && <footer className="flex flex-wrap items-center gap-2 border-t border-line px-5 py-3">{pie}</footer>}
      </aside>
    </div>
  )
}

/** Encabezado de columna ordenable. */
export function Orden({ col, orden, setOrden, children, derecha }) {
  const on = orden.col === col
  const Icono = on ? (orden.dir === 'asc' ? ChevronUp : ChevronDown) : ArrowUpDown
  return (
    <th scope="col" aria-sort={on ? (orden.dir === 'asc' ? 'ascending' : 'descending') : 'none'} className={`whitespace-nowrap px-3 py-2 font-medium ${derecha ? 'text-right' : ''}`}>
      <button type="button" onClick={() => setOrden({ col, dir: on && orden.dir === 'desc' ? 'asc' : 'desc' })} className={`inline-flex items-center gap-1 rounded hover:text-ink ${on ? 'text-ink' : ''}`}>
        {children}
        <Icono size={13} className={on ? '' : 'opacity-40'} aria-hidden />
      </button>
    </th>
  )
}
export function ordenar(filas, orden, valorDe = (f, c) => f[c]) {
  const s = [...filas].sort((a, b) => {
    const x = valorDe(a, orden.col)
    const y = valorDe(b, orden.col)
    return typeof x === 'string' ? x.localeCompare(y, 'es') : x - y
  })
  return orden.dir === 'desc' ? s.reverse() : s
}

/** Barra horizontal de progreso con valor accesible. */
export function Progreso({ x, estado, etiqueta }) {
  const color = estado === 'cumple' ? '#0B6B3A' : estado === 'alerta' ? '#E0A81B' : estado === 'riesgo' ? '#B42318' : C.azul
  return (
    <span className="flex items-center gap-2">
      <span className="relative block h-2 min-w-[60px] flex-1 overflow-hidden rounded-full bg-[#EEF1F4]" role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(x * 100)} aria-label={etiqueta}>
        <span className="absolute inset-y-0 left-0 rounded-full" style={{ width: `${Math.min(100, x * 100)}%`, background: color }} />
        <span className="absolute inset-y-0 w-px bg-[#5B6B79]/60" style={{ left: '100%', transform: 'translateX(-1px)' }} aria-hidden />
      </span>
    </span>
  )
}

/** Botón de texto para acciones contextuales. */
export const Accion = ({ children, icono: Icono, ...rest }) => (
  <button type="button" className="inline-flex h-8 items-center gap-1.5 rounded-md px-2 text-[13.5px] font-semibold text-brand transition-colors hover:bg-[#EEF4FA]" {...rest}>
    {Icono && <Icono size={14} aria-hidden />}
    {children}
  </button>
)
export const estadoCumplimiento = (x) => (x >= 1 ? 'cumple' : x >= 0.9 ? 'alerta' : 'riesgo')
