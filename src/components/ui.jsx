import { useEffect, useMemo, useRef } from 'react'
import { AlertTriangle, Check, Loader2, ShieldCheck, X } from 'lucide-react'
import { horaActual } from '../lib/format.js'

export function Card({ className = '', children, ...rest }) {
  return (
    <section className={`rounded-xl border border-line bg-white ${className}`} {...rest}>
      {children}
    </section>
  )
}

export function CardHeader({ title, description, right }) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-line px-5 py-3.5">
      <div className="min-w-0">
        <h2 className="text-[16px] font-semibold text-ink">{title}</h2>
        {description && <p className="mt-0.5 text-[14px] text-muted">{description}</p>}
      </div>
      {right}
    </header>
  )
}

export function PageHeader({ title, description, right, compacto }) {
  // Compacto: título y descripción en una línea, para dejar la pantalla al área de trabajo.
  if (compacto)
    return (
      <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-2 lg:flex-nowrap">
        <div className="flex min-w-0 flex-1 basis-[320px] items-baseline gap-x-3">
          <h1 className="shrink-0 text-[26px] font-semibold leading-tight tracking-tight text-ink">{title}</h1>
          {description && <p className="hidden min-w-0 truncate text-[15.5px] text-muted xl:block">{description}</p>}
        </div>
        {right}
      </div>
    )
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3 lg:flex-nowrap">
      <div className="min-w-0 flex-1 basis-[380px]">
        <h1 className="text-[30px] font-semibold leading-tight tracking-tight text-ink">{title}</h1>
        {description && <p className="mt-1 text-[16px] text-muted">{description}</p>}
      </div>
      {right}
    </div>
  )
}

const pillTones = {
  neutral: 'border-zinc-200 bg-zinc-50 text-zinc-600',
  blue: 'border-blue-200 bg-blue-50 text-blue-700',
  amber: 'border-amber-200 bg-amber-50 text-amber-800',
  green: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  red: 'border-red-200 bg-red-50 text-red-700',
}

export function Pill({ tone = 'neutral', icon: Icon, children, className = '' }) {
  return (
    <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-md border px-1.5 py-0.5 text-[13px] font-medium ${pillTones[tone]} ${className}`}>
      {Icon && <Icon size={12} strokeWidth={2} aria-hidden />}
      {children}
    </span>
  )
}

const variants = {
  primary: 'bg-brand text-white hover:bg-brand-dark border border-brand',
  secondary: 'bg-white text-ink border border-zinc-200 hover:bg-zinc-50',
}

export function Button({ variant = 'primary', size = 'md', icon: Icon, loading, children, className = '', disabled, ...rest }) {
  const sizes = size === 'sm' ? 'min-h-8 px-2.5 text-[14px]' : 'min-h-9 px-3.5 text-[14.5px]'
  return (
    <button
      type="button"
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg font-medium transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-50 ${sizes} ${variants[variant]} ${className}`}
      {...rest}
    >
      {loading ? <Loader2 size={14} className="animate-spin" aria-hidden /> : Icon && <Icon size={14} strokeWidth={1.75} aria-hidden />}
      {children}
    </button>
  )
}

export function Switch({ checked, onChange, label, tone = 'dark' }) {
  const off = tone === 'light' ? 'bg-zinc-300' : 'bg-white/25'
  const on = tone === 'light' ? 'bg-brand' : 'bg-accent'
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={onChange}
      className={`relative mt-0.5 h-[22px] w-10 shrink-0 rounded-full transition-colors duration-200 ${checked ? on : off}`}
    >
      <span className={`absolute left-[3px] top-[3px] h-4 w-4 rounded-full bg-white shadow-sm transition-transform duration-200 ${checked ? 'translate-x-[18px]' : ''}`} />
    </button>
  )
}

/** Diálogo modal sencillo (cierra con Escape, clic fuera o el botón). */
export function Modal({ title, onClose, children }) {
  useEffect(() => {
    const key = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [onClose])
  return (
    <div className="fixed inset-0 z-[80] grid place-items-center bg-ink/30 p-4" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()} className="animate-rise w-full max-w-[560px] rounded-xl border border-line bg-white shadow-[0_24px_60px_-20px_rgba(10,47,78,0.35)]">
        <div className="flex items-start justify-between gap-4 border-b border-zinc-200 px-5 py-3.5">
          <p className="text-[16px] font-semibold text-ink">{title}</p>
          <button type="button" onClick={onClose} aria-label="Cerrar" className="grid h-7 w-7 shrink-0 place-items-center rounded-lg text-muted hover:bg-zinc-100 hover:text-ink">
            <X size={15} aria-hidden />
          </button>
        </div>
        <div className="px-5 py-4">{children}</div>
      </div>
    </div>
  )
}

/**
 * Tarjeta de aprobación inline. `decision`: null (pendiente) | 'approved' | 'rejected' | 'auto'.
 */
export function Approval({ description, decision, onApprove, onReject, approveLabel = 'Aprobar', rejectLabel = 'Rechazar', done, rejected = 'Rechazado. El agente no ejecutó ninguna acción.', className = '' }) {
  const hora = useMemo(() => horaActual(), [decision])
  const card = useRef(null)
  useEffect(() => {
    card.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [])
  if (decision) {
    const ok = decision !== 'rejected'
    return (
      <div className={`animate-rise flex items-start gap-2.5 rounded-xl border px-4 py-3 text-[14.5px] ${ok ? 'border-emerald-200 bg-emerald-50/60 text-emerald-800' : 'border-zinc-200 bg-zinc-50 text-zinc-700'} ${className}`} role="status">
        {ok ? <Check size={15} className="mt-0.5 shrink-0" aria-hidden /> : <X size={15} className="mt-0.5 shrink-0" aria-hidden />}
        <div>
          <p className="font-medium">
            {decision === 'approved' && (done ?? 'Aprobado por usted.')}
            {decision === 'rejected' && rejected}
            {decision === 'auto' && (done ?? 'Ejecutado por el agente.')}
          </p>
          {decision === 'auto' && (
            <p className="mt-0.5 flex items-center gap-1 text-[13.5px] text-amber-800">
              <AlertTriangle size={12} aria-hidden /> Sin revisión humana: el permiso «Ejecutar sin pedir aprobación» está activo.
            </p>
          )}
          <p className="num mt-0.5 text-[12.5px] opacity-70">{hora} · registrado en auditoría</p>
        </div>
      </div>
    )
  }
  return (
    <div ref={card} className={`animate-rise scroll-mb-10 scroll-mt-20 rounded-xl border border-zinc-200 bg-white p-3.5 shadow-[0_8px_30px_-12px_rgba(9,9,11,0.18)] ${className}`} role="alertdialog" aria-label="El agente solicita aprobación">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <div className="flex min-w-0 items-start gap-3">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-brand-tint text-brand">
            <ShieldCheck size={16} strokeWidth={1.75} aria-hidden />
          </span>
          <div className="min-w-0">
            <p className="text-[15px] font-semibold text-ink">El agente solicita aprobación</p>
            <p className="mt-0.5 text-[14.5px] text-muted">{description}</p>
          </div>
        </div>
        <div className="ml-auto flex shrink-0 flex-wrap justify-end gap-2">
          <Button variant="secondary" onClick={onReject}>
            {rejectLabel}
          </Button>
          <Button onClick={onApprove}>{approveLabel}</Button>
        </div>
      </div>
    </div>
  )
}

/** Selector de sub-vistas (dos escenas dentro de una misma pestaña). */
export function SubTabs({ options, value, onChange }) {
  return (
    <div role="tablist" aria-label="Vista" className="no-scrollbar inline-flex max-w-full overflow-x-auto rounded-lg bg-zinc-100 p-0.5">
      {options.map((o) => (
        <button
          key={o.id}
          role="tab"
          aria-selected={o.id === value}
          onClick={() => onChange(o.id)}
          className={`h-8 whitespace-nowrap rounded-md px-3 text-[14.5px] font-medium transition-all duration-150 ${o.id === value ? 'bg-brand text-white shadow-sm' : 'text-muted hover:text-ink'}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

/** Sello de estado para documentos (borrador, listo para firma, emitido…). */
export function Stamp({ tone = 'amber', children }) {
  const tones = { amber: 'border-amber-500 text-amber-700', green: 'border-emerald-600 text-emerald-700', red: 'border-red-600 text-red-700' }
  return <span className={`stamp inline-block shrink-0 whitespace-nowrap rounded-md border-2 bg-white px-2 py-1 text-[11.5px] font-semibold uppercase tracking-wider ${tones[tone]}`}>{children}</span>
}

/** Encabezado numerado de un bloque de la escena: quién hace qué, en lenguaje llano. */
export function StepTitle({ n, children }) {
  return (
    <p className="mb-2 flex items-center gap-2 text-[14.5px] font-semibold leading-snug text-ink">
      <span className="num grid h-5 w-5 shrink-0 place-items-center rounded-full bg-brand text-[12.5px] text-white">{n}</span>
      {children}
    </p>
  )
}
