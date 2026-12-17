import { useEffect, useRef, useState } from 'react'
import { Check, MessageCircle, Pause, Play, RotateCcw, Send, SlidersHorizontal, UsersRound } from 'lucide-react'
import { miles, pct } from '../calc/finanzas.js'
import { CAMPANA, mensajeCampana, productoDemo } from '../demo/escenario.js'
import { campanaRespondida, convInicial, reiniciarConversacion, respuestaGuion } from '../demo/guion.js'
import { enviarCampana, leerVivo, vivoListo } from '../demo/vivo.js'
import { useSecuencia } from '../demo/tiempo.js'
import { useTienda } from '../estado/TiendaContext.jsx'
import { AvatarAndres, Iniciales } from '../ui/Avatar.jsx'
import { Foto } from '../ui/base.jsx'
import Campanas from '../ui/Campanas.jsx'
import { Avanzado, Control } from '../ui/Controles.jsx'
import Movil from '../ui/Movil.jsx'
import { CursorAgente, useManosAgente } from '../ui/Navegador.jsx'
import { ALTO_MOVIL } from './ConversacionDemo.jsx'

const FASES = ['Preparación', 'Envío', 'Recepción', 'Respuesta']
const TEXTO_FASE = [
  'El agente prepara la oferta para los socios autorizados.',
  'La campaña sale hacia los 10.000 socios que autorizaron recibir promociones.',
  'Andrés Torres recibe la oferta en su WhatsApp.',
  'Andrés lee la oferta y responde.',
]
const MUESTRA = ['Andrés Torres', 'María Fernanda Salazar', 'Daniel Cevallos', 'Carolina Vega', 'Lucía Morales', 'Esteban Ruiz', 'Gabriela Chávez', 'Rosa Quishpe', 'Jorge Andrade', 'Paola Zambrano', 'Santiago Paredes', 'Valeria Almeida']
const CORTES = [0, 2450, 6830, 10000]

/**
 * Campañas: qué producto promocionamos, a quién le llega y qué pasa al enviarlo.
 * Izquierda, la Cooperativa; derecha, el teléfono de Andrés. Ambos lados avanzan juntos.
 */
export default function CampanaDemo({ onIr }) {
  const { s, set, setReproduciendo, reinicios } = useTienda()
  const d = s.demo
  const p = productoDemo()
  const [pausado, setPausado] = useState(false)
  const seq = useSecuencia({ pausado })
  const agente = useManosAgente(seq.factor, { desplazar: false })
  const [fase, setFase] = useState(-1) // -1: sin animar · 0..3: fases · 4: terminada en esta visita
  const [cuenta, setCuenta] = useState(0)
  const [movil, setMovil] = useState(null) // { pantalla, mensajes, notificacion, borrador }
  const [mensajeVivo, setMensajeVivo] = useState(null)
  const [editar, setEditar] = useState(false)
  const [gestor, setGestor] = useState(false)
  const [errorVivo, setErrorVivo] = useState(null)
  // En vivo (modo elegido en Conversaciones y celular configurado): la campaña sale por WhatsApp real.
  const vivoActivo = d.ctrl.modo === 'vivo' && vivoListo(leerVivo())
  const mensaje = d.campana.mensaje ?? mensajeCampana()
  const [borradorMsj, setBorradorMsj] = useState(mensaje)
  const animando = fase >= 0 && fase < 4
  const enviada = d.campana.enviada

  useEffect(() => {
    seq.cancelar()
    agente.ocultar()
    setFase(-1)
    setMovil(null)
  }, [reinicios]) // eslint-disable-line react-hooks/exhaustive-deps

  const simular = () => {
    setEditar(false)
    setPausado(false)
    setErrorVivo(null)
    const cfgVivo = leerVivo()
    const enVivo = d.ctrl.modo === 'vivo' && vivoListo(cfgVivo)
    let envio = null
    seq.iniciar(async ({ esperar }) => {
      const m = agente.manos(esperar)
      const msjCampana = convInicial(mensaje).mensajes[0]
      try {
        // Fase 1: el agente prepara la oferta.
        setFase(0)
        setCuenta(0)
        setMovil({ pantalla: 'bloqueo', mensajes: [] })
        await esperar(300)
        await m.ir('[data-c="foto"]', { pausa: 350 })
        await m.ir('[data-c="producto"]', { pausa: 200 })
        await m.clic()
        await m.ir('[data-c="mensaje"]', { pausa: 100 })
        // Redacta el mensaje palabra por palabra: se lee como escritura, sin alargar la fase.
        const palabras = CAMPANA.resumen.split(' ')
        for (let i = 1; i <= palabras.length; i++) {
          setMensajeVivo(palabras.slice(0, i).join(' '))
          await esperar(85)
        }
        await esperar(250)
        await m.ir('[data-c="audiencia"]', { pausa: 450 })
        agente.ocultar()
        // Fase 2: envío masivo.
        setFase(1)
        await esperar(500)
        const pasos = 46
        for (let k = 1; k <= pasos; k++) {
          const t = k / pasos
          const suave = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2
          setCuenta(Math.round(suave * CAMPANA.audiencia))
          await esperar(105)
        }
        setCuenta(CAMPANA.audiencia)
        await esperar(500)
        // Fase 3: Andrés recibe la notificación.
        setFase(2)
        if (enVivo) envio = enviarCampana(cfgVivo).catch((e) => ({ error: e.message }))
        setMovil({ pantalla: 'bloqueo', mensajes: [], notificacion: { titulo: 'Cooperativa Politécnica', texto: '¿Estás pensando en comprar un vehículo?' } })
        await esperar(2000)
        setMovil({ pantalla: 'chat', mensajes: [msjCampana] })
        await esperar(1800)
        if (envio) {
          // En vivo responde la persona real desde su celular: la conversación espera su mensaje.
          const r = await envio
          if (r.error) setErrorVivo(r.error)
          else set((x) => ({ ...x, demo: { ...reiniciarConversacion({ ...x.demo, campana: { ...x.demo.campana, mensaje } }), vivo: { desde: r.desde }, ctrl: x.demo.ctrl, solicitud: x.demo.solicitud } }))
          setMovil(null)
          setMensajeVivo(null)
          setFase(4)
          return
        }
        // Fase 4: Andrés lee y responde.
        setFase(3)
        const r = respuestaGuion({ ...d, conv: convInicial(mensaje) })
        for (let i = 1; i <= r.texto.length; i++) {
          setMovil({ pantalla: 'chat', mensajes: [msjCampana], borrador: r.texto.slice(0, i) })
          await esperar(i < 4 ? 80 : 32)
        }
        await esperar(350)
        set((x) => ({ ...x, demo: { ...campanaRespondida({ ...x.demo, campana: { ...x.demo.campana, mensaje } }), ctrl: x.demo.ctrl, solicitud: x.demo.solicitud } }))
        setMovil(null)
        setMensajeVivo(null)
        setFase(4)
      } finally {
        agente.ocultar()
      }
    })
  }
  const guardarMensaje = () => {
    set((x) => ({ ...x, demo: { ...x.demo, campana: { ...x.demo.campana, mensaje: borradorMsj } } }))
    setEditar(false)
  }

  // Teléfono: durante la animación, lo que muestra la secuencia; si no, la conversación compartida.
  const tel = movil ?? (enviada ? { pantalla: 'chat', mensajes: d.conv.mensajes } : { pantalla: 'bloqueo', mensajes: [] })
  const respondio = d.conv.mensajes.some((m) => m.de === 'socio')
  const recibidos = fase >= 2 || (!animando && enviada)

  return (
    <div className="grid gap-6 px-4 pb-5 pt-4 lg:h-[calc(100dvh-56px)] lg:grid-cols-[minmax(0,1fr)_auto] lg:px-8" data-vista="campanas">
      <section ref={agente.marco} className="relative flex min-h-0 min-w-0 flex-col" aria-label="La Cooperativa">
        <div ref={agente.scroller} className="flex min-h-0 flex-1 flex-col">
          <h2 className="titulo mb-2 text-[15px] font-bold text-tn-deep">La Cooperativa</h2>

          {/* Campaña preparada */}
          <article className="grid overflow-hidden rounded-xl border border-[#DCE3EA] bg-white sm:grid-cols-[minmax(0,0.85fr)_minmax(0,1fr)]" data-campana>
            <div className="relative min-h-[180px]" data-c="foto">
              <Foto img={p.img} alt={p.nombre} grande prioridad className="absolute inset-0 h-full w-full" />
            </div>
            <div className="flex min-w-0 flex-col p-5 2xl:p-6">
              <p className="text-[13px] font-semibold text-muted">Campaña de WhatsApp · {CAMPANA.id}</p>
              <h1 className="mt-1 text-[26px] font-extrabold leading-tight text-tn-deep 2xl:text-[30px]">{CAMPANA.titulo}</h1>
              <p className="mt-1 text-[15px] font-semibold text-tn" data-c="producto">{p.nombre} · <span className="num">{pct(p.tasa)}</span> nominal anual referencial</p>
              <p className="mt-2.5 min-h-[44px] text-[16px] leading-snug text-ink" data-c="mensaje">{mensajeVivo ?? CAMPANA.resumen}</p>
              <div className="mt-auto flex flex-wrap items-center gap-3 pt-4">
                <span className="inline-flex h-9 items-center gap-2 rounded-lg bg-[#E9EEF4] px-3 text-[14.5px] font-semibold text-tn-deep" data-c="audiencia">
                  <UsersRound size={16} aria-hidden /> {CAMPANA.audienciaTexto}
                </span>
                <span className="ml-auto" />
                {!animando && (
                  <button type="button" onClick={() => setEditar((v) => !v)} className="inline-flex h-9 items-center gap-1.5 rounded-lg px-2 text-[14px] font-semibold text-muted hover:text-tn" aria-expanded={editar} data-editar-campana>
                    <SlidersHorizontal size={15} aria-hidden /> Editar campaña
                  </button>
                )}
                {!animando && !enviada && fase < 4 && (
                  <button type="button" onClick={simular} className="inline-flex h-11 items-center gap-2 rounded-lg bg-tn px-5 text-[15.5px] font-semibold text-white hover:bg-tn-deep" data-simular-envio>
                    <Send size={17} aria-hidden /> {vivoActivo ? 'Enviar campaña por WhatsApp' : 'Simular envío de campaña'}
                  </button>
                )}
              </div>
              {errorVivo && <p className="mt-2 text-[14px] text-tr" role="alert">No se pudo enviar por WhatsApp: {errorVivo}</p>}
            </div>
          </article>

          {editar && !animando && (
            <div className="mt-3 rounded-xl border border-[#DCE3EA] bg-white p-4" data-editor-campana>
              <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_260px]">
                <label className="block">
                  <span className="text-[14px] font-semibold text-ink">Mensaje de WhatsApp</span>
                  <textarea value={borradorMsj} onChange={(e) => setBorradorMsj(e.target.value)} rows={5} className="mt-1.5 w-full resize-none rounded-lg border border-[#CBD5DF] p-3 text-[14.5px] leading-snug text-ink outline-none focus:border-tn" />
                </label>
                <div className="text-[14px] text-ink">
                  <p className="font-semibold">Audiencia</p>
                  <p className="mt-1 text-muted">Socios que autorizaron recibir promociones. Quien pidió no recibirlas queda siempre fuera.</p>
                  <p className="mt-3 font-semibold">Respuestas rápidas</p>
                  <p className="mt-1 text-muted">Me interesa · Conocer otros productos · No recibir promociones</p>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <button type="button" onClick={() => setGestor(true)} className="h-9 rounded-lg px-2 text-[14px] font-semibold text-tn hover:bg-[#E9EEF4]">Abrir el gestor completo de campañas</button>
                <span className="ml-auto" />
                <button type="button" onClick={() => { setBorradorMsj(mensajeCampana()); }} className="h-9 rounded-lg px-3 text-[14px] font-semibold text-muted hover:text-ink">Restaurar</button>
                <button type="button" onClick={guardarMensaje} className="h-9 rounded-lg bg-tn px-4 text-[14px] font-semibold text-white">Guardar mensaje</button>
              </div>
            </div>
          )}

          {/* Envío */}
          <div className="mt-4 flex min-h-[260px] flex-1 flex-col rounded-xl border border-[#DCE3EA] bg-white p-5" data-envio>
            {fase < 0 && !enviada && (
              <div className="m-auto max-w-[520px] text-center">
                <p className="titulo text-[18px] font-bold text-ink">¿Qué pasa al enviarla?</p>
                <p className="mt-1.5 text-[15.5px] leading-relaxed text-muted">El agente prepara la oferta, la envía a los socios autorizados y atiende a quien responde. Pulse «Simular envío de campaña» para verlo.</p>
              </div>
            )}

            {(animando || fase === 4 || enviada) && (
              <>
                <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                  <ol className="flex flex-wrap items-center gap-1.5" aria-label="Fases del envío">
                    {FASES.map((f, i) => {
                      const hecho = !animando || i < fase
                      const actual = animando && i === fase
                      return (
                        <li key={f} className={`flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[13px] font-semibold ${actual ? 'bg-tn text-white' : hecho ? 'text-tn' : 'text-[#9AA8B5]'}`}>
                          {hecho && !actual ? <Check size={13} aria-hidden /> : <span className="num">{i + 1}</span>}
                          {f}
                        </li>
                      )
                    })}
                  </ol>
                  {animando && (
                    <Control icono={pausado ? Play : Pause} onClick={() => setPausado((v) => !v)} className="ml-auto h-8">
                      {pausado ? 'Continuar' : 'Pausar'}
                    </Control>
                  )}
                </div>
                <p className="mt-3 text-[17px] font-semibold text-ink" aria-live="polite" data-frase-fase>
                  {animando ? TEXTO_FASE[fase] : respondio ? 'Andrés respondió a la campaña.' : 'La campaña llegó a los 10.000 socios autorizados.'}
                </p>

                <div className="mt-4 grid min-h-0 flex-1 items-center gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
                  {/* Contador */}
                  <div>
                    <p className="num text-[44px] font-extrabold leading-none text-tn-deep 2xl:text-[54px]" data-contador>
                      {miles(animando && fase <= 1 ? cuenta : CAMPANA.audiencia)}
                      <span className="text-[24px] font-bold text-[#9AA8B5] 2xl:text-[28px]"> / {miles(CAMPANA.audiencia)}</span>
                    </p>
                    <p className="mt-1.5 text-[15px] font-semibold text-muted">Mensajes enviados</p>
                    <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-[#E9EEF4]">
                      <span className="block h-full rounded-full bg-tn transition-[width] duration-150" style={{ width: `${((animando && fase <= 1 ? cuenta : CAMPANA.audiencia) / CAMPANA.audiencia) * 100}%` }} />
                    </div>
                    <p className="num mt-2 flex justify-between text-[12.5px] text-[#9AA8B5]">
                      {CORTES.map((c) => <span key={c}>{miles(c)}</span>)}
                    </p>
                  </div>

                  {/* Muestra representativa de socios */}
                  <div className="relative">
                    {fase === 1 && <Foto img={p.img} alt="" className="env-pieza absolute left-[-64px] top-1/2 hidden h-10 w-14 -translate-y-1/2 rounded-md md:block" />}
                    <ul className="grid grid-cols-4 gap-x-2 gap-y-2 xl:grid-cols-6" aria-label="Algunos de los socios que reciben la campaña">
                      {MUESTRA.map((n, i) => {
                        const umbral = ((i + 1) / MUESTRA.length) * CAMPANA.audiencia * 0.92
                        const llego = (animando && fase <= 1 ? cuenta >= umbral : recibidos || fase >= 2)
                        const esAndres = i === 0
                        const destacado = esAndres && (fase >= 2 || (!animando && enviada))
                        return (
                          <li key={n} className={`flex flex-col items-center gap-1 rounded-lg px-1 py-1.5 transition-colors ${destacado ? 'bg-[#FFF8E1] ring-2 ring-ty' : ''}`} data-socio-muestra={esAndres ? 'andres' : undefined}>
                            <span className="relative">
                              {esAndres ? <AvatarAndres lado={38} /> : <Iniciales nombre={n} lado={38} i={i} />}
                              {llego && (
                                <span className="tn-entra absolute -bottom-0.5 -right-1 grid h-4 w-4 place-items-center rounded-full bg-[#0B6B3A] text-white" aria-label="Recibido">
                                  <Check size={10} strokeWidth={3} aria-hidden />
                                </span>
                              )}
                            </span>
                            <span className={`max-w-full truncate text-[11.5px] ${esAndres ? 'font-bold text-ink' : 'text-muted'}`}>{n.split(' ')[0]}</span>
                          </li>
                        )
                      })}
                    </ul>
                    {animando && <p className="mt-2 text-center text-[12.5px] text-muted">Muestra de los socios que reciben la campaña</p>}
                  </div>
                </div>

                {!animando && enviada && (
                  <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-[#E6EBF0] pt-4">
                    {respondio && <AvatarAndres lado={36} />}
                    <p className="text-[15px] text-ink">{respondio ? <><b>Andrés respondió a la campaña:</b> quiere calcular su cuota.</> : 'Esperando respuestas de los socios.'}</p>
                    <span className="ml-auto" />
                    <Control icono={RotateCcw} onClick={simular} data-repetir-envio>Repetir envío</Control>
                    <button type="button" onClick={() => { setReproduciendo(true); onIr('conversaciones') }} className="inline-flex h-10 items-center gap-2 rounded-lg bg-tn px-4 text-[15px] font-semibold text-white hover:bg-tn-deep" data-ver-conversacion>
                      <MessageCircle size={17} aria-hidden /> Ver conversación
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
        <CursorAgente c={agente.cursor} />
      </section>

      <section className="flex flex-col items-center" aria-label="Lo que recibe Andrés">
        <h2 className="titulo mb-2 text-[15px] font-bold text-tn-deep">Lo que recibe Andrés</h2>
        <Movil alto={ALTO_MOVIL} pantalla={tel.pantalla} mensajes={tel.mensajes} notificacion={tel.notificacion} borrador={tel.borrador} />
      </section>

      {gestor && (
        <Avanzado titulo="Gestor completo de campañas" onClose={() => setGestor(false)}>
          <Campanas />
        </Avanzado>
      )}
    </div>
  )
}
