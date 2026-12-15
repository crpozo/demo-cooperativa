import { Lock } from 'lucide-react'
import { DEPOSITOS, planillaDisponible } from '../data/credit.js'
import { fmtUSD } from '../lib/format.js'

/** Dato detectado por el OCR: dibuja su caja delimitadora numerada con la confianza. */
function Det({ campo, ctx, children }) {
  const show = ctx.shown(campo.id)
  const tone = campo.alerta ? 'border-amber-500 bg-amber-400/10' : 'border-brand bg-brand/5'
  return (
    <span data-agent={`det-${campo.id}`} className="relative mt-2.5 inline-block">
      {children}
      {show && (
        <>
          <span className={`animate-rise pointer-events-none absolute -inset-x-1 -inset-y-0.5 rounded-[3px] border-[1.5px] ${tone}`} />
          <span className={`num animate-rise pointer-events-none absolute -top-2.5 right-1 whitespace-nowrap rounded-sm px-1 text-[9px] font-semibold leading-[10px] text-white ${campo.alerta ? 'bg-amber-600' : 'bg-brand'}`}>
            {campo.n} · {campo.conf}%
          </span>
        </>
      )}
    </span>
  )
}

const k = 'text-[7px] font-semibold uppercase tracking-wider text-zinc-500'

function Cedula({ ctx }) {
  const c = ctx.campo
  return (
    <div className="overflow-hidden rounded-xl border border-zinc-300 bg-[#F4F7FB] shadow-sm">
      <div className="flex h-1.5">
        <i className="flex-[2] bg-[#F2C500]" />
        <i className="flex-1 bg-[#1B4AA0]" />
        <i className="flex-1 bg-[#C8202F]" />
      </div>
      <div className="flex items-start justify-between gap-2 px-3 pt-2">
        <div>
          <p className="text-[9px] font-bold tracking-wide text-[#16356F]">REPÚBLICA DEL ECUADOR</p>
          <p className="text-[6.5px] uppercase leading-tight tracking-wide text-zinc-500">Registro civil, identificación y cedulación</p>
        </div>
        <p className="text-right text-[8px] font-bold leading-tight text-[#16356F]">
          CÉDULA DE
          <br />
          CIUDADANÍA
        </p>
      </div>
      <div className="flex gap-3 px-3 pb-2 pt-3">
        <div className="grid h-[84px] w-[66px] shrink-0 place-items-end overflow-hidden rounded-md border border-zinc-300 bg-zinc-200">
          <svg viewBox="0 0 66 84" className="h-full w-full" aria-hidden>
            <circle cx="33" cy="30" r="14" fill="#A1A1AA" />
            <path d="M6 84c0-17 12-28 27-28s27 11 27 28z" fill="#A1A1AA" />
          </svg>
        </div>
        <div className="min-w-0 flex-1 space-y-1.5">
          <div>
            <p className={k}>No.</p>
            <p className="num text-[12px] font-semibold text-ink">
              <Det campo={c('cedula')} ctx={ctx}>171849203-1</Det>
            </p>
          </div>
          <div>
            <p className={k}>Apellidos y nombres</p>
            <p className="text-[10px] font-semibold leading-tight text-ink">
              <Det campo={c('nombre')} ctx={ctx}>MENDOZA CHILUISA CARLOS ANDRÉS</Det>
            </p>
          </div>
          <div className="flex gap-4">
            <div>
              <p className={k}>Fecha de nacimiento</p>
              <p className="num text-[10px] font-medium text-ink">
                <Det campo={c('nacimiento')} ctx={ctx}>14 MAR 1988</Det>
              </p>
            </div>
            <div>
              <p className={k}>Código dactilar</p>
              <p className="num text-[10px] font-medium text-ink">
                <Det campo={c('dactilar')} ctx={ctx}>{c('dactilar').valor}</Det>
              </p>
            </div>
          </div>
        </div>
      </div>
      <div className="px-3 pb-2.5">
        <p className={k}>Domicilio</p>
        <p className="text-[10px] font-medium text-ink">
          <Det campo={c('direccion')} ctx={ctx}>LADRÓN DE GUEVARA E11-253, LA FLORESTA · QUITO</Det>
        </p>
      </div>
      <p className="border-t border-zinc-300/70 bg-white/60 px-3 py-1 text-center font-mono text-[7px] uppercase tracking-widest text-zinc-400">Espécimen ficticio · sin validez</p>
    </div>
  )
}

/** Sin código dactilar o sin autorización de datos, la planilla no se puede consultar. */
function PlanillaBloqueada({ requisitos }) {
  const faltan = [!requisitos.codigoDactilar && 'el código dactilar', !requisitos.autorizacionDatos?.vigente && 'la autorización de tratamiento de datos personales'].filter(Boolean)
  return (
    <div className="rounded-xl border border-dashed border-zinc-300 bg-white px-4 py-6 text-center">
      <Lock size={18} className="mx-auto text-muted" aria-hidden />
      <p className="mt-2 text-[12px] font-semibold text-ink">Planilla no disponible</p>
      <p className="mt-1 text-[11px] leading-snug text-muted">Falta {faltan.join(' y ')}. La planilla de servicios básicos solo se consulta para socios que cumplen ambos requisitos.</p>
    </div>
  )
}

function Planilla({ ctx }) {
  const barras = [58, 64, 52, 70, 61, 66]
  if (!planillaDisponible(ctx.requisitos)) return <PlanillaBloqueada requisitos={ctx.requisitos} />
  return (
    <div className="rounded-xl border border-zinc-300 bg-white shadow-sm">
      <div className="flex items-center justify-between gap-2 border-b border-zinc-200 px-3 py-2">
        <div>
          <p className="text-[10px] font-bold text-ink">EMPRESA ELÉCTRICA QUITO</p>
          <p className="text-[7.5px] text-zinc-500">Planilla de servicio eléctrico · consulta autorizada · documento ficticio</p>
        </div>
        <p className="rounded bg-emerald-50 px-1.5 py-0.5 text-[8px] font-semibold text-emerald-700">AL DÍA</p>
      </div>
      <div className="grid grid-cols-2 gap-x-3 gap-y-2.5 px-3 py-2.5">
        <div>
          <p className={k}>Código único de suministro</p>
          <p className="num text-[10px] font-medium text-ink">1402283-7</p>
        </div>
        <div>
          <p className={k}>Mes de consumo</p>
          <p className="text-[10px] font-medium text-ink">Noviembre 2026</p>
        </div>
        <div className="col-span-2">
          <p className={k}>Titular</p>
          <p className="text-[10px] font-medium text-ink">MENDOZA CHILUISA CARLOS ANDRÉS</p>
        </div>
        <div className="col-span-2">
          <p className={k}>Dirección del servicio</p>
          <p className="text-[10px] font-semibold text-ink">
            <Det campo={ctx.campo('servicio')} ctx={ctx}>AV. 12 DE OCTUBRE Y VEINTIMILLA</Det>
          </p>
        </div>
      </div>
      <div className="flex items-end justify-between gap-3 border-t border-zinc-200 px-3 py-2.5">
        <div>
          <p className={k}>Consumo últimos 6 meses (kWh)</p>
          <div className="mt-1 flex h-8 items-end gap-1" aria-hidden>
            {barras.map((h, i) => (
              <i key={i} className="w-3 rounded-t-sm bg-zinc-300" style={{ height: `${h}%` }} />
            ))}
          </div>
        </div>
        <div className="text-right">
          <p className={k}>Total a pagar</p>
          <p className="num text-[15px] font-semibold text-ink">$34.80</p>
        </div>
      </div>
    </div>
  )
}

function Estado({ ctx }) {
  return (
    <div className="rounded-xl border border-zinc-300 bg-white shadow-sm">
      <div className="flex items-center justify-between gap-2 border-b border-zinc-200 px-3 py-2">
        <div>
          <p className="text-[10px] font-bold text-ink">ESTADO DE CUENTA</p>
          <p className="text-[7.5px] text-zinc-500">Ahorros ••2231 · jun–nov 2026 · documento ficticio</p>
        </div>
        <p className="num whitespace-nowrap text-[8px] text-zinc-500">Pág. 1 de 7</p>
      </div>
      <table className="w-full text-[9.5px]">
        <thead>
          <tr className="text-left text-zinc-500">
            <th className="px-3 py-1 font-medium">Mes</th>
            <th className="px-3 py-1 font-medium">Concepto</th>
            <th className="px-3 py-1 text-right font-medium">Depósitos</th>
          </tr>
        </thead>
        <tbody>
          {DEPOSITOS.map((d) => (
            <tr key={d.mes} className="border-t border-zinc-100">
              <td className="num px-3 py-[3px] text-zinc-600">{d.mes}</td>
              <td className="px-3 py-[3px] text-zinc-600">Depósitos recurrentes</td>
              <td className="px-3 py-[3px] text-right">
                <span className="num rounded-sm bg-brand-tint px-1 font-medium text-ink">{fmtUSD(d.monto, true)}</span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="flex items-center justify-between gap-3 border-t border-zinc-200 px-3 py-2.5">
        <p className="text-[9.5px] text-zinc-600">
          Sobregiros: <span className="num font-medium text-ink">0</span> · Pagos puntuales: <span className="num font-medium text-ink">18/18</span>
        </p>
        <p className="text-right">
          <span className={`${k} block`}>Promedio mensual</span>
          <span className="num text-[12px] font-semibold text-ink">
            <Det campo={ctx.campo('ingresos')} ctx={ctx}>$1,085.00</Det>
          </span>
        </p>
      </div>
    </div>
  )
}

const VISTAS = { cedula: Cedula, planilla: Planilla, estado: Estado }

/** Documento activo del visor con sus cajas OCR. `ctx`: { shown(id), campo(id) }. */
export default function CreditDoc({ doc, ctx }) {
  const Vista = VISTAS[doc]
  return <Vista ctx={ctx} />
}
