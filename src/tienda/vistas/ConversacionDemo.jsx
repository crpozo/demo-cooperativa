import { useCallback, useEffect, useRef, useState } from 'react'
import { Gauge, Pause, Play, RotateCcw, SlidersHorizontal, UserRound, Zap } from 'lucide-react'
import { aplicar, esperaSocio, reiniciarConversacion, respuestaGuion, responder } from '../demo/guion.js'
import { ejecutarPaso } from '../demo/pasos.js'
import { registroSolicitud } from '../demo/escenario.js'
import { descargarComprobante } from '../demo/comprobante.js'
import { useSecuencia } from '../demo/tiempo.js'
import { useTienda } from '../estado/TiendaContext.jsx'
import Conversaciones from '../ui/Conversaciones.jsx'
import { Alternar, Avanzado, Control, EditorDatos } from '../ui/Controles.jsx'
import Movil from '../ui/Movil.jsx'
import Navegador, { useManosAgente } from '../ui/Navegador.jsx'

const MODOS = [
  { id: 'auto', nombre: 'Reproducción automática', icono: Play },
  { id: 'socio', nombre: 'Participar como socio', icono: UserRound },
]
const VELOCIDADES = [
  { id: 'normal', nombre: 'Normal', icono: Gauge },
  { id: 'rapida', nombre: 'Rápida', icono: Zap },
]
export const ALTO_MOVIL = 'clamp(470px, calc(100dvh - 172px), 680px)'

/** Pausa tras confirmar cada tiempo: lo justo para que el público lo lea. */
const RESPIRO = { agente: 550, socio: 300, nav: 250, leer: 0, estado: 0, punto: 0, params: 0, registro: 300, cancelar: 0 }

/**
 * Conversaciones: lo que ve Andrés en su teléfono y, al mismo tiempo, lo que hace el agente en la
 * tienda en línea. Un solo socio, una sola conversación. La reproducción respeta pausa y velocidad,
 * y se detiene al salir de la pestaña sin perder el punto en que iba.
 */
export default function ConversacionDemo({ onIr }) {
  const { s, set, reproduciendo, setReproduciendo, reinicios } = useTienda()
  const d = s.demo
  const auto = d.ctrl.modo === 'auto'
  const seq = useSecuencia({ pausado: !reproduciendo, rapido: d.ctrl.vel === 'rapida' })
  const agente = useManosAgente(seq.factor)
  const [navAnim, setNavAnim] = useState(null)
  const [borrador, setBorrador] = useState('')
  const [escribiendo, setEscribiendo] = useState(false)
  const [cargando, setCargando] = useState(false)
  const [ocupado, setOcupado] = useState(false)
  const [vuelta, setVuelta] = useState(0)
  const [editar, setEditar] = useState(false)
  const [ejemplos, setEjemplos] = useState(false)
  const dRef = useRef(d)
  dRef.current = d

  // Confirma un cambio del guion sin pisar los controles que el presentador haya tocado.
  const confirmar = useCallback(
    (fn) => {
      const next = fn(dRef.current)
      dRef.current = next
      set((x) => ({ ...x, demo: { ...next, ctrl: x.demo.ctrl } }))
    },
    [set],
  )

  // Abrir esta pestaña directamente: la campaña ya llegó a Andrés (escenario preparado).
  useEffect(() => {
    if (!dRef.current.campana.enviada) confirmar((x) => ({ ...x, campana: { ...x.campana, enviada: true } }))
  }, [confirmar, reinicios])

  const ejecutar = useCallback(
    async (t, esperar) => {
      switch (t.t) {
        case 'socio':
          for (let i = 1; i <= t.texto.length; i++) {
            setBorrador(t.texto.slice(0, i))
            await esperar(i < 4 ? 60 : 21)
          }
          await esperar(380)
          setBorrador('')
          break
        case 'leer':
          await esperar(400)
          break
        case 'estado':
          await esperar(200)
          break
        case 'agente':
          setEscribiendo(true)
          await esperar(Math.min(1500, Math.max(750, 350 + (t.m.texto?.length ?? 40) * 5)))
          setEscribiendo(false)
          break
        case 'nav': {
          const x = { nav: dRef.current.nav, params: dRef.current.params, poner: setNavAnim, esperar, cargar: setCargando }
          await ejecutarPaso(t, agente.manos(esperar), x)
          break
        }
        default:
      }
    },
    [agente],
  )

  // Bucle del reproductor: anima el primer tiempo de la cola y lo confirma. Una sola secuencia viva.
  useEffect(() => {
    seq.iniciar(async ({ esperar }) => {
      setNavAnim(null)
      setBorrador('')
      setEscribiendo(false)
      setCargando(false)
      setOcupado(true)
      try {
        await esperar(250)
        for (;;) {
          const actual = dRef.current
          const t = actual.conv.cola[0]
          if (!t) {
            agente.ocultar()
            if (actual.ctrl.modo === 'auto' && esperaSocio(actual)) {
              setOcupado(false)
              await esperar(700)
              const r = respuestaGuion(dRef.current)
              if (!r) break
              if (dRef.current.conv.cola.length) continue
              setOcupado(true)
              confirmar((x) => responder(x, r, { auto: true }))
              continue
            }
            break
          }
          await ejecutar(t, esperar)
          confirmar((x) => aplicar(x, t))
          setNavAnim(null)
          if (RESPIRO[t.t]) await esperar(RESPIRO[t.t])
        }
      } finally {
        setOcupado(false)
        setEscribiendo(false)
        setBorrador('')
        setCargando(false)
      }
    })
    return () => {
      seq.cancelar()
      agente.ocultar()
    }
  }, [vuelta, reinicios, auto]) // eslint-disable-line react-hooks/exhaustive-deps

  const responderComoSocio = (entrada) => {
    if (dRef.current.conv.cola.length) return
    confirmar((x) => responder(x, entrada))
    setReproduciendo(true)
    setVuelta((v) => v + 1)
  }
  const repetir = (params) => {
    seq.cancelar()
    agente.ocultar()
    confirmar((x) => reiniciarConversacion(x, params ?? x.params))
    setReproduciendo(true)
    setVuelta((v) => v + 1)
  }
  const ctrl = (cambios) => set((x) => ({ ...x, demo: { ...x.demo, ctrl: { ...x.demo.ctrl, ...cambios } } }))

  const nav = navAnim ?? d.nav
  const ultimo = d.conv.mensajes.at(-1)
  const espera = d.conv.cola.length === 0 && !ocupado
  const botones = ultimo?.de === 'agente' && ultimo.botones && espera ? ultimo.botones : []
  const fin = d.conv.punto === 'fin' && d.conv.cola.length === 0
  const interactivoMovil = !auto && espera && !['fin', 'baja'].includes(d.conv.punto)

  return (
    <div className="flex flex-col gap-3 px-4 pb-4 pt-3 lg:h-[calc(100dvh-56px)] lg:px-6" data-vista="conversaciones">
      {/* Controles de presentación */}
      <div className="relative flex flex-wrap items-center gap-2">
        <Alternar etiqueta="Modo de la conversación" opciones={MODOS} valor={d.ctrl.modo} onChange={(modo) => ctrl({ modo })} />
        <span className="mx-1 hidden h-6 w-px bg-[#DCE3EA] sm:block" aria-hidden />
        {fin ? (
          <Control icono={RotateCcw} activo onClick={() => repetir()} data-repetir>Repetir</Control>
        ) : reproduciendo ? (
          <Control icono={Pause} onClick={() => setReproduciendo(false)} data-pausar>Pausar</Control>
        ) : (
          <Control icono={Play} activo onClick={() => setReproduciendo(true)} data-reproducir>Reproducir</Control>
        )}
        {!fin && <Control icono={RotateCcw} onClick={() => repetir()} data-repetir>Repetir</Control>}
        <Alternar etiqueta="Velocidad" opciones={VELOCIDADES} valor={d.ctrl.vel} onChange={(vel) => ctrl({ vel })} />
        <span className="ml-auto" />
        <Control icono={SlidersHorizontal} onClick={() => setEditar((v) => !v)} aria-expanded={editar}>Datos del ejemplo</Control>
        <button type="button" onClick={() => setEjemplos(true)} className="h-9 rounded-lg px-2 text-[13.5px] font-semibold text-muted hover:text-tn">Más ejemplos</button>
        {editar && <EditorDatos params={d.params} onClose={() => setEditar(false)} onAplicar={(v) => { setEditar(false); repetir({ ...d.params, ...v }) }} />}
      </div>

      <div className="grid min-h-0 flex-1 gap-5 lg:grid-cols-[minmax(300px,30%)_minmax(0,1fr)]">
        <section className="flex min-h-0 flex-col items-center" aria-label="Lo que ve Andrés">
          <h2 className="titulo mb-2 w-full text-center text-[15px] font-bold text-tn-deep">
            Lo que ve Andrés
            {!auto && <span className="font-medium text-muted"> · {interactivoMovil ? 'toque una respuesta o escriba' : 'el agente trabaja'}</span>}
          </h2>
          <Movil
            alto={ALTO_MOVIL}
            mensajes={d.conv.mensajes}
            escribiendo={escribiendo}
            borrador={borrador}
            botones={botones}
            interactivo={interactivoMovil}
            onBoton={(b) => responderComoSocio({ boton: b.id, texto: b.texto })}
            onTexto={(texto) => responderComoSocio({ texto })}
            onDoc={() => descargarComprobante(d.solicitud ?? registroSolicitud(d.params))}
          />
        </section>

        <section className="flex min-h-[520px] min-w-0 flex-col lg:min-h-0" aria-label="Lo que hace el agente">
          <div className="mb-2 flex min-h-[24px] flex-wrap items-baseline gap-x-4 gap-y-1">
            <h2 className="titulo text-[15px] font-bold text-tn-deep">Lo que hace el agente</h2>
            <p className="flex min-w-0 items-center gap-2 text-[15px] text-ink" aria-live="polite" data-accion-agente>
              <span className={`h-2 w-2 shrink-0 rounded-full ${ocupado && reproduciendo ? 'ag-latido bg-ty' : 'bg-[#B8C4CF]'}`} aria-hidden />
              <span className="truncate">{!reproduciendo && !fin ? 'En pausa.' : d.conv.estado}</span>
            </p>
            {fin && (
              <button type="button" onClick={() => onIr('oportunidades')} className="ml-auto text-[14.5px] font-semibold text-tn hover:underline" data-ver-oportunidad>
                Ver la oportunidad registrada →
              </button>
            )}
          </div>
          <div className="min-h-0 flex-1">
            <Navegador
              nav={nav}
              params={d.params}
              agente={agente}
              cargando={cargando}
              interactivo={!reproduciendo || fin}
              control={{
                setQ: (q) => confirmar((x) => ({ ...x, nav: { ...x.nav, q } })),
                abrir: (id) => confirmar((x) => ({ ...x, nav: { ...x.nav, pagina: id ? 'producto' : 'inicio' } })),
                setSim: (sim) => confirmar((x) => ({ ...x, nav: { ...x.nav, sim } })),
              }}
            />
          </div>
        </section>
      </div>

      {ejemplos && (
        <Avanzado titulo="Otros ejemplos de conversación" onClose={() => setEjemplos(false)}>
          <Conversaciones />
        </Avanzado>
      )}
    </div>
  )
}
