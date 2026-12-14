import { useState } from 'react'

/** Logo institucional desde /public/logo-coac.png; si no existe, wordmark tipográfico. */
export default function Logo() {
  const [failed, setFailed] = useState(false)
  if (!failed) {
    return (
      <img
        src={`${import.meta.env.BASE_URL}logo-coac.png`}
        alt="Cooperativa de Ahorro y Crédito Politécnica"
        className="h-8 w-auto"
        onError={() => setFailed(true)}
      />
    )
  }
  return (
    <span className="flex items-center gap-2.5" aria-label="COAC Politécnica">
      <span className="grid h-8 w-8 place-items-center rounded-md bg-brand font-serif text-[20px] leading-none text-white">
        P
      </span>
      <span className="font-serif text-[21px] leading-none text-ink">
        <span className="mr-1 font-sans text-[11px] font-bold uppercase tracking-wider text-graphite">COAC</span>
        Politécnica
      </span>
    </span>
  )
}
