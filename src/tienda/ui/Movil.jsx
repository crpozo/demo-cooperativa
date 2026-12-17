import { useEffect, useRef, useState } from 'react'
import { BadgeCheck, Camera, ChevronLeft, Mic, Paperclip, Phone, SendHorizontal, Smile } from 'lucide-react'
import { Burbuja, Isotipo } from './Telefono.jsx'

const BASE = import.meta.env.BASE_URL

/** Barra de estado del teléfono: hora, señal, wifi y batería. */
function BarraEstado({ hora = '10:14', clara = false }) {
  const c = clara ? '#fff' : '#111B21'
  return (
    <div className="relative z-20 flex h-[34px] shrink-0 items-center justify-between px-6 pt-1 text-[12.5px] font-semibold" style={{ color: c }}>
      <span className="num">{hora}</span>
      <span className="flex items-center gap-1.5" aria-hidden>
        <svg width="16" height="11" viewBox="0 0 16 11">
          {[3, 5.5, 8, 10.5].map((h, i) => <rect key={i} x={i * 4} y={11 - h} width="3" height={h} rx="0.8" fill={c} />)}
        </svg>
        <svg width="15" height="11" viewBox="0 0 15 11" fill={c}>
          <path d="M7.5 10.6 5.3 8.3a3.1 3.1 0 0 1 4.4 0Z" />
          <path d="M3.4 6.4a5.8 5.8 0 0 1 8.2 0l-1.2 1.2a4.1 4.1 0 0 0-5.8 0Z" />
          <path d="M1.4 4.4a8.6 8.6 0 0 1 12.2 0l-1.2 1.2a6.9 6.9 0 0 0-9.8 0Z" />
        </svg>
        <svg width="25" height="12" viewBox="0 0 25 12">
          <rect x="0.5" y="0.5" width="21" height="11" rx="3.2" fill="none" stroke={c} strokeOpacity="0.45" />
          <rect x="2" y="2" width="15" height="8" rx="2" fill={c} />
          <rect x="22.6" y="4" width="1.6" height="4" rx="0.8" fill={c} fillOpacity="0.45" />
        </svg>
      </span>
    </div>
  )
}

/** Pantalla de bloqueo con la notificación de WhatsApp. */
function Bloqueo({ notificacion, onAbrir }) {
  return (
    <div className="absolute inset-0 flex flex-col">
      <img src={`${BASE}tienda/vehiculo-s.webp`} alt="" className="absolute inset-0 h-full w-full scale-110 object-cover blur-[2px]" />
      <span className="absolute inset-0 bg-[#06121e]/55" aria-hidden />
      <BarraEstado clara />
      <div className="relative z-10 mt-6 text-center text-white">
        <p className="text-[13px] font-medium text-white/85">martes, 16 de diciembre</p>
        <p className="num mt-0.5 text-[64px] font-semibold leading-none tracking-tight">10:14</p>
      </div>
      {notificacion && (
        <button type="button" onClick={onAbrir} className="mv-notif relative z-10 mx-3 mt-6 flex items-start gap-2.5 rounded-[18px] bg-white/80 p-3 text-left shadow-lg backdrop-blur-md" data-notificacion>
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-[9px] bg-[#25D366]" aria-hidden>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="#fff"><path d="M12 2.2A9.8 9.8 0 0 0 3.5 16.9L2.2 21.8l5-1.3A9.8 9.8 0 1 0 12 2.2Zm0 1.8a8 8 0 1 1-4.1 14.9l-.3-.2-3 .8.8-2.9-.2-.3A8 8 0 0 1 12 4Z" /></svg>
          </span>
          <span className="min-w-0 flex-1">
            <span className="flex items-center justify-between text-[11.5px] text-[#3b4a54]">
              <span className="font-semibold uppercase tracking-wide">WhatsApp</span>
              <span>ahora</span>
            </span>
            <span className="mt-0.5 block text-[13.5px] font-semibold text-[#111B21]">{notificacion.titulo}</span>
            <span className="block text-[13px] leading-snug text-[#3b4a54]">{notificacion.texto}</span>
          </span>
        </button>
      )}
      <span className="relative z-10 mt-auto mb-7 text-center text-[12px] text-white/70">Desliza hacia arriba para abrir</span>
    </div>
  )
}

/**
 * Teléfono realista (proporción 9:19,5). Se usa igual en Campañas y en Conversaciones.
 * Muestra solo lo que ve el socio: nunca información interna de la Cooperativa.
 *
 * - `pantalla`: 'bloqueo' | 'chat'
 * - `borrador`: texto que el socio está escribiendo (reproducción automática)
 * - `interactivo`: el presentador puede tocar las respuestas rápidas o escribir como el socio
 */
export default function Movil({ pantalla = 'chat', mensajes = [], escribiendo = false, borrador = '', botones = [], onBoton, onTexto, onDoc, interactivo = false, notificacion, onNotificacion, alto, aviso = 'Simulación de demostración · no es WhatsApp real', className = '' }) {
  const caja = useRef(null)
  const [texto, setTexto] = useState('')
  useEffect(() => {
    const el = caja.current
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' })
  }, [mensajes.length, escribiendo, botones.length, pantalla])
  const enviar = (e) => {
    e.preventDefault()
    if (!texto.trim() || !interactivo) return
    onTexto?.(texto.trim())
    setTexto('')
  }
  const escrito = borrador || texto
  return (
    <div className={`movil relative mx-auto shrink-0 ${className}`} style={alto ? { '--mv-alto': alto } : undefined} data-movil>
      {/* Botones laterales */}
      <span className="absolute -left-[3px] top-[18%] h-[7%] w-[3px] rounded-l bg-[#2a2f35]" aria-hidden />
      <span className="absolute -left-[3px] top-[27%] h-[7%] w-[3px] rounded-l bg-[#2a2f35]" aria-hidden />
      <span className="absolute -right-[3px] top-[22%] h-[11%] w-[3px] rounded-r bg-[#2a2f35]" aria-hidden />
      <div className="h-full w-full rounded-[44px] bg-[#16191d] p-[8px] shadow-[0_28px_50px_-24px_rgba(8,20,35,0.55),inset_0_0_0_1.5px_#3a3f46]">
        <div className="relative flex h-full w-full flex-col overflow-hidden rounded-[36px] bg-[#EFEAE2]">
          {/* Cámara frontal */}
          <span className="absolute left-1/2 top-[9px] z-30 h-[22px] w-[78px] -translate-x-1/2 rounded-full bg-black" aria-hidden />
          {pantalla === 'bloqueo' ? (
            <Bloqueo notificacion={notificacion} onAbrir={onNotificacion} />
          ) : (
            <>
              <div className="bg-[#008069] text-white">
                <BarraEstado clara />
                <header className="flex items-center gap-1.5 px-1.5 pb-2 pt-0.5">
                  <ChevronLeft size={22} className="shrink-0" aria-hidden />
                  <Isotipo lado={30} />
                  <span className="ml-0.5 min-w-0 flex-1 leading-tight">
                    <span className="flex items-center gap-1 text-[13px] font-semibold tracking-[-0.01em]">
                      <span className="truncate">Cooperativa Politécnica</span>
                      <BadgeCheck size={14} className="shrink-0 text-[#D9FDD3]" aria-label="Cuenta de empresa verificada" />
                    </span>
                    <span className="block truncate text-[11.5px] text-white/85" data-estado-chat>{escribiendo ? 'escribiendo…' : 'en línea'}</span>
                  </span>
                  <Phone size={15} className="ml-1 mr-2 shrink-0 opacity-95" aria-hidden />
                </header>
              </div>
              <div ref={caja} className="tn-wa-fondo no-scrollbar min-h-0 flex-1 space-y-1.5 overflow-y-auto px-2 py-2" data-chat>
                <p className="mx-auto w-fit rounded-md bg-white/90 px-2 py-0.5 text-[11px] font-medium text-[#54656F] shadow-sm">Hoy</p>
                <p className="mx-auto w-fit max-w-[92%] rounded-md bg-[#FFEECD] px-2 py-1 text-center text-[10.5px] leading-snug text-[#54656F] shadow-sm">{aviso}</p>
                {mensajes.map((m, i) => (
                  <Burbuja key={i} m={m} onDoc={onDoc} tam="text-[13px]" />
                ))}
                {escribiendo && (
                  <div className="flex">
                    <span className="flex items-center gap-1 rounded-lg rounded-tl-none bg-white px-3 py-2.5 shadow-sm" aria-label="La Cooperativa está escribiendo">
                      <i className="typing-dot" />
                      <i className="typing-dot [animation-delay:150ms]" />
                      <i className="typing-dot [animation-delay:300ms]" />
                    </span>
                  </div>
                )}
                {botones.length > 0 && !escribiendo && (
                  <div className="tn-entra grid max-w-[88%] gap-1 pt-0.5" data-respuestas>
                    {botones.map((b) => (
                      <button key={b.id + b.texto} type="button" disabled={!interactivo} onClick={() => onBoton?.(b)} className="rounded-lg bg-white px-3 py-[7px] text-center text-[13px] font-semibold text-[#027EB5] shadow-[0_1px_0.5px_rgba(11,20,26,0.13)] transition-colors enabled:hover:bg-[#F0F7FA] disabled:cursor-default" data-respuesta={b.id}>
                        {b.texto}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <form onSubmit={enviar} className="flex items-end gap-1.5 bg-transparent px-1.5 pb-[22px] pt-1.5">
                <span className={`flex min-h-[40px] min-w-0 flex-1 items-center gap-2 rounded-[22px] bg-white px-3 shadow-sm ${borrador ? 'ring-2 ring-[#00A884]/40' : ''}`}>
                  <Smile size={19} className="shrink-0 text-[#54656F]" aria-hidden />
                  {borrador ? (
                    <span className="min-w-0 flex-1 py-2 text-[13.5px] leading-snug text-[#111B21]" data-borrador>{borrador}<span className="mv-caret" aria-hidden /></span>
                  ) : (
                    <input
                      value={texto}
                      onChange={(e) => setTexto(e.target.value)}
                      disabled={!interactivo}
                      placeholder="Mensaje"
                      aria-label="Escribir como Andrés"
                      data-escribir
                      className="h-10 min-w-0 flex-1 bg-transparent text-[13.5px] text-[#111B21] outline-none placeholder:text-[#8696A0]"
                    />
                  )}
                  {!escrito && <Paperclip size={17} className="shrink-0 -rotate-45 text-[#54656F]" aria-hidden />}
                  {!escrito && <Camera size={18} className="shrink-0 text-[#54656F]" aria-hidden />}
                </span>
                <button type={escrito ? 'submit' : 'button'} disabled={!interactivo && !borrador} aria-label={escrito ? 'Enviar' : 'Nota de voz'} className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#00A884] text-white">
                  {escrito ? <SendHorizontal size={18} aria-hidden /> : <Mic size={18} aria-hidden />}
                </button>
              </form>
            </>
          )}
          <span className="absolute bottom-[7px] left-1/2 z-30 h-[4px] w-[34%] -translate-x-1/2 rounded-full bg-black/80" aria-hidden />
        </div>
      </div>
    </div>
  )
}
