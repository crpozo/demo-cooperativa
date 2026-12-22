import { useEffect, useRef, useState } from 'react'
import { BadgeCheck, CheckCheck, ChevronLeft, CircleCheck, FileText, Mic, MoreVertical, Phone, Play, SendHorizontal, Video } from 'lucide-react'
import { pct, usd } from '../calc/finanzas.js'
import { producto } from '../datos/catalogo.js'
import { filasSimulacion } from '../pdfs.js'
import { Foto } from './base.jsx'
import DocumentoCotizacion from './Cotizacion.jsx'

const BASE = import.meta.env.BASE_URL

const Isotipo = ({ lado = 34 }) => (
  <span className="grid shrink-0 place-items-center overflow-hidden rounded-full bg-tn-deep" style={{ width: lado, height: lado }} aria-hidden>
    <span className="block overflow-hidden" style={{ height: lado * 0.62, width: lado * 0.59 }}>
      <img src={`${BASE}logo-coac.svg`} alt="" className="h-full w-auto max-w-none" />
    </span>
  </span>
)

const Hora = ({ m, propio }) => (
  <span className="num float-right ml-2 mt-1.5 inline-flex translate-y-0.5 items-center gap-0.5 text-[10.5px] text-[#667781]">
    {m.hora}
    {propio && <CheckCheck size={14} className={m.leido === false ? 'text-[#8696A0]' : 'text-[#53BDEB]'} aria-label={m.leido === false ? 'Entregado' : 'Leído'} />}
  </span>
)

const ONDA = [5, 9, 14, 8, 12, 16, 10, 6, 13, 17, 9, 12, 7, 15, 11, 6, 10, 14, 8, 12, 16, 9, 6, 11, 13, 7, 10, 5]

export function Burbuja({ m, onDoc, compacto, tam }) {
  const propio = m.de === 'socio'
  const t = tam ?? (compacto ? 'text-[12.5px]' : 'text-[14.5px]')
  if (m.de === 'sistema') return <p className="mx-auto my-1 w-fit rounded-md bg-white/90 px-2.5 py-1 text-[11.5px] font-medium text-[#54656F] shadow-sm">{m.texto}</p>
  const p = m.productoId && producto(m.productoId)
  return (
    <div className={`tn-entra flex ${propio ? 'justify-end' : ''}`}>
      <div className={`relative max-w-[88%] rounded-lg px-2.5 py-1.5 leading-snug text-[#111B21] shadow-[0_1px_0.5px_rgba(11,20,26,0.13)] ${t} ${propio ? 'rounded-tr-none bg-[#D9FDD3]' : 'rounded-tl-none bg-white'}`}>
        {m.tipo === 'campana' && m.img && <Foto img={m.img} alt={m.titular ?? 'Campaña'} className="-mx-1.5 -mt-0.5 mb-1.5 aspect-[16/9] w-[calc(100%+12px)] max-w-none rounded-md" />}
        {m.tipo === 'campana' && m.titular && <p className="mb-1 font-semibold">{m.titular}</p>}
        {m.tipo === 'producto' && p && (
          <div className="-mx-1 mb-1.5 flex items-center gap-2.5 overflow-hidden rounded-md bg-[#F0F2F5]">
            <Foto img={p.img} alt="" className="h-14 w-16 shrink-0" />
            <span className="min-w-0 pr-2">
              <span className="block truncate font-semibold">{p.nombre}</span>
              {p.tasaTexto && <span className="num block truncate text-[12px] text-[#54656F]">{p.tasaTexto}</span>}
            </span>
          </div>
        )}
        {m.tipo === 'voz' ? (
          <div className="flex min-w-[210px] items-center gap-2.5 py-1">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#00A884] text-white">
              <Play size={15} fill="currentColor" aria-hidden />
            </span>
            <span className="flex h-6 flex-1 items-center gap-[2px]" aria-hidden>
              {ONDA.map((h, i) => (
                <i key={i} className="w-[2.5px] rounded-full bg-[#7C8C95]" style={{ height: h }} />
              ))}
            </span>
            <span className="num text-[11.5px] text-[#667781]">{m.duracion}</span>
          </div>
        ) : (
          <p className="whitespace-pre-wrap break-words">{m.texto}</p>
        )}
        {m.tipo === 'voz' && <p className="mt-1 border-t border-black/10 pt-1 text-[12.5px] italic text-[#54656F]">Transcripción de ejemplo: «{m.texto}»</p>}
        {m.tipo === 'sim' && m.sim && (
          <div className="mt-2 overflow-hidden rounded-md border border-[#D8E0E7] bg-[#F7F9FB]" data-sim>
            <p className="bg-tn px-2.5 py-1.5 text-[12px] font-semibold text-white">Simulación ilustrativa · {producto(m.sim.productoId).nombre}</p>
            <dl className="px-2.5 py-1">
              {filasSimulacion(m.sim).map(([k, v], i, a) => (
                <div key={k} className={`flex justify-between gap-3 py-1 ${i ? 'border-t border-[#E6EBF0]' : ''}`}>
                  <dt className="text-[12.5px] text-[#54656F]">{k}</dt>
                  <dd className={`num text-right font-semibold ${/estimad[ao]$/.test(k) && (i === a.length - 1 || /Cuota/.test(k)) ? 'text-[15px] text-tn' : 'text-[13px]'}`}>{v}</dd>
                </div>
              ))}
            </dl>
            <p className="border-t border-[#E6EBF0] px-2.5 py-1.5 text-[11px] leading-snug text-[#667781]">{m.sim.tipo === 'credito' ? 'No incluye seguros, impuestos ni otros cargos. No es una aprobación.' : 'Estimación con la tasa referencial vigente. No es un rendimiento garantizado.'}</p>
          </div>
        )}
        {m.tipo === 'comparacion' && (
          <div className="mt-2 overflow-hidden rounded-md border border-[#D8E0E7] bg-[#F7F9FB]" data-comparacion>
            <table className="num w-full text-right text-[12.5px]">
              <thead>
                <tr className="bg-tn text-[11.5px] text-white">
                  <th className="px-2.5 py-1.5 text-left font-semibold">Plazo</th>
                  <th className="px-2.5 py-1.5 font-semibold">{m.columnas?.[0] ?? 'Cuota'}</th>
                  {!m.soloCuota && <th className="px-2.5 py-1.5 font-semibold">{m.columnas?.[1] ?? 'Interés total'}</th>}
                </tr>
              </thead>
              <tbody>
                {m.filas.map((f) => (
                  <tr key={f.etiqueta} className="border-t border-[#E6EBF0]">
                    <td className="px-2.5 py-1.5 text-left">{f.etiqueta}</td>
                    <td className="px-2.5 py-1.5 text-[13.5px] font-bold text-tn">{f.texto1 ?? usd(f.cuota, 2)}</td>
                    {!m.soloCuota && <td className="px-2.5 py-1.5">{f.texto2 ?? usd(f.interes, 2)}</td>}
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="border-t border-[#E6EBF0] px-2.5 py-1.5 text-[11px] leading-snug text-[#667781]">{m.nota}</p>
          </div>
        )}
        {m.cotizacion && <DocumentoCotizacion c={m.cotizacion} />}
        {m.tipo === 'doc' && !m.cotizacion && (
          <button type="button" onClick={() => onDoc?.(m)} className="mt-1.5 flex w-full items-center gap-2.5 rounded-md bg-[#F0F2F5] px-2.5 py-2 text-left hover:bg-[#E4E8EC]" data-doc>
            <FileText size={26} className="shrink-0 text-[#D93025]" aria-hidden />
            <span className="min-w-0">
              <span className="block truncate text-[13px] font-semibold">{m.archivo}</span>
              <span className="block text-[11.5px] text-[#667781]">PDF · Toque para descargar</span>
            </span>
          </button>
        )}
        {m.tipo === 'confirmacion' && (
          <p className="mt-1.5 flex items-center gap-1.5 rounded-md bg-[#E7F6EC] px-2 py-1.5 text-[12.5px] font-semibold text-[#0B6B3A]">
            <CircleCheck size={15} aria-hidden /> Referencia {m.ref}
          </p>
        )}
        <Hora m={m} propio={propio} />
      </div>
    </div>
  )
}

/**
 * WhatsApp simulado de alta fidelidad. No hay conexión real: es una maqueta interactiva.
 * `mensajes`: los de la conversación · `botones`: respuestas rápidas del último mensaje.
 */
export default function Telefono({ mensajes, escribiendo = false, botones = [], onBoton, onTexto, onVoz, onDoc, sugerencia, estado = 'Cuenta de empresa', compacto = false, className = '', inactivo = false, pie }) {
  const fin = useRef(null)
  const [texto, setTexto] = useState('')
  useEffect(() => {
    const caja = fin.current?.parentElement
    if (caja) caja.scrollTo({ top: caja.scrollHeight, behavior: 'smooth' })
  }, [mensajes.length, escribiendo, botones.length])
  const enviar = (e) => {
    e.preventDefault()
    if (!texto.trim()) return
    onTexto?.(texto.trim())
    setTexto('')
  }
  return (
    <div className={`flex flex-col rounded-[38px] border-[8px] border-[#0F1419] bg-[#0F1419] shadow-[0_24px_48px_-28px_rgba(8,43,73,0.55)] ${className}`} data-telefono>
      <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden rounded-[30px] bg-white">
        <span className="absolute left-1/2 top-1.5 z-10 h-4 w-20 -translate-x-1/2 rounded-full bg-[#0F1419]" aria-hidden />
        <header className={`flex items-center gap-2 bg-[#008069] px-2 pb-2 text-white ${compacto ? 'pt-6' : 'pt-7'}`}>
          <ChevronLeft size={20} className="shrink-0 opacity-90" aria-hidden />
          <Isotipo lado={compacto ? 30 : 36} />
          <span className="min-w-0 flex-1 leading-tight">
            <span className={`flex items-center gap-1 font-semibold ${compacto ? 'text-[13.5px]' : 'text-[15.5px]'}`}>
              <span className="truncate">Cooperativa Politécnica</span>
              <BadgeCheck size={compacto ? 13 : 15} className="shrink-0 text-[#D9FDD3]" aria-label="Cuenta de empresa" />
            </span>
            <span className={`block truncate text-white/85 ${compacto ? 'text-[11px]' : 'text-[12.5px]'}`}>{escribiendo ? 'escribiendo…' : estado}</span>
          </span>
          {!compacto && (
            <>
              <Video size={18} className="opacity-90" aria-hidden />
              <Phone size={16} className="opacity-90" aria-hidden />
              <MoreVertical size={18} className="opacity-90" aria-hidden />
            </>
          )}
        </header>
        <div className="tn-wa-fondo no-scrollbar min-h-0 flex-1 space-y-1.5 overflow-y-auto px-2.5 py-2.5">
          <p className="mx-auto w-fit rounded-md bg-[#FFEECD] px-2.5 py-1 text-center text-[11.5px] leading-snug text-[#54656F] shadow-sm">Entorno simulado · No es una conversación real de WhatsApp</p>
          {mensajes.map((m, i) => (
            <Burbuja key={i} m={m} onDoc={onDoc} compacto={compacto} />
          ))}
          {escribiendo && (
            <div className="flex">
              <span className="flex items-center gap-1 rounded-lg rounded-tl-none bg-white px-3 py-2.5 shadow-sm" aria-label="El agente está escribiendo">
                <i className="typing-dot" />
                <i className="typing-dot [animation-delay:150ms]" />
                <i className="typing-dot [animation-delay:300ms]" />
              </span>
            </div>
          )}
          {botones.length > 0 && !escribiendo && (
            <div className="tn-entra grid gap-1 pt-0.5" data-respuestas>
              {botones.map((b) => (
                <button key={b.id + b.texto} type="button" disabled={inactivo} onClick={() => onBoton?.(b)} className={`rounded-lg bg-white px-3 text-center font-semibold text-[#027EB5] shadow-[0_1px_0.5px_rgba(11,20,26,0.13)] transition-colors enabled:hover:bg-[#F0F7FA] ${compacto ? 'py-1.5 text-[12.5px]' : 'py-2 text-[14.5px]'}`}>
                  {b.texto}
                </button>
              ))}
            </div>
          )}
          <div ref={fin} />
        </div>
        {sugerencia && !inactivo && (
          <button type="button" onClick={() => onTexto?.(sugerencia)} className="border-t border-[#E6EBF0] bg-[#FFF8E1] px-3 py-2 text-left text-[13px] leading-snug text-[#5C4300] hover:bg-[#FFF1C2]" data-sugerencia>
            <span className="font-semibold">Mensaje sugerido · toque para enviar:</span> {sugerencia}
          </button>
        )}
        {pie}
        {!compacto && (
          <form onSubmit={enviar} className="flex items-center gap-1.5 bg-[#F0F2F5] px-2 py-2">
            <input
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
              disabled={inactivo}
              placeholder="Escribe un mensaje"
              aria-label="Escribe un mensaje como el socio"
              data-escribir
              className="h-10 min-w-0 flex-1 rounded-full bg-white px-4 text-[14.5px] text-[#111B21] outline-none placeholder:text-[#8696A0]"
            />
            {texto.trim() ? (
              <button type="submit" aria-label="Enviar" className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#00A884] text-white">
                <SendHorizontal size={18} aria-hidden />
              </button>
            ) : (
              <button type="button" onClick={onVoz} disabled={inactivo || !onVoz} aria-label="Enviar una nota de voz de ejemplo" title="Nota de voz de ejemplo" data-voz className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#00A884] text-white disabled:opacity-50">
                <Mic size={18} aria-hidden />
              </button>
            )}
          </form>
        )}
      </div>
    </div>
  )
}

export { Isotipo }
export const tasaCorta = (p) => (p?.tasa != null ? pct(p.tasa) : null)
