import { useState } from 'react'

/**
 * Marca COAC Politécnica. Carga /public/logo-coac.svg; si no existe,
 * usa un monograma con el color institucional y el nombre en texto.
 */
export default function Logo({ compact = false, subtitle }) {
  const [failed, setFailed] = useState(false)
  if (!failed) {
    // Logo oficial (texto en blanco): va sobre el azul oscuro. Compacto: solo el isotipo, a la izquierda del archivo.
    return (
      <span className={`block shrink-0 overflow-hidden ${compact ? 'h-9 w-[34px]' : 'h-10'}`}>
        <img src={`${import.meta.env.BASE_URL}logo-coac.svg`} alt="Cooperativa de Ahorro y Crédito Politécnica" className="h-full w-auto max-w-none" onError={() => setFailed(true)} />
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
