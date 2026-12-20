import { useEffect, useRef, useState } from 'react'
import { Bot, MessageCircle, UserRound, X } from 'lucide-react'
import * as E from '../tienda/estado/estado.js'
import { useTienda } from '../tienda/estado/TiendaContext.jsx'
import { descargarSimulacion } from '../tienda/pdfs.js'
import { Btn } from '../tienda/ui/base.jsx'
import Movil from '../tienda/ui/Movil.jsx'

/**
 * Conversación con el agente de la Cooperativa en el teléfono de la demostración (WhatsApp simulado).
 * La comparten el Portal financiero y PoliMarket: es el mismo chatbot de servicios.
 */
export function ConsultaWhatsApp() {
  const { s, set, hacer } = useTienda()
  const id = s.ui.consulta
  const conv = id && s.convs[id]
  if (!conv) return null
  const cerrar = () => set((x) => ({ ...x, ui: { ...x.ui, consulta: null } }))
  const ultimo = conv.mensajes.at(-1)
  return (
    <div className="fixed inset-0 z-[80] grid place-items-center bg-tn-deep/55 p-4" onMouseDown={(e) => e.target === e.currentTarget && cerrar()} role="dialog" aria-label="Conversación con el asistente de la Cooperativa">
      <div className="flex flex-col items-center gap-3">
        <Movil
          alto="min(640px, calc(100dvh - 90px))"
          mensajes={conv.mensajes}
          botones={ultimo?.de === 'agente' ? ultimo.botones ?? [] : []}
          interactivo
          onBoton={(b) => hacer(E.enviar, id, { boton: b.id, texto: b.texto })}
          onTexto={(texto) => hacer(E.enviar, id, { texto })}
          onDoc={() => conv.sim && descargarSimulacion(conv.sim)}
        />
        <Btn variante="oscuro" tam="sm" onClick={cerrar}>Cerrar</Btn>
      </div>
    </div>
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
