import { Check, FileText, Mic, PauseCircle, Phone } from 'lucide-react'
import { CARLOS, INGRESOS_CARLOS, JORGE } from '../data/socios.js'
import { fmtUSD } from '../lib/format.js'
import { ACTUAL, cartera, fmt } from '../ecosistema/datos/modelo.js'

/** Miniaturas animadas de cada experiencia para la pantalla de inicio. Son decorativas (aria-hidden). */

const paso = (s) => ({ animationDelay: `${s}s` })
const Burbuja = ({ mia, children, delay = 0 }) => (
  <p className={`hub-step w-fit max-w-[85%] rounded-lg px-2.5 py-1.5 text-[12.5px] leading-snug text-zinc-800 ${mia ? 'ml-auto bg-[#D9FDD3]' : 'bg-white'}`} style={paso(delay)}>
    {children}
  </p>
)

function Credito() {
  const campos = [
    ['Nombres', CARLOS.nombreCorto],
    ['Cédula', CARLOS.cedula],
    ['Domicilio', `${CARLOS.domicilioCedula.barrio}, ${CARLOS.domicilioCedula.ciudad}`],
    ['Depósitos', fmtUSD(INGRESOS_CARLOS.observado.valor, true)],
  ]
  return (
    <div className="grid h-full grid-cols-[minmax(0,0.9fr)_minmax(0,1.15fr)_minmax(0,1fr)] items-center gap-4 p-5">
      <div className="space-y-2 rounded-lg bg-[#EFEAE2] p-3">
        <Burbuja mia delay={0.2}>Quiero financiar {fmtUSD(CARLOS.solicitud.monto)} de una furgoneta para mi papelería.</Burbuja>
        <p className="hub-step ml-auto flex w-fit items-center gap-1.5 rounded-lg bg-[#D9FDD3] px-2.5 py-1.5 text-[12.5px] text-zinc-800" style={paso(1.1)}>
          <FileText size={12} aria-hidden /> Cédula, RUC, contrato y proforma
        </p>
        <Burbuja delay={5.2}>Recibido, Carlos. Su solicitud ya está en revisión.</Burbuja>
      </div>
      <div className="relative overflow-hidden rounded-lg">
        <img src={`${import.meta.env.BASE_URL}credito/cedula.jpg`} alt="" className="block w-full" />
        <span className="hub-scan" />
      </div>
      <div className="space-y-2 rounded-lg border border-line bg-white p-3">
        <p className="text-[11.5px] font-semibold uppercase tracking-[0.05em] text-muted">Sistema de la Cooperativa</p>
        {campos.map(([k, v], i) => (
          <div key={k}>
            <p className="text-[11px] text-muted">{k}</p>
            <p className="flex h-6 items-center rounded border border-line px-1.5 text-[12px] text-ink">
              <span className="hub-step truncate" style={paso(2.2 + i * 0.7)}>
                {v}
              </span>
            </p>
          </div>
        ))}
      </div>
    </div>
  )
}

const Onda = ({ n = 22, className = 'bg-brand' }) => (
  <span className="flex h-8 items-center gap-[3px]">
    {Array.from({ length: n }, (_, i) => (
      <i key={i} className={`hub-wave w-[3px] rounded-full ${className}`} style={{ height: `${30 + ((i * 37) % 70)}%`, animationDelay: `${(i % 7) * -0.17}s` }} />
    ))}
  </span>
)

function Atencion() {
  return (
    <div className="flex h-full flex-col justify-center gap-2 bg-[#EFEAE2] p-4">
      <div className="ml-auto flex w-fit items-center gap-2 rounded-lg bg-[#D9FDD3] px-2.5 py-1.5">
        <span className="grid h-6 w-6 place-items-center rounded-full bg-emerald-600 text-white">
          <Mic size={12} aria-hidden />
        </span>
        <Onda n={16} className="bg-emerald-700/70" />
        <span className="num text-[11px] text-zinc-600">0:18</span>
      </div>
      <Burbuja delay={1.4}>Con gusto, Sra. Carmen. Aquí tiene su certificado.</Burbuja>
      <p className="hub-step flex w-fit items-center gap-1.5 rounded-lg bg-white px-2.5 py-1.5 text-[12.5px] text-zinc-800" style={paso(2.3)}>
        <FileText size={12} aria-hidden /> Certificado.pdf
      </p>
    </div>
  )
}

function Llamada() {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-2.5 bg-brand-dark p-4 text-white">
      <p className="flex items-center gap-2 text-[13px] text-white/75">
        <Phone size={13} aria-hidden /> Llamada en curso · <span className="num">00:42</span>
      </p>
      <Onda n={30} className="bg-accent" />
      <p className="text-[13.5px] font-medium">«¿Le queda bien pagar el viernes?»</p>
    </div>
  )
}

function Estafas() {
  return (
    <div className="flex h-full flex-col justify-center gap-2.5 p-4">
      <div className="flex items-center justify-between gap-3 text-[12.5px] text-muted">
        <span>18:12 · Pago de luz</span>
        <span className="num">$46.30</span>
      </div>
      <div className="rounded-lg border border-amber-300 bg-amber-50 p-2.5">
        <div className="flex items-center justify-between gap-2">
          <p className="text-[13px] font-semibold text-ink">Transferencia a cuenta nueva</p>
          <p className="num text-[15px] font-semibold text-ink">$3,800</p>
        </div>
        <p className="mt-1 flex items-center gap-1.5 text-[12.5px] font-medium text-amber-800">
          <PauseCircle size={13} className="hub-blink" aria-hidden /> Dinero en pausa: esperando al socio
        </p>
      </div>
      <div className="flex gap-2 text-[12.5px] font-medium">
        <span className="rounded-md border border-line bg-white px-2.5 py-1 text-ink">Sí, fui yo</span>
        <span className="rounded-md bg-[var(--brand-red)] px-2.5 py-1 text-white">No fui yo</span>
      </div>
    </div>
  )
}

// La vista previa usa el mismo escenario financiero que Gerencia.
const HOY = cartera(ACTUAL)
const TRIM = cartera(ACTUAL - 6)

function Gerencial() {
  const barras = [46, 62, 38, 80, 55, 70, 92]
  return (
    <div className="flex h-full flex-col justify-between gap-2 p-4">
      <p className="w-fit rounded-lg bg-brand-tint px-2.5 py-1.5 text-[12.5px] font-medium text-brand">¿Cómo evolucionó la morosidad este trimestre?</p>
      <div className="flex h-[72px] items-end gap-2 border-b border-line">
        {barras.map((h, i) => (
          <i key={i} className={`hub-bar flex-1 rounded-t-sm ${i === 6 ? 'bg-accent' : 'bg-brand opacity-70'}`} style={{ height: `${h}%`, animationDelay: `${i * 0.12}s` }} />
        ))}
      </div>
      <p className="hub-step text-[12.5px] text-muted" style={paso(1.4)}>
        Morosidad {fmt.pct(HOY.morosidad, 2)}: {fmt.pp(HOY.morosidad - TRIM.morosidad)} en el trimestre.
      </p>
    </div>
  )
}

function Cobranza() {
  return (
    <div className="flex h-full flex-col justify-center gap-2.5 p-4">
      <p className="text-[12.5px] text-muted">Historial de pagos · 11 de 12 puntuales</p>
      <div className="flex gap-1">
        {Array.from({ length: 12 }, (_, i) => (
          <span key={i} className={`grid h-5 flex-1 place-items-center rounded-sm border ${i === 11 ? 'border-amber-300 bg-amber-50' : 'border-emerald-200 bg-emerald-50 text-emerald-700'}`}>
            {i < 11 && <Check size={10} strokeWidth={3} aria-hidden />}
          </span>
        ))}
      </div>
      <p className="hub-step w-fit rounded-lg border border-line bg-white px-2.5 py-1.5 text-[12.5px] text-ink" style={paso(1.2)}>
        Acuerdo: paga <span className="num font-semibold">{JORGE.cuotaUsd}</span> el viernes, sin recargo
      </p>
    </div>
  )
}

const VISTAS = { credito: Credito, atencion: Atencion, llamada: Llamada, estafas: Estafas, gerencial: Gerencial, cobranza: Cobranza }

export default function Preview({ id, className = '' }) {
  const Vista = VISTAS[id]
  return (
    <div aria-hidden className={`pointer-events-none select-none overflow-hidden bg-subtle ${className}`}>
      <Vista />
    </div>
  )
}
