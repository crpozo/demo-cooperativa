import { useEffect, useRef, useState } from 'react'
import { Bot, MessageCircle, SendHorizontal, UserRound, X } from 'lucide-react'
import * as E from '../tienda/estado/estado.js'
import { useTienda } from '../tienda/estado/TiendaContext.jsx'
import { descargarSimulacion } from '../tienda/pdfs.js'
import { Burbuja, Isotipo } from '../tienda/ui/Telefono.jsx'

/**
 * Conversación con el agente de la Cooperativa, como el chat típico de un sitio web: un panel fijo
 * a la derecha que deja ver y usar la página. En móvil ocupa la pantalla.
 * La comparten el Portal financiero y PoliMarket: es el mismo chatbot de servicios.
 */
export function ConsultaWhatsApp() {
  const { s, set, hacer } = useTienda()
  const id = s.ui.consulta
  const conv = id && s.convs[id]
  const caja = useRef(null)
  const [texto, setTexto] = useState('')
  const n = conv?.mensajes.length ?? 0
  useEffect(() => {
    caja.current?.scrollTo({ top: caja.current.scrollHeight, behavior: 'smooth' })
  }, [n, id])
  useEffect(() => {
    if (!conv) return
    const k = (e) => e.key === 'Escape' && set((x) => ({ ...x, ui: { ...x.ui, consulta: null } }))
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [!!conv]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!conv) return null
  const cerrar = () => set((x) => ({ ...x, ui: { ...x.ui, consulta: null } }))
  const ultimo = conv.mensajes.at(-1)
  const botones = ultimo?.de === 'agente' ? ultimo.botones ?? [] : []
  const enviar = (e) => {
    e.preventDefault()
    if (!texto.trim()) return
    hacer(E.enviar, id, { texto: texto.trim() })
    setTexto('')
  }
  return (
    <aside
      role="dialog"
      aria-label="Chat con el asistente de la Cooperativa"
      className="eco-pop fixed inset-0 z-[80] flex flex-col overflow-hidden bg-white sm:inset-auto sm:bottom-5 sm:right-5 sm:h-[min(640px,calc(100dvh-40px))] sm:w-[380px] sm:rounded-2xl sm:border sm:border-[#D9E0E7] sm:shadow-[0_24px_60px_-20px_rgba(6,25,43,0.5)]"
      style={{ transformOrigin: 'bottom right' }}
      data-chat-asistente
    >
      <header className="flex shrink-0 items-center gap-3 bg-tn-deep px-4 py-3 text-white">
        <Isotipo lado={34} />
        <span className="min-w-0 flex-1 leading-tight">
          <span className="block truncate text-[15px] font-bold">Asistente de la Cooperativa</span>
          <span className="flex items-center gap-1.5 text-[12.5px] text-white/75"><i className="h-2 w-2 rounded-full bg-[#25D366]" aria-hidden /> En línea · responde al instante</span>
        </span>
        <button type="button" onClick={cerrar} aria-label="Cerrar el chat" className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-white/85 hover:bg-white/10" data-cerrar-chat>
          <X size={18} aria-hidden />
        </button>
      </header>
      <div ref={caja} className="tn-wa-fondo min-h-0 flex-1 space-y-1.5 overflow-y-auto px-3 py-3" data-chat>
        <p className="mx-auto w-fit max-w-[92%] rounded-md bg-[#FFEECD] px-2 py-1 text-center text-[11px] leading-snug text-[#54656F] shadow-sm">Conversación simulada de demostración</p>
        {conv.mensajes.map((m, i) => <Burbuja key={i} m={m} onDoc={() => conv.sim && descargarSimulacion(conv.sim)} tam="text-[14px]" />)}
        {botones.length > 0 && (
          <div className="tn-entra grid max-w-[88%] gap-1 pt-0.5" data-respuestas>
            {botones.map((b) => (
              <button key={b.id + b.texto} type="button" onClick={() => {
                if (b.id === 'descargar' && conv.sim) descargarSimulacion(conv.sim)
                hacer(E.enviar, id, { boton: b.id, texto: b.texto })
              }} className="rounded-lg bg-white px-3 py-2 text-center text-[13.5px] font-semibold text-[#027EB5] shadow-[0_1px_0.5px_rgba(11,20,26,0.13)] transition-colors hover:bg-[#F0F7FA]" data-respuesta={b.id}>
                {b.texto}
              </button>
            ))}
          </div>
        )}
      </div>
      <form onSubmit={enviar} className="flex shrink-0 items-center gap-2 border-t border-[#E6EBF0] bg-white px-3 py-2.5">
        <input value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Escribe tu mensaje" aria-label="Escribir un mensaje" className="h-10 min-w-0 flex-1 rounded-full border border-[#D9E0E7] bg-[#F7F9FB] px-4 text-[14px] text-ink outline-none focus:border-tn focus:bg-white" data-escribir />
        <button type="submit" disabled={!texto.trim()} aria-label="Enviar" className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-tn text-white transition-colors hover:bg-tn-deep disabled:opacity-40">
          <SendHorizontal size={17} aria-hidden />
        </button>
      </form>
    </aside>
  )
}

/**
 * Acceso en un clic al agente de IA, en la esquina inferior derecha del Portal y de PoliMarket.
 * Complementa al buscador: abre el chat, WhatsApp o un asesor. Se oculta mientras el chat está abierto.
 * `socio` personaliza el saludo cuando el socio ya está identificado (PoliMarket).
 */
export default function AsistenteFlotante({ socio, oculto = false }) {
  const { s, set } = useTienda()
  const [abierto, setAbierto] = useState(false)
  const raiz = useRef(null)
  useEffect(() => {
    if (!abierto) return
    const fuera = (e) => !raiz.current?.contains(e.target) && setAbierto(false)
    const tecla = (e) => e.key === 'Escape' && setAbierto(false)
    document.addEventListener('mousedown', fuera)
    document.addEventListener('keydown', tecla)
    return () => {
      document.removeEventListener('mousedown', fuera)
      document.removeEventListener('keydown', tecla)
    }
  }, [abierto])
  if (s.ui.consulta || oculto) return null

  const abrir = (entrada) => {
    setAbierto(false)
    set((x) => E.abrirAsistenteGeneral(x, entrada, socio))
  }
  const opciones = [
    { icono: Bot, titulo: 'Chatear con el asistente', texto: 'Respuestas al instante, simulaciones y requisitos.', fn: () => abrir() },
    { icono: MessageCircle, titulo: 'Escribir por WhatsApp', texto: 'El mismo asistente, en tu WhatsApp.', fn: () => abrir() },
    { icono: UserRound, titulo: 'Hablar con un asesor', texto: 'Te contactamos en horario de atención.', fn: () => abrir({ boton: 'asesor', texto: 'Quisiera hablar con un asesor.' }) },
  ]

  return (
    <div ref={raiz} className="fixed bottom-5 right-5 z-[55] flex flex-col items-end gap-3 sm:bottom-6 sm:right-6" data-asistente-flotante>
      {abierto && (
        <div role="dialog" aria-label="¿Cómo te ayudamos?" className="eco-pop w-[320px] max-w-[calc(100vw-40px)] overflow-hidden rounded-xl border border-[#D9E0E7] bg-white shadow-[0_18px_44px_-18px_rgba(6,25,43,0.45)]" style={{ transformOrigin: 'bottom right' }}>
          <div className="flex items-start justify-between gap-3 bg-tn-deep px-4 py-3 text-white">
            <span>
              <span className="block text-[15.5px] font-bold">¿Cómo te ayudamos?</span>
              <span className="block text-[12.5px] text-white/70">Asistente virtual de la Cooperativa · 24 horas</span>
            </span>
            <button type="button" onClick={() => setAbierto(false)} aria-label="Cerrar" className="grid h-7 w-7 place-items-center rounded-md text-white/80 hover:bg-white/10">
              <X size={16} aria-hidden />
            </button>
          </div>
          <ul className="p-2">
            {opciones.map((o) => (
              <li key={o.titulo}>
                <button type="button" onClick={o.fn} className="flex w-full items-start gap-3 rounded-lg px-2.5 py-2.5 text-left transition-colors hover:bg-[#F1F5F9]" data-asistente-opcion={o.titulo}>
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-[#E9EEF4] text-tn"><o.icono size={18} aria-hidden /></span>
                  <span>
                    <span className="block text-[14.5px] font-semibold text-ink">{o.titulo}</span>
                    <span className="block text-[12.5px] text-muted">{o.texto}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
          <p className="border-t border-[#E6EBF0] px-4 py-2 text-[11.5px] text-muted">Demostración: la conversación es simulada y no envía mensajes reales.</p>
        </div>
      )}
      <button
        type="button"
        onClick={() => setAbierto((v) => !v)}
        aria-expanded={abierto}
        aria-haspopup="dialog"
        className="inline-flex h-14 items-center gap-2.5 rounded-full bg-tn px-4 text-white shadow-[0_10px_28px_-10px_rgba(7,59,99,0.75)] transition-transform hover:scale-[1.03] hover:bg-tn-deep active:scale-[0.98] sm:px-5"
        data-asistente-boton
      >
        {abierto ? <X size={22} aria-hidden /> : <Bot size={22} aria-hidden />}
        <span className="hidden text-[15px] font-semibold sm:inline">{abierto ? 'Cerrar' : '¿Te ayudamos?'}</span>
        <span className="sr-only sm:hidden">Abrir el asistente</span>
      </button>
    </div>
  )
}
