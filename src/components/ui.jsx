import { Loader2 } from 'lucide-react'

export function Card({ className = '', children, ...rest }) {
  return (
    <section className={`rounded-lg border border-line bg-surface ${className}`} {...rest}>
      {children}
    </section>
  )
}

export function CardHeader({ eyebrow, title, right, className = '' }) {
  return (
    <header className={`flex flex-wrap items-start justify-between gap-x-4 gap-y-3 border-b border-line px-5 py-3.5 ${className}`}>
      <div className="min-w-0">
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        {title && <h3 className="mt-0.5 text-[15px] font-semibold text-ink">{title}</h3>}
      </div>
      {right && <div className="max-w-full">{right}</div>}
    </header>
  )
}

const tones = {
  neutral: 'border-line bg-canvas text-graphite',
  brand: 'border-transparent bg-brand-tint text-brand',
  amber: 'border-amber-line bg-amber-tint text-amber',
  emerald: 'border-emerald-line bg-emerald-tint text-emerald',
  crimson: 'border-crimson-line bg-crimson-tint text-crimson',
}

export function Pill({ tone = 'neutral', icon: Icon, children, className = '' }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2 py-0.5 text-[11px] font-semibold ${tones[tone]} ${className}`}
    >
      {Icon && <Icon size={12} strokeWidth={2.2} aria-hidden />}
      {children}
    </span>
  )
}

const variants = {
  primary: 'bg-ink text-white hover:bg-[#2A2D2B] border border-ink',
  secondary: 'bg-surface text-ink border border-line hover:border-[#C9C6BC] hover:bg-canvas',
  danger: 'bg-surface text-crimson border border-line hover:border-crimson-line hover:bg-crimson-tint',
  ghost: 'text-graphite hover:text-ink hover:bg-canvas border border-transparent',
}

export function Button({ variant = 'primary', icon: Icon, loading, children, className = '', disabled, ...rest }) {
  return (
    <button
      type="button"
      disabled={disabled || loading}
      className={`inline-flex min-h-9 items-center justify-center gap-2 rounded-md px-3.5 py-1.5 text-left text-[13px] font-semibold transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-45 ${variants[variant]} ${className}`}
      {...rest}
    >
      {loading ? (
        <Loader2 size={15} className="animate-spin" aria-hidden />
      ) : (
        Icon && <Icon size={15} strokeWidth={2} aria-hidden />
      )}
      {children}
    </button>
  )
}

export function PageTitle({ eyebrow, title, meta, right }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <p className="eyebrow">{eyebrow}</p>
        <h1 className="mt-1 font-serif text-[34px] leading-[1.1] text-ink">{title}</h1>
        {meta && <p className="mt-1.5 text-[13px] text-graphite">{meta}</p>}
      </div>
      {right}
    </div>
  )
}

export function Stat({ label, value, note, tone }) {
  const color = tone === 'crimson' ? 'text-crimson' : tone === 'amber' ? 'text-amber' : tone === 'emerald' ? 'text-emerald' : 'text-ink'
  return (
    <div className="min-w-0">
      <p className="eyebrow">{label}</p>
      <p className={`num mt-1 text-[22px] font-medium leading-tight ${color}`}>{value}</p>
      {note && <p className="mt-0.5 text-[12px] text-graphite">{note}</p>}
    </div>
  )
}
