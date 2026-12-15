import { useState } from 'react'

/**
 * Marca COAC Politécnica. Carga /public/logo-coac.png; si no existe,
 * usa un monograma con el color institucional y el nombre en texto.
 */
export default function Logo({ compact = false, subtitle }) {
  const [failed, setFailed] = useState(false)
  if (!failed) {
    return (
      <span className="flex min-w-0 items-center gap-2.5">
        <img
          src={`${import.meta.env.BASE_URL}logo-coac.png`}
          alt="COAC Politécnica"
          className={compact ? 'h-8 w-8 object-contain' : 'h-8 w-auto max-w-[120px] object-contain'}
          onError={() => setFailed(true)}
        />
        {!compact && subtitle && <span className="truncate text-[13.5px] text-muted">{subtitle}</span>}
      </span>
    )
  }
  return (
    <span className="flex min-w-0 items-center gap-2.5" aria-label="COAC Politécnica">
      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-md border-b-[3px] border-accent bg-brand font-display text-[17px] font-bold leading-none text-white">P</span>
      {!compact && (
        <span className="min-w-0 leading-tight">
          <span className="block truncate font-display text-[15px] font-bold tracking-tight text-brand">COAC Politécnica</span>
          {subtitle && <span className="block truncate text-[13.5px] text-muted">{subtitle}</span>}
        </span>
      )}
    </span>
  )
}
