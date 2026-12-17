import { useState } from 'react'
import { Send } from 'lucide-react'
import { URL_SERVICIO, estadoServicio } from '../demo/vivo.js'

const PLANTILLA = { APPROVED: 'aprobada', PENDING: 'en revisión por Meta', REJECTED: 'rechazada por Meta', NO_EXISTE: 'no encontrada' }

/**
 * Configuración de la demo en vivo: celular autorizado, PIN del presentador y nombre del socio.
 * Se guarda solo en este navegador. Desde aquí se envía la campaña real al celular.
 */
export default function PanelVivo({ cfg, onCfg, onEnviar, onClose, enviando }) {
  const [v, setV] = useState(cfg)
  const [prueba, setPrueba] = useState(null)
  const listo = Boolean(URL_SERVICIO && v.pin && v.telefono)
  const guardar = () => onCfg(v)

  const probar = async () => {
    guardar()
    setPrueba({ texto: 'Conectando…' })
    try {
      const r = await estadoServicio(v)
      setPrueba({ ok: r.plantilla === 'APPROVED', texto: `Conectado. Plantilla ${PLANTILLA[r.plantilla] ?? r.plantilla}. Celulares autorizados: ${r.autorizados.length ? r.autorizados.join(', ') : 'ninguno'}.` })
    } catch (e) {
      setPrueba({ error: true, texto: e.message })
    }
  }

  const campo = (k, etiqueta, props = {}) => (
    <label className="block text-[13.5px] font-semibold text-ink">
      {etiqueta}
      <input value={v[k]} onChange={(e) => setV((x) => ({ ...x, [k]: e.target.value }))} className="mt-1 h-9 w-full rounded-lg border border-[#CBD5DF] bg-white px-2.5 text-[14px] font-normal outline-none focus:border-tn" {...props} />
    </label>
  )

  return (
    <div className="absolute right-0 top-11 z-50 w-[360px] rounded-xl border border-[#DCE3EA] bg-white p-4 shadow-xl" data-panel-vivo>
      <p className="titulo text-[15px] font-bold text-ink">WhatsApp en vivo</p>
      <p className="mt-0.5 text-[13px] leading-snug text-muted">La campaña y las respuestas del agente llegan a un celular real autorizado para la demo. Nunca a socios.</p>
      {!URL_SERVICIO && <p className="mt-2 rounded-lg bg-[#FDECEA] px-2.5 py-2 text-[13px] text-tr">Falta la dirección del servicio de WhatsApp en esta versión de la página.</p>}
      <div className="mt-3 space-y-2.5">
        {campo('telefono', 'Celular de la demo', { inputMode: 'tel', placeholder: '099 123 4567', autoComplete: 'off' })}
        {campo('pin', 'PIN del presentador', { type: 'password', inputMode: 'numeric', autoComplete: 'off' })}
        {campo('nombre', 'Nombre en el saludo', { maxLength: 40 })}
      </div>
      {prueba && <p className={`mt-2.5 text-[13px] leading-snug ${prueba.error ? 'text-tr' : prueba.ok ? 'text-[#0B6B3A]' : 'text-muted'}`} aria-live="polite">{prueba.texto}</p>}
      <div className="mt-4 flex items-center justify-end gap-2">
        <button type="button" onClick={() => { guardar(); onClose() }} className="h-9 rounded-lg px-3 text-[14px] font-semibold text-tn hover:bg-[#E9EEF4]">Cerrar</button>
        <button type="button" disabled={!listo} onClick={probar} className="h-9 rounded-lg border border-[#CBD5DF] px-3 text-[14px] font-semibold text-ink hover:border-tn hover:text-tn disabled:opacity-40">Probar</button>
        <button type="button" disabled={!listo || enviando} onClick={() => { guardar(); onEnviar(v) }} className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-tn px-3 text-[14px] font-semibold text-white disabled:opacity-40" data-enviar-vivo>
          <Send size={15} aria-hidden /> Enviar campaña
        </button>
      </div>
    </div>
  )
}
