import { useCallback, useEffect, useRef, useState } from 'react'
import { Gauge, Pause, Play, Radio, RotateCcw, SlidersHorizontal, UserRound, Zap } from 'lucide-react'
import { aplicar, convInicial, esperaSocio, reiniciarConversacion, respuestaGuion, responder } from '../demo/guion.js'
import { ejecutarPaso } from '../demo/pasos.js'
import { registroSolicitud } from '../demo/escenario.js'
import { descargarComprobante } from '../demo/comprobante.js'
import { useSecuencia } from '../demo/tiempo.js'
import { entradaDesde, entrantes, enviarOferta, enviarTexto, estadoServicio, guardarVivo, leerVivo, ofertaVivo, textoWhatsApp, vivoListo, VIVO_VISIBLE } from '../demo/vivo.js'
import PanelVivo from '../ui/PanelVivo.jsx'
import { useTienda } from '../estado/TiendaContext.jsx'
import Conversaciones from '../ui/Conversaciones.jsx'
import { Alternar, Avanzado, Control, EditorDatos } from '../ui/Controles.jsx'
import Movil from '../ui/Movil.jsx'
import Navegador, { useManosAgente } from '../ui/Navegador.jsx'

const MODOS = [
  { id: 'auto', nombre: 'Automática', icono: Play },
  { id: 'socio', nombre: 'Participar', icono: UserRound },
  ...(VIVO_VISIBLE ? [{ id: 'vivo', nombre: 'En vivo', icono: Radio }] : []),
]
const VELOCIDADES = [
  { id: 'normal', nombre: 'Normal', icono: Gauge },
  { id: 'rapida', nombre: 'Rápida', icono: Zap },
]
export const ALTO_MOVIL = 'clamp(470px, calc(100dvh - var(--chrome, 56px) - 116px), 680px)'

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
  const ocupadoRef = useRef(false)
  ocupadoRef.current = ocupado

  // Demo en vivo: la conversación entra y sale por WhatsApp real (celular autorizado).
  const vivo = d.ctrl.modo === 'vivo'
  const [cfgVivo, setCfgVivo] = useState(leerVivo)
  const [panelVivo, setPanelVivo] = useState(false)
  const [avisoVivo, setAvisoVivo] = useState(null)
  const [enviandoVivo, setEnviandoVivo] = useState(false)
  const conectado = vivo && Boolean(d.vivo?.desde) && vivoListo(cfgVivo)
  const vivoRef = useRef({})
  vivoRef.current = { activo: conectado, cfg: cfgVivo }
  const envios = useRef(Promise.resolve())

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

  // Cada mensaje del agente sale también por WhatsApp, en orden.
  const reenviar = useCallback((m) => {
    const { activo, cfg } = vivoRef.current
    if (!activo) return
    const texto = textoWhatsApp(m)
    envios.current = envios.current.then(() => enviarTexto(cfg, texto)).catch((e) => setAvisoVivo({ error: true, texto: e.message }))
  }, [])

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
          if (t.t === 'agente') reenviar(t.m)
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
  // Respuestas del celular: se leen cada segundo y medio y entran al guion cuando el agente está libre.
  useEffect(() => {
    if (!conectado) return undefined
    let vigente = true
    let enCurso = false
    const tick = async () => {
      const x = dRef.current
      if (enCurso || x.conv.cola.length || ocupadoRef.current) return
      enCurso = true
      try {
        const { mensajes } = await entrantes(cfgVivo, x.vivo.cursor ?? x.vivo.desde)
        const m = mensajes[0]
        const y = dRef.current
        if (!vigente || !m || y.conv.cola.length || ocupadoRef.current || (y.vivo?.cursor ?? '') >= m.sk) return
        if (y.vivo.inicio) {
          // Primer mensaje de la persona: el agente responde con la oferta del crédito vehicular.
          await enviarOferta(cfgVivo)
          const msj = convInicial(ofertaVivo(cfgVivo.nombre || 'Andrés'))
          confirmar((z) => ({ ...z, conv: { ...msj, mensajes: [{ de: 'socio', tipo: 'texto', texto: m.texto || 'Hola', hora: '10:14' }, ...msj.mensajes] }, vivo: { ...z.vivo, inicio: false, cursor: m.sk } }))
          setAvisoVivo(null)
          return
        }
        const botones = [...y.conv.mensajes].reverse().find((k) => k.de === 'agente')?.botones ?? []
        const entrada = entradaDesde(m, botones)
        confirmar((z) => ({ ...(entrada ? responder(z, entrada) : z), vivo: { ...z.vivo, cursor: m.sk } }))
        setAvisoVivo(null)
        if (entrada) {
          setReproduciendo(true)
          setVuelta((v) => v + 1)
        }
      } catch (e) {
        if (vigente) setAvisoVivo({ error: true, texto: e.message })
      } finally {
        enCurso = false
      }
    }
    tick()
    const id = setInterval(tick, 1500)
    return () => {
      vigente = false
      clearInterval(id)
    }
  }, [conectado, d.vivo?.desde, cfgVivo, confirmar, setReproduciendo])

  // Conectar: la conversación queda vacía hasta que la persona escriba al número de la demo.
  const conectarVivo = async (cfg) => {
    setCfgVivo(cfg)
    guardarVivo(cfg)
    setEnviandoVivo(true)
    setAvisoVivo({ texto: 'Conectando…' })
    try {
      const r = await estadoServicio(cfg)
      if (!r.autorizado) throw new Error(r.motivo ?? 'Ese celular no está autorizado para la demo.')
      seq.cancelar()
      agente.ocultar()
      envios.current = Promise.resolve()
      confirmar((x) => {
        const y = reiniciarConversacion(x)
        return { ...y, conv: { ...y.conv, mensajes: [], estado: 'El agente espera tu mensaje por WhatsApp.' }, vivo: { desde: Date.now() - 5000, inicio: true } }
      })
      setReproduciendo(true)
      setVuelta((v) => v + 1)
      setPanelVivo(false)
      setAvisoVivo({ texto: `Escribe «Hola» al ${r.numero} desde tu celular.` })
    } catch (e) {
      setAvisoVivo({ error: true, texto: e.message })
    } finally {
      setEnviandoVivo(false)
    }
  }

  const ctrl = (cambios) => set((x) => ({ ...x, demo: { ...x.demo, ctrl: { ...x.demo.ctrl, ...cambios } } }))

  const nav = navAnim ?? d.nav
  const ultimo = d.conv.mensajes.at(-1)
  const espera = d.conv.cola.length === 0 && !ocupado
  const botones = ultimo?.de === 'agente' && ultimo.botones && espera ? ultimo.botones : []
  const fin = d.conv.punto === 'fin' && d.conv.cola.length === 0
  const interactivoMovil = !auto && !vivo && espera && !['fin', 'baja'].includes(d.conv.punto)

  return (
    <div className="flex flex-col gap-3 px-4 pb-4 pt-3 lg:h-[calc(100dvh-var(--chrome,56px))] lg:px-6" data-vista="conversaciones">
      {/* Controles de presentación */}
      <div className="relative flex flex-wrap items-center gap-2">
        <Alternar
          etiqueta="Modo de la conversación"
          opciones={MODOS}
          valor={d.ctrl.modo}
          onChange={(modo) => {
            ctrl({ modo })
            if (modo === 'vivo' && !vivoListo(cfgVivo)) setPanelVivo(true)
          }}
        />
        <span className="mx-1 hidden h-6 w-px bg-[#DCE3EA] sm:block" aria-hidden />
        {fin ? (
          <Control icono={RotateCcw} activo onClick={() => (vivo ? conectarVivo(cfgVivo) : repetir())} data-repetir>Repetir</Control>
        ) : reproduciendo ? (
          <Control icono={Pause} onClick={() => setReproduciendo(false)} data-pausar>Pausar</Control>
        ) : (
          <Control icono={Play} activo onClick={() => setReproduciendo(true)} data-reproducir>Reproducir</Control>
        )}
        {!fin && <Control icono={RotateCcw} onClick={() => (vivo ? conectarVivo(cfgVivo) : repetir())} data-repetir>Repetir</Control>}
        <Alternar etiqueta="Velocidad" opciones={VELOCIDADES} valor={d.ctrl.vel} onChange={(vel) => ctrl({ vel })} />
        <span className="ml-auto" />
        {vivo && (
          <Control icono={Radio} activo={!conectado} onClick={() => setPanelVivo((v) => !v)} aria-expanded={panelVivo} data-configurar-vivo>
            {conectado ? 'WhatsApp conectado' : 'Conectar WhatsApp'}
          </Control>
        )}
        <Control icono={SlidersHorizontal} onClick={() => setEditar((v) => !v)} aria-expanded={editar}>Datos del ejemplo</Control>
        <button type="button" onClick={() => setEjemplos(true)} className="h-9 rounded-lg px-2 text-[13.5px] font-semibold text-muted hover:text-tn">Más ejemplos</button>
        {panelVivo && (
          <PanelVivo
            cfg={cfgVivo}
            enviando={enviandoVivo}
            onCfg={(c) => {
              setCfgVivo(c)
              guardarVivo(c)
            }}
            onEnviar={conectarVivo}
            onClose={() => setPanelVivo(false)}
          />
        )}
        {editar && <EditorDatos params={d.params} onClose={() => setEditar(false)} onAplicar={(v) => { setEditar(false); repetir({ ...d.params, ...v }) }} />}
      </div>

      <div className="grid min-h-0 flex-1 gap-5 lg:grid-cols-[minmax(300px,30%)_minmax(0,1fr)]">
        <section className="flex min-h-0 flex-col items-center" aria-label="Lo que ve Andrés">
          <h2 className="titulo mb-2 w-full text-center text-[15px] font-bold text-tn-deep">
            Lo que ve Andrés
            {vivo ? (
              <span className="font-medium text-muted"> · {conectado ? 'en su WhatsApp real' : 'sin conectar'}</span>
            ) : (
              !auto && <span className="font-medium text-muted"> · {interactivoMovil ? 'toque una respuesta o escriba' : 'el agente trabaja'}</span>
            )}
          </h2>
          <Movil
            alto={ALTO_MOVIL}
            aviso={conectado ? 'Copia en pantalla del WhatsApp real del celular de la demo' : undefined}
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
            {vivo && avisoVivo && (
              <p className={`min-w-0 truncate text-[13.5px] ${avisoVivo.error ? 'text-tr' : 'text-muted'}`} role="status" data-aviso-vivo>{avisoVivo.texto}</p>
            )}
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
