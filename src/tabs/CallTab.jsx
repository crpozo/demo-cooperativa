import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AlertTriangle, Check, Headphones, Mic, MicOff, ChevronDown, PhoneCall, PhoneOff, PlayCircle, RotateCcw, Stethoscope, UserRound } from 'lucide-react'
import { Card, PageHeader, Pill, StepTitle } from '../components/ui.jsx'
import { GREETING, buildCaso } from '../voice/callConfig.js'
import { useVoiceAgent } from '../voice/useVoiceAgent.js'
import { ENTENDIDO_INICIAL, SISTEMA_INICIAL, ejecutar, entender, faltantes, resumir } from '../voice/casoLlamada.js'
import { opciones, turno } from '../voice/simulacion.js'
import { VOZ_REAL } from '../lib/assembly.js'
import { fmtUSD } from '../lib/format.js'
import Orquesta, { Ficha, LineaTecnica } from '../components/Orquesta.jsx'
import { Diagnostico, Onda, ResumenLlamada, SistemaCobranza, reloj, useDiagnostico } from '../components/CallParts.jsx'
import { useAgentShell } from '../agent/AgentContext.jsx'

// Etapa del flujo de agentes y bloque del sistema que toca cada herramienta.
const ETAPA = { verificar_identidad: 1, registrar_contacto_equivocado: 3, consultar_historial: 2, registrar_acuerdo: 3, derivar_a_gestor: 3, comprobar_pago: 3 }
const BLOQUE = { verificar_identidad: 'perfil', registrar_contacto_equivocado: 'notas', consultar_historial: 'historial', registrar_acuerdo: 'compromiso', derivar_a_gestor: 'seguimiento', comprobar_pago: 'notas' }
const duracionTexto = (ms) => {
  const s = Math.round(ms / 1000)
  return s < 60 ? `${s} s` : `${Math.floor(s / 60)} min ${s % 60} s`
}
const pausa = (ms) => new Promise((r) => setTimeout(r, ms))

/**
 * Llamada de cobranza preventiva en tres áreas coordinadas: la llamada, lo que entiende
 * el agente y lo que hace en el sistema. Con voz real cuando el equipo lo permite; si no,
 * una simulación guiada que siempre se rotula como tal.
 */
export default function CallTab({ visible }) {
  const caso = useMemo(() => buildCaso(), [])
  const { report, emitir, tecnico, toggleTecnico } = useAgentShell()
  const diag = useDiagnostico()

  const [modo, setModo] = useState(null) // null | 'real' | 'sim'
  const [fase, setFase] = useState('previa') // previa | llamada | fin
  const [ent, setEnt] = useState(ENTENDIDO_INICIAL)
  const [sis, setSis] = useState(SISTEMA_INICIAL)
  const [eventos, setEventos] = useState([])
  const [nuevos, setNuevos] = useState([]) // campos recién captados, para resaltarlos
  const [foco, setFoco] = useState(null) // bloque del sistema donde trabaja el agente
  const [ahora, setAhora] = useState(0) // ms de llamada
  const [habla, setHabla] = useState('escucha') // agente | socio | escucha
  const [silencio, setSilencio] = useState(false)
  const [simEtapa, setSimEtapa] = useState('saludo')
  const [simOcupado, setSimOcupado] = useState(false)
  const [resumen, setResumen] = useState(null)

  const entRef = useRef(ent)
  const sisRef = useRef(sis)
  const evRef = useRef([])
  const inicio = useRef(0)
  const modoRef = useRef(null)
  const corrida = useRef(0)
  const actividad = useRef(0)
  const temporizadores = useRef([])
  const finLista = useRef(null)

  const luego = (fn, ms) => temporizadores.current.push(setTimeout(fn, ms))
  const registrar = useCallback((quien, texto, tipo = 'voz') => {
    const e = { t: inicio.current ? Date.now() - inicio.current : 0, quien, texto, tipo }
    evRef.current = [...evRef.current, e]
    setEventos(evRef.current)
    actividad.current = Date.now()
  }, [])
  const resaltar = (claves) => {
    if (!claves.length) return
    setNuevos((n) => [...new Set([...n, ...claves])])
    luego(() => setNuevos((n) => n.filter((k) => !claves.includes(k))), 3200)
  }
  const flujo = (n, extra) => emitir('llamada', { n, vivo: modoRef.current === 'real', ...extra })

  /** Lo que el socio dijo (reconocido por voz o elegido en la simulación) actualiza lo que el agente entiende. */
  const escucharSocio = (texto) => {
    registrar('Socio', texto)
    const r = entender(entRef.current, texto, caso)
    entRef.current = r.ent
    setEnt(r.ent)
    resaltar(r.cambios.map((k) => (k === 'titular' ? 'identidad' : k)))
  }

  /** Una herramienta del agente actúa sobre el sistema simulado. Devuelve el resultado para el agente. */
  const herramienta = (nombre, args = {}) => {
    const antes = sisRef.current
    const r = ejecutar(antes, nombre, args, caso)
    sisRef.current = r.sis
    setSis(r.sis)
    if (r.ent?.motivo && r.ent.motivo !== entRef.current.motivo) {
      entRef.current = { ...entRef.current, motivo: r.ent.motivo }
      setEnt(entRef.current)
      resaltar(['motivo'])
    }
    if (r.sis.identidad !== antes.identidad) resaltar(['identidad'])
    registrar('Sistema', r.evento, r.rechazo ? 'aviso' : 'sistema')
    if (!r.rechazo) {
      setFoco(BLOQUE[nombre])
      luego(() => setFoco((f) => (f === BLOQUE[nombre] ? null : f)), 2600)
      flujo(ETAPA[nombre] ?? 1, { tipo: 'herramienta', nombre, texto: r.evento })
    }
    return r.resultado
  }

  const voz = useVoiceAgent({
    onToolCall: herramienta,
    onEvent: (tipo, d) => {
      if (tipo === 'connected') {
        inicio.current = Date.now()
        registrar('Llamada', 'Conectada: micrófono y voz reales', 'estado')
      } else if (tipo === 'user') escucharSocio(d.text)
      else if (tipo === 'agent') registrar('Agente', d.text)
      else if (tipo === 'interrupted') registrar('Llamada', 'El socio interrumpió al agente', 'estado')
      else if (tipo === 'error') registrar('Llamada', d.text, 'aviso')
    },
  })
  const { status, error } = voz
  const viva = status === 'live'
  const conectando = status === 'connecting'

  const limpiar = () => {
    corrida.current++
    temporizadores.current.forEach(clearTimeout)
    temporizadores.current = []
    entRef.current = ENTENDIDO_INICIAL
    sisRef.current = SISTEMA_INICIAL
    evRef.current = []
    inicio.current = 0
    setEnt(ENTENDIDO_INICIAL)
    setSis(SISTEMA_INICIAL)
    setEventos([])
    setNuevos([])
    setFoco(null)
    setAhora(0)
    setResumen(null)
    setSilencio(false)
    setHabla('escucha')
    setSimEtapa('saludo')
    setSimOcupado(false)
  }

  const terminar = (motivo) => {
    if (motivo) registrar('Llamada', motivo, 'estado')
    const dur = inicio.current ? Date.now() - inicio.current : 0
    setAhora(dur)
    setResumen(
      resumir({
        sis: sisRef.current,
        ent: entRef.current,
        caso,
        duracion: duracionTexto(dur),
        acciones: evRef.current.filter((e) => e.tipo === 'sistema').map((e) => e.texto),
      }),
    )
    setFoco(null)
    setFase('fin')
  }

  const llamarReal = () => {
    limpiar()
    modoRef.current = 'real'
    setModo('real')
    setFase('llamada')
    emitir('llamada', { tipo: 'inicio', n: 0, vivo: true })
    flujo(1, { tipo: 'etapa', texto: 'Llamada iniciada: micrófono y voz reales' })
    voz.start()
  }

  const simular = async () => {
    if (viva || conectando) voz.stop()
    limpiar()
    const mia = corrida.current
    modoRef.current = 'sim'
    setModo('sim')
    setFase('llamada')
    inicio.current = Date.now()
    emitir('llamada', { tipo: 'inicio', n: 0 })
    flujo(1, { tipo: 'etapa', texto: 'Simulación guiada iniciada: sin voz real' })
    registrar('Llamada', 'Simulación guiada: sin voz real', 'estado')
    setSimOcupado(true)
    setHabla('agente')
    await pausa(700)
    if (corrida.current !== mia) return
    registrar('Agente', GREETING)
    setHabla('escucha')
    setSimOcupado(false)
  }

  const responderSim = async (texto) => {
    const mia = corrida.current
    setSimOcupado(true)
    escucharSocio(texto)
    const { pasos, siguiente } = turno(simEtapa, texto, sisRef.current, caso, entRef.current.motivo)
    setHabla('agente')
    for (const p of pasos) {
      await pausa(p.herramienta ? 900 : 800)
      if (corrida.current !== mia) return
      if (p.herramienta) herramienta(p.herramienta, p.args)
      else registrar('Agente', p.agente)
    }
    setHabla('escucha')
    setSimEtapa(siguiente)
    setSimOcupado(false)
    if (siguiente === 'fin') {
      await pausa(900)
      if (corrida.current === mia) terminar('Simulación terminada')
    }
  }

  const colgar = () => {
    if (modo === 'real') voz.stop()
    else {
      corrida.current++
      terminar('Simulación terminada por el presentador')
    }
  }

  const volver = () => {
    limpiar()
    modoRef.current = null
    setModo(null)
    setFase('previa')
  }

  // La llamada real terminó (colgó alguien, se cortó o falló): se arma el resumen con lo que hubo.
  const previo = useRef(status)
  useEffect(() => {
    const antes = previo.current
    previo.current = status
    if (modo !== 'real' || fase !== 'llamada') return
    if ((antes === 'live' || antes === 'connecting') && (status === 'idle' || status === 'error')) {
      if (!inicio.current) {
        modoRef.current = null
        setModo(null)
        setFase('previa')
      } // nunca llegó a conectar: se vuelve a la preparación con el aviso
      else terminar(status === 'error' ? 'La llamada se cortó' : 'Llamada terminada')
    }
  }, [status]) // eslint-disable-line react-hooks/exhaustive-deps

  // Reloj, quién habla (por nivel real de audio) y silencio prolongado.
  useEffect(() => {
    if (fase !== 'llamada') return
    const id = setInterval(() => {
      if (inicio.current) setAhora(Date.now() - inicio.current)
      if (modoRef.current !== 'real' || !viva) return
      const l = voz.levels()
      const socio = !voz.muted && l.mic > 0.07
      if (socio || voz.agentSpeaking || l.out > 0.02) actividad.current = Date.now()
      setHabla(voz.agentSpeaking ? 'agente' : socio ? 'socio' : 'escucha')
      setSilencio(Date.now() - actividad.current > 12000)
    }, 150)
    return () => clearInterval(id)
  }, [fase, viva, voz.agentSpeaking, voz.muted]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const box = finLista.current?.parentElement
    if (box) box.scrollTo({ top: box.scrollHeight, behavior: 'smooth' })
  }, [eventos.length, voz.partial])

  // Si el presentador cambia de sección, la llamada se cuelga: no queda un micrófono abierto.
  useEffect(() => {
    if (visible) return
    if (viva || conectando) voz.stop()
    if (modo === 'sim' && fase === 'llamada') colgar()
  }, [visible]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => temporizadores.current.forEach(clearTimeout), [])

  // Estado del flujo de agentes, derivado de lo que realmente pasó.
  const cerrado = sis.acuerdo || sis.derivado || sis.pago || sis.identidad === 'equivocado'
  const etapa = cerrado ? 3 : sis.historial ? 2 : 1
  const faseFlujo = fase === 'previa' ? 'idle' : fase === 'llamada' ? 'running' : sis.derivado ? 'awaiting' : 'done'
  const estadoLinea =
    fase === 'previa'
      ? 'Lista para empezar'
      : fase === 'fin'
        ? 'Llamada terminada'
        : modo === 'sim'
          ? simOcupado
            ? 'El agente responde'
            : 'Elija qué responde el socio'
          : conectando
            ? 'Conectando la llamada…'
            : voz.muted
              ? 'Micrófono silenciado'
              : habla === 'agente'
                ? 'El agente está hablando'
                : habla === 'socio'
                  ? 'Usted está hablando'
                  : 'El agente le escucha'
  useEffect(() => {
    report('llamada', { phase: faseFlujo, stage: faseFlujo === 'idle' ? 0 : etapa, status: estadoLinea })
    if (fase === 'fin') flujo(etapa, { tipo: faseFlujo === 'done' ? 'fin' : 'aprobacion', texto: 'Llamada terminada' })
  }, [faseFlujo, etapa]) // eslint-disable-line react-hooks/exhaustive-deps

  const identidad =
    sis.identidad === 'verificada'
      ? 'Verificada con su año de nacimiento'
      : sis.identidad === 'equivocado' || ent.titular === 'no'
        ? 'No es el socio: no se comparte información'
        : sis.identidad === 'fallida'
          ? 'No se pudo verificar'
          : ent.titular === 'si'
            ? 'Dice ser el socio. Falta verificar'
            : null
  const pendiente = fase === 'previa' ? [] : faltantes(sis, ent)
  const filas = [
    ['identidad', 'Confirmación de identidad', identidad, sis.identidad === 'verificada' ? 'ok' : sis.identidad === 'pendiente' ? null : 'alerta'],
    ['motivo', 'Motivo del atraso', ent.motivo],
    ['fecha', 'Fecha de pago propuesta', ent.fecha?.texto, ent.fecha && sis.historial ? (ent.fecha.dentro ? 'ok' : 'alerta') : null, ent.fecha && sis.historial ? (ent.fecha.dentro ? 'Dentro de la regla' : 'Fuera de la regla') : null],
    ['monto', 'Monto propuesto', ent.monto?.texto, ent.monto?.parcial ? 'alerta' : null, ent.monto?.parcial ? 'Pago parcial: lo decide un asesor' : null],
    ['preguntas', 'Preguntas del socio', ent.preguntas.length ? ent.preguntas.join(' · ') : null],
    ['ayuda', 'Ayuda solicitada', ent.ayuda, ent.ayuda ? 'alerta' : null],
  ]

  const real = modo === 'real'
  const enLlamada = fase === 'llamada'

  return (
    <div className="space-y-4" data-llamada={fase} data-modo={modo ?? 'ninguno'}>
      <PageHeader
        compacto={fase !== 'previa'}
        title="Llamada en vivo con el agente"
        description="Cobranza preventiva por teléfono: el agente llama, escucha y actúa en el sistema mientras conversa."
        right={
          modo === 'sim' ? (
            <Pill tone="amber" icon={PlayCircle}>
              Simulación guiada · sin voz real
            </Pill>
          ) : modo === 'real' ? (
            <Pill tone="green" icon={Mic}>
              Voz real
            </Pill>
          ) : null
        }
      />

      {error && modo !== 'sim' && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-[15px] text-amber-900" data-aviso-error>
          <p className="flex min-w-0 items-start gap-2">
            <AlertTriangle size={17} className="mt-0.5 shrink-0" aria-hidden />
            <span>
              {error} {fase !== 'llamada' && 'Puede volver a intentar o continuar con la simulación guiada.'}
            </span>
          </p>
          {fase === 'previa' && (
            <button type="button" onClick={simular} className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-amber-300 bg-white px-3 text-[14px] font-semibold text-amber-900 hover:bg-amber-100">
              <PlayCircle size={15} aria-hidden /> Usar simulación guiada
            </button>
          )}
        </div>
      )}

      {fase === 'previa' && (
        <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,420px)]">
          <Card className="p-5">
            <p className="flex items-center gap-2 text-[13px] font-semibold uppercase tracking-[0.06em] text-muted">
              <UserRound size={15} aria-hidden /> Su papel en la llamada
            </p>
            <h2 className="mt-2 text-[22px] font-semibold leading-tight text-ink">Usted es {caso.socio}, socio de la Cooperativa.</h2>
            <p className="mt-2 max-w-[62ch] text-[16px] leading-relaxed text-zinc-700">
              Tiene una cuota de <span className="num font-semibold text-ink">{fmtUSD(caso.cuota, true)}</span> vencida hace {caso.diasMora} días. El agente le llamará, confirmará que habla con usted y buscará una fecha de pago.
            </p>
            <ul className="mt-3 space-y-1.5 text-[15.5px] leading-snug text-zinc-700">
              <li>
                Cuando le pida su año de nacimiento, diga <span className="font-semibold text-ink">{caso.anioTexto}</span>.
              </li>
              <li>Conteste como en una llamada normal. Puede interrumpir o corregirse.</li>
            </ul>
            <p className="mt-4 text-[13.5px] font-medium text-muted">Frases para probar</p>
            <ul className="mt-1.5 flex flex-wrap gap-1.5">
              {['El viernes sí puedo pagar.', 'Perdón, mejor el lunes.', 'Solo puedo pagar la mitad.', '¿Puedo hablar con una persona?', 'Ya realicé el pago ayer.', 'No soy la persona que busca.'].map((f) => (
                <li key={f} className="rounded-full border border-line bg-subtle px-3 py-1 text-[14px] text-zinc-700">
                  «{f}»
                </li>
              ))}
            </ul>
            <p className="mt-4 flex items-center gap-1.5 text-[13.5px] text-muted">
              <Headphones size={14} aria-hidden /> Mejor con audífonos, para que el agente no se escuche a sí mismo.
            </p>
          </Card>

          <Card className="p-5">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-[18px] font-semibold text-ink">Antes de llamar</h2>
              <button type="button" onClick={diag.correr} disabled={diag.corriendo} className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line px-3 text-[14px] font-medium text-ink transition-colors hover:bg-subtle disabled:opacity-50" data-accion="diagnostico">
                <Stethoscope size={15} aria-hidden /> {diag.corriendo ? 'Comprobando…' : diag.hecho ? 'Comprobar de nuevo' : 'Comprobar el equipo'}
              </button>
            </div>
            <div className="mt-2">
              <Diagnostico d={diag} errorTecnico={voz.detail} />
            </div>
            {diag.hecho && !diag.apto && <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-[14px] leading-snug text-amber-900">Este equipo no está listo para la voz real. Puede mostrar la simulación guiada.</p>}
            <div className="mt-4 flex flex-wrap gap-2">
              <button type="button" onClick={llamarReal} disabled={!VOZ_REAL || diag.corriendo || (diag.hecho && !diag.apto)} className="inline-flex h-11 items-center gap-2 rounded-full bg-emerald-600 px-5 text-[16px] font-semibold text-white transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-40" data-accion="llamar">
                <PhoneCall size={16} aria-hidden /> Iniciar llamada con voz real
              </button>
              <button type="button" onClick={simular} className="inline-flex h-11 items-center gap-2 rounded-full border border-line px-5 text-[16px] font-semibold text-ink transition-colors hover:bg-subtle" data-accion="simular">
                <PlayCircle size={16} aria-hidden /> Ver simulación guiada
              </button>
            </div>
            <p className="mt-3 text-[13.5px] leading-snug text-muted">La simulación guiada no usa micrófono ni voz: usted elige las respuestas del socio y la pantalla lo indica en todo momento.</p>
          </Card>
        </div>
      )}

      {fase !== 'previa' && (
        <>
          <Card className="sticky top-[var(--barra,0px)] z-20" data-demo-llamada>
            <div className="flex items-start gap-2 px-2 pt-1">
              <div className="min-w-0 flex-1">
                <Orquesta demo="llamada" etapas={['Conversación', 'Historial y regla', 'Registro']} />
              </div>
              <button type="button" onClick={toggleTecnico} aria-expanded={tecnico} className="mt-2 inline-flex h-7 shrink-0 items-center gap-1 rounded-lg px-2 text-[13.5px] font-medium text-muted transition-colors hover:bg-subtle hover:text-ink">
                Detalle <ChevronDown size={14} className={`transition-transform duration-200 ${tecnico ? 'rotate-180' : ''}`} aria-hidden />
              </button>
            </div>
            {tecnico && (
              <div className="max-h-[40dvh] space-y-3 overflow-y-auto rounded-b-xl border-t border-line bg-subtle/60 px-3 py-2.5">
                <Ficha demo="llamada" />
                <LineaTecnica demo="llamada" />
              </div>
            )}
          </Card>
        </>
      )}

      {fase === 'fin' && resumen && (
        <>
          <ResumenLlamada resumen={resumen} eventos={eventos} simulada={!real} />
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={volver} className="inline-flex h-11 items-center gap-2 rounded-full bg-brand px-5 text-[16px] font-semibold text-white transition-colors hover:bg-brand-dark" data-accion="nueva">
              <RotateCcw size={16} aria-hidden /> Nueva llamada
            </button>
            <button type="button" onClick={simular} className="inline-flex h-11 items-center gap-2 rounded-full border border-line px-5 text-[16px] font-semibold text-ink transition-colors hover:bg-subtle">
              <PlayCircle size={16} aria-hidden /> Probar otro caso en la simulación
            </button>
          </div>
        </>
      )}

      {fase !== 'previa' && (
        <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,330px)] xl:grid-cols-[minmax(0,1fr)_minmax(0,290px)_minmax(0,350px)]">
          {/* Área 1 · La llamada */}
          <div className="min-w-0" data-area="llamada">
            <StepTitle n="1">Llamada en curso</StepTitle>
            <Card className="overflow-hidden">
              <div className="bg-[#0a2f4e] px-4 pb-3 pt-3.5 text-white">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-[17px] font-semibold">{caso.socio}</p>
                    <p className="text-[13.5px] text-white/70">Sofía, asistente virtual de la Cooperativa</p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="num text-[22px] font-semibold leading-none" data-duracion>
                      {reloj(ahora)}
                    </p>
                    <p className="mt-1 flex items-center justify-end gap-1.5 text-[12.5px] text-white/75" data-conexion>
                      <span className={`h-1.5 w-1.5 rounded-full ${!enLlamada ? 'bg-white/40' : !real ? 'bg-amber-400' : viva ? 'bg-emerald-400' : 'bg-amber-400'}`} />
                      {!enLlamada ? 'Finalizada' : !real ? 'Simulación' : viva ? 'Conectada' : 'Conectando'}
                    </p>
                  </div>
                </div>
                <div className="mt-2 rounded-lg bg-white px-2 py-1">
                  <Onda leer={real && viva ? voz.levels : null} silenciado={voz.muted} />
                </div>
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                  <p className="flex min-w-0 items-center gap-2 text-[14.5px] font-medium" aria-live="polite" data-estado-llamada={enLlamada ? habla : 'fin'}>
                    {real && enLlamada && <span className={`h-2 w-2 shrink-0 rounded-full ${habla === 'agente' ? 'bg-[#7db8ea]' : habla === 'socio' ? 'bg-emerald-400' : 'bg-white/40'}`} />}
                    {estadoLinea}
                  </p>
                  {enLlamada && (
                    <div className="flex shrink-0 gap-2">
                      {real && (
                        <button type="button" onClick={() => voz.setMuted(!voz.muted)} disabled={!viva} aria-pressed={voz.muted} className={`inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-[14px] font-semibold transition-colors disabled:opacity-40 ${voz.muted ? 'bg-white text-[#0a2f4e]' : 'bg-white/15 text-white hover:bg-white/25'}`} data-accion="silenciar">
                          {voz.muted ? <MicOff size={15} aria-hidden /> : <Mic size={15} aria-hidden />} {voz.muted ? 'Activar micrófono' : 'Silenciar'}
                        </button>
                      )}
                      <button type="button" onClick={colgar} className="inline-flex h-9 items-center gap-1.5 rounded-full bg-red-600 px-3.5 text-[14px] font-semibold text-white transition-colors hover:bg-red-700" data-accion="colgar">
                        <PhoneOff size={15} aria-hidden /> Colgar
                      </button>
                    </div>
                  )}
                </div>
                {!real && <p className="mt-1.5 text-[12.5px] text-amber-200">Simulación guiada: no hay audio, por eso la onda está plana.</p>}
                {real && enLlamada && <p className="mt-1.5 text-[12.5px] text-white/60">Onda: azul, voz del agente; verde, su micrófono.</p>}
              </div>

              {real && silencio && enLlamada && (
                <p role="status" className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-[14px] text-amber-900" data-aviso-silencio>
                  {voz.muted ? 'Tiene el micrófono silenciado. Actívelo para seguir.' : 'No se escucha su voz. Hable más cerca del micrófono o revise que esté activo.'}
                </p>
              )}

              <ol className="no-scrollbar flex h-[clamp(150px,calc(100dvh-560px),440px)] flex-col gap-2 overflow-y-auto px-4 py-3" data-transcripcion>
                {eventos.map((e, i) =>
                  e.quien === 'Agente' || e.quien === 'Socio' ? (
                    <li key={i} className={`animate-rise flex ${e.quien === 'Socio' ? 'justify-end' : ''}`}>
                      <div className={`max-w-[86%] rounded-2xl px-3.5 py-2 text-[15.5px] leading-snug ${e.quien === 'Agente' ? 'rounded-tl-sm bg-brand text-white' : 'rounded-tr-sm border border-zinc-200 bg-white text-ink'}`}>
                        <p className={`mb-0.5 text-[12px] font-medium ${e.quien === 'Agente' ? 'text-white/70' : 'text-muted'}`}>{e.quien === 'Agente' ? 'Sofía (agente)' : 'Usted (socio)'}</p>
                        {e.texto}
                      </div>
                    </li>
                  ) : (
                    <li key={i} className="animate-rise flex justify-center">
                      <span className={`flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[13px] font-medium ${e.tipo === 'aviso' ? 'border-amber-200 bg-amber-50 text-amber-900' : e.tipo === 'sistema' ? 'border-emerald-200 bg-emerald-50/70 text-emerald-800' : 'border-line bg-subtle text-muted'}`}>
                        {e.tipo === 'sistema' && <Check size={13} strokeWidth={2.5} className="shrink-0" aria-hidden />} {e.texto}
                      </span>
                    </li>
                  ),
                )}
                {real && conectando && <li className="m-auto text-center text-[15px] text-muted">Conectando. Permita el micrófono si el navegador lo pide.</li>}
                {real && voz.partial && (
                  <li className="flex justify-end">
                    <div className="max-w-[86%] rounded-2xl rounded-tr-sm border border-dashed border-zinc-300 px-3.5 py-2 text-[15.5px] leading-snug text-zinc-500">{voz.partial}</div>
                  </li>
                )}
                <li ref={finLista} aria-hidden />
              </ol>

              {modo === 'sim' && enLlamada && (
                <div className="border-t border-line bg-subtle px-4 py-3" data-opciones>
                  <p className="text-[13px] font-medium text-muted">{simOcupado ? 'El agente responde…' : 'El socio responde:'}</p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {opciones(simEtapa, sis).map((o) => (
                      <button key={o} type="button" disabled={simOcupado} onClick={() => responderSim(o)} className="rounded-full border border-line bg-white px-3.5 py-1.5 text-left text-[15px] font-medium text-ink transition-colors hover:border-brand hover:bg-brand-tint disabled:opacity-40">
                        {o}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {real && enLlamada && <p className="border-t border-line px-4 py-2 text-[13px] text-muted">Si el agente entendió mal, corríjalo de palabra: toma lo último que usted diga.</p>}
            </Card>
          </div>

          {/* Área 2 · Lo que entiende el agente */}
          <div className="min-w-0" data-area="entiende">
            <StepTitle n="2">Lo que entiende el agente</StepTitle>
            <Card>
              <dl>
                {filas.map(([k, label, v, tono, nota]) => {
                  const nuevo = nuevos.includes(k)
                  return (
                    <div key={k} data-campo={k} data-nuevo={nuevo || undefined} className={`border-b border-zinc-100 px-4 py-2.5 transition-colors duration-500 ${nuevo ? 'bg-[#fff6dc]' : ''}`}>
                      <dt className="flex items-center justify-between gap-2 text-[13px] font-medium text-muted">
                        {label}
                        {nuevo && <span className="rounded bg-[#e0a81b] px-1.5 py-[1px] text-[11px] font-semibold uppercase tracking-[0.04em] text-[#3b2c00]">Nuevo</span>}
                      </dt>
                      <dd key={String(v)} className={`mt-0.5 text-[15px] leading-snug ${v ? 'animate-rise font-medium text-ink' : 'text-zinc-300'}`}>
                        {v || 'Pendiente'}
                      </dd>
                      {nota && <p className={`mt-0.5 text-[13px] font-medium ${tono === 'ok' ? 'text-emerald-700' : 'text-amber-700'}`}>{nota}</p>}
                    </div>
                  )
                })}
                <div className="px-4 py-2.5" data-campo="pendiente">
                  <dt className="text-[13px] font-medium text-muted">Información pendiente</dt>
                  <dd className="mt-1 flex flex-wrap gap-1.5">
                    {pendiente.length ? (
                      pendiente.map((p) => (
                        <span key={p} className="rounded-full border border-line px-2.5 py-0.5 text-[13.5px] text-zinc-700">
                          {p}
                        </span>
                      ))
                    ) : (
                      <span className="flex items-center gap-1.5 text-[14.5px] font-medium text-emerald-700">
                        <Check size={14} strokeWidth={2.5} aria-hidden /> Nada pendiente
                      </span>
                    )}
                  </dd>
                </div>
              </dl>
            </Card>
            {tecnico && <p className="mt-2 text-[12.5px] leading-snug text-muted">Vista técnica: estos campos se extraen en el navegador del texto reconocido y de los argumentos de las herramientas que llama el agente.</p>}
          </div>

          {/* Área 3 · Acciones en el sistema */}
          <div className="min-w-0 lg:col-span-2 xl:col-span-1" data-area="sistema">
            <StepTitle n="3">Acciones en el sistema</StepTitle>
            <SistemaCobranza sis={sis} ent={ent} caso={caso} foco={foco} />
          </div>
        </div>
      )}
    </div>
  )
}
