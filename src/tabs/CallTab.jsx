import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AlertTriangle, Check, ChevronDown, Headphones, Mic, MicOff, PhoneCall, PhoneOff, PlayCircle, RotateCcw, Stethoscope, UserRound } from 'lucide-react'
import { Card, PageHeader, Pill } from '../components/ui.jsx'
import { VOCES, buildCaso, elegirVoz, persona, saludo } from '../voice/callConfig.js'
import { useVoiceAgent } from '../voice/useVoiceAgent.js'
import { ENTENDIDO_INICIAL, SISTEMA_INICIAL, cerrarLlamada, ejecutar, entender, faltantes, montoActual, oir, resumir } from '../voice/casoLlamada.js'
import { opciones, turno } from '../voice/simulacion.js'
import { VOZ_REAL } from '../lib/assembly.js'
import { fmtUSD } from '../lib/format.js'
import { Ficha, LineaTecnica } from '../components/Orquesta.jsx'
import { Diagnostico, Onda, useDiagnostico } from '../components/CallParts.jsx'
import { Entendido, Reloj, ResumenLlamada, SistemaCobranza } from '../components/CallPanels.jsx'
import { useAgentShell } from '../agent/AgentContext.jsx'

// Etapa del flujo de agentes y bloque del sistema que toca cada herramienta.
const ETAPA = { verificar_identidad: 1, registrar_contacto_equivocado: 3, consultar_historial: 2, proponer_acuerdo: 3, registrar_acuerdo: 3, derivar_a_gestor: 3, comprobar_pago: 3 }
const BLOQUE = { verificar_identidad: 'perfil', registrar_contacto_equivocado: 'notas', consultar_historial: 'historial', proponer_acuerdo: 'compromiso', registrar_acuerdo: 'compromiso', derivar_a_gestor: 'seguimiento', comprobar_pago: 'notas' }
const AGENTES_LLAMADA = ['Atención conversa', 'Seguimiento revisa historial y regla', 'Operaciones registra']
const CAMBIO_ACUERDO = { confirmado: 'El socio confirmó el acuerdo de palabra', modificado: 'El socio pidió cambiar la fecha', cancelado: 'El socio no confirmó: no se registra nada' }
const duracionTexto = (ms) => {
  const s = Math.round(ms / 1000)
  return s < 60 ? `${s} s` : `${Math.floor(s / 60)} min ${s % 60} s`
}
const pausa = (ms) => new Promise((r) => setTimeout(r, ms))
const mayus = (t) => (t ? t[0].toUpperCase() + t.slice(1) : t)

/** Área 1 · La conversación: burbujas, lo último siempre a la vista y las respuestas ancladas abajo. */
const Conversacion = memo(function Conversacion({ eventos, parcial, escribe, conectando, children }) {
  const caja = useRef(null)
  useEffect(() => {
    const c = caja.current
    if (c) c.scrollTo({ top: c.scrollHeight, behavior: 'smooth' })
  }, [eventos.length, parcial, escribe])
  return (
    <section className="flex min-h-[360px] flex-col overflow-hidden rounded-xl border border-line bg-white lg:min-h-0" data-area="llamada">
      <ol ref={caja} className="no-scrollbar flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto bg-[#f7f9fb] px-4 py-4" data-transcripcion aria-live="polite">
        {eventos.map((e, i) =>
          e.quien === 'Agente' ? (
            <li key={i} className="animate-rise flex items-end gap-2">
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-brand text-[13px] font-semibold text-white" aria-hidden>
                {persona().nombre[0]}
              </span>
              <p className="max-w-[82%] rounded-2xl rounded-bl-md bg-brand px-4 py-2.5 text-[16px] leading-snug text-white shadow-[0_1px_2px_rgba(10,47,78,0.25)]">
                <span className="sr-only">{persona().nombre}: </span>
                {e.texto}
              </p>
            </li>
          ) : e.quien === 'Socio' ? (
            <li key={i} className="animate-rise flex justify-end">
              <p className="max-w-[82%] rounded-2xl rounded-br-md border border-zinc-200 bg-white px-4 py-2.5 text-[16px] leading-snug text-ink shadow-[0_1px_2px_rgba(9,9,11,0.06)]">
                <span className="sr-only">Socio: </span>
                {e.texto}
              </p>
            </li>
          ) : (
            <li key={i} className="animate-rise flex justify-center">
              <span className={`flex items-center gap-1.5 rounded-full px-2.5 py-[3px] text-[12.5px] font-medium ${e.tipo === 'aviso' ? 'bg-amber-100 text-amber-900' : e.tipo === 'sistema' ? 'bg-emerald-100/80 text-emerald-800' : 'bg-zinc-200/70 text-zinc-600'}`}>
                {e.tipo === 'sistema' && <Check size={12} strokeWidth={3} className="shrink-0" aria-hidden />} {e.texto}
              </span>
            </li>
          ),
        )}
        {conectando && <li className="m-auto text-center text-[15px] text-muted">Conectando. Permita el micrófono si el navegador lo pide.</li>}
        {escribe && (
          <li className="flex items-end gap-2" data-escribiendo>
            <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-brand text-[13px] font-semibold text-white" aria-hidden>
              {persona().nombre[0]}
            </span>
            <span className="flex gap-1 rounded-2xl rounded-bl-md bg-brand/15 px-4 py-3.5" aria-label={`${persona().nombre} responde`}>
              <i className="typing-dot" />
              <i className="typing-dot" style={{ animationDelay: '0.15s' }} />
              <i className="typing-dot" style={{ animationDelay: '0.3s' }} />
            </span>
          </li>
        )}
        {parcial && (
          <li className="flex justify-end">
            <p className="max-w-[82%] rounded-2xl rounded-br-md border border-dashed border-zinc-300 px-4 py-2.5 text-[16px] leading-snug text-zinc-500">{parcial}</p>
          </li>
        )}
      </ol>
      {children}
    </section>
  )
})

/**
 * Llamada de cobranza preventiva en tres áreas coordinadas: la conversación, lo que entiende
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
  const [per, setPer] = useState(persona) // voz elegida y nombre con el que se presenta el agente
  const [inicioMs, setInicioMs] = useState(0)
  const [duracion, setDuracion] = useState(null) // ms, fija al terminar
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

  const luego = (fn, ms) => temporizadores.current.push(setTimeout(fn, ms))
  const empezarReloj = () => {
    inicio.current = Date.now()
    setInicioMs(inicio.current)
  }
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
  const enfocar = (bloque) => {
    setFoco(bloque)
    luego(() => setFoco((f) => (f === bloque ? null : f)), 2600)
  }
  const flujo = (n, extra) => emitir('llamada', { n, vivo: modoRef.current === 'real', ...extra })

  /**
   * Lo que el socio dijo (reconocido por voz o elegido en la simulación) actualiza lo que el
   * agente entiende y el estado del acuerdo. Proponer una fecha o confirmarla nunca registra nada.
   */
  const escucharSocio = (texto) => {
    registrar('Socio', texto)
    const r = entender(entRef.current, texto, caso)
    entRef.current = r.ent
    setEnt(r.ent)
    const claves = r.cambios.map((k) => (k === 'titular' ? 'identidad' : k))
    const antes = sisRef.current
    const despues = oir(antes, texto, caso)
    if (despues !== antes) {
      sisRef.current = despues
      setSis(despues)
      const a = despues.acuerdo
      if (a.estado === 'propuesto') {
        claves.push('fecha', 'monto')
        registrar('Sistema', `Fecha propuesta: ${a.fecha}. Todavía no es un compromiso`, 'estado')
      } else if (CAMBIO_ACUERDO[a.estado]) registrar('Sistema', CAMBIO_ACUERDO[a.estado], 'estado')
      enfocar('compromiso')
    }
    resaltar([...new Set(claves)])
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
    if (r.sis.acuerdo && r.sis.acuerdo.fecha !== antes.acuerdo?.fecha) resaltar(['fecha', 'monto'])
    registrar('Sistema', r.evento, r.rechazo ? 'aviso' : 'sistema')
    if (!r.rechazo) {
      enfocar(BLOQUE[nombre])
      flujo(ETAPA[nombre] ?? 1, { tipo: 'herramienta', nombre, texto: r.evento })
    }
    return r.resultado
  }

  const voz = useVoiceAgent({
    onToolCall: herramienta,
    onEvent: (tipo, d) => {
      if (tipo === 'connected') {
        empezarReloj()
        registrar('Llamada', 'Conectada: micrófono y voz reales', 'estado')
      } else if (tipo === 'user') escucharSocio(d.text)
      else if (tipo === 'agent') registrar('Agente', d.text)
      else if (tipo === 'interrupted') registrar('Llamada', `El socio interrumpió a ${persona().nombre}`, 'estado')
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
    setInicioMs(0)
    setDuracion(null)
    setEnt(ENTENDIDO_INICIAL)
    setSis(SISTEMA_INICIAL)
    setEventos([])
    setNuevos([])
    setFoco(null)
    setResumen(null)
    setSilencio(false)
    setHabla('escucha')
    setSimEtapa('saludo')
    setSimOcupado(false)
  }

  const terminar = (motivo) => {
    if (motivo) registrar('Llamada', motivo, 'estado')
    // Una propuesta que el socio no confirmó queda cancelada: al colgar nunca se registra sola.
    const final = cerrarLlamada(sisRef.current)
    if (final !== sisRef.current) {
      sisRef.current = final
      setSis(final)
      registrar('Sistema', 'La propuesta no se confirmó: no se registró', 'aviso')
    }
    const dur = inicio.current ? Date.now() - inicio.current : 0
    setDuracion(dur)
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
    empezarReloj()
    emitir('llamada', { tipo: 'inicio', n: 0 })
    flujo(1, { tipo: 'etapa', texto: 'Simulación guiada iniciada: sin voz real' })
    registrar('Llamada', 'Simulación guiada: sin voz real', 'estado')
    setSimOcupado(true)
    setHabla('agente')
    await pausa(700)
    if (corrida.current !== mia) return
    registrar('Agente', saludo())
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
      await pausa(p.herramienta ? 1000 : 850)
      if (corrida.current !== mia) return
      if (p.herramienta) herramienta(p.herramienta, p.args)
      else registrar('Agente', p.agente)
    }
    setHabla('escucha')
    setSimEtapa(siguiente)
    setSimOcupado(false)
    if (siguiente === 'fin') {
      await pausa(1100)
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

  // Quién habla (por nivel real de audio) y silencio prolongado. Solo cambia el estado cuando cambia el valor.
  useEffect(() => {
    if (fase !== 'llamada' || modo !== 'real' || !viva) return
    const id = setInterval(() => {
      const l = voz.levels()
      const socio = !voz.muted && l.mic > 0.07
      if (socio || voz.agentSpeaking || l.out > 0.02) actividad.current = Date.now()
      setHabla(voz.agentSpeaking ? 'agente' : socio ? 'socio' : 'escucha')
      setSilencio(Date.now() - actividad.current > 12000)
    }, 150)
    return () => clearInterval(id)
  }, [fase, modo, viva, voz.agentSpeaking, voz.muted]) // eslint-disable-line react-hooks/exhaustive-deps

  // Si el presentador cambia de sección, la llamada se cuelga: no queda un micrófono abierto.
  useEffect(() => {
    if (visible) return
    if (viva || conectando) voz.stop()
    if (modo === 'sim' && fase === 'llamada') colgar()
  }, [visible]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => temporizadores.current.forEach(clearTimeout), [])

  // Estado del flujo de agentes, derivado de lo que realmente pasó.
  const a = sis.acuerdo
  const cerrado = a?.estado === 'registrado' || sis.derivado || sis.pago || sis.identidad === 'equivocado'
  const etapa = cerrado || (a && a.estado !== 'propuesto') ? 3 : sis.historial ? 2 : 1
  const faseFlujo = fase === 'previa' ? 'idle' : fase === 'llamada' ? 'running' : sis.derivado ? 'awaiting' : 'done'
  const estadoLinea =
    fase === 'previa'
      ? 'Lista para empezar'
      : fase === 'fin'
        ? 'Llamada terminada'
        : modo === 'sim'
          ? simOcupado
            ? `${persona().nombre} responde`
            : 'Su turno: elija qué responde el socio'
          : conectando
            ? 'Conectando la llamada…'
            : voz.muted
              ? 'Micrófono silenciado'
              : habla === 'agente'
                ? `${persona().nombre} está hablando`
                : habla === 'socio'
                  ? 'Usted está hablando'
                  : `${persona().nombre} le escucha`
  useEffect(() => {
    report('llamada', { phase: faseFlujo, stage: faseFlujo === 'idle' ? 0 : etapa, status: estadoLinea })
    if (fase === 'fin') flujo(etapa, { tipo: faseFlujo === 'done' ? 'fin' : 'aprobacion', texto: 'Llamada terminada' })
  }, [faseFlujo, etapa]) // eslint-disable-line react-hooks/exhaustive-deps

  // Lo que entendió el agente: una sola fuente (el estado de la conversación) para cada dato.
  const filas = useMemo(() => {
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
    const ac = sis.acuerdo
    const fecha = ac?.fecha ?? ent.fecha?.texto
    const dentro = ac ? ac.dentro : ent.fecha?.dentro
    const monto = montoActual(sis, ent, caso)
    return [
      { k: 'identidad', label: 'Identidad', v: identidad, tono: sis.identidad === 'verificada' ? 'ok' : 'alerta', nota: null },
      { k: 'motivo', label: 'Motivo del atraso', v: ent.motivo },
      { k: 'fecha', label: ac?.estado === 'registrado' ? 'Fecha de pago acordada' : 'Fecha de pago propuesta', v: mayus(fecha), corrige: true, tono: dentro ? 'ok' : 'alerta', nota: fecha && sis.historial ? (dentro ? 'Dentro de la regla' : 'Fuera de la regla: la decide un asesor') : null },
      { k: 'monto', label: 'Monto', v: monto?.texto, corrige: true, tono: 'alerta', nota: monto?.parcial ? 'Pago parcial: lo decide un asesor' : null },
      { k: 'preguntas', label: 'Preguntas del socio', v: ent.preguntas.length ? ent.preguntas.join(' · ') : null },
      { k: 'ayuda', label: 'Ayuda solicitada', v: ent.ayuda, tono: 'alerta' },
    ]
  }, [sis, ent, caso])
  const pendiente = useMemo(() => faltantes(sis, ent), [sis, ent])

  const real = modo === 'real'
  const cambiarVoz = (id) => setPer(elegirVoz(id))
  const enLlamada = fase === 'llamada'
  const leerNiveles = real && viva ? voz.levels : null

  const avisoError = error && modo !== 'sim' && (
    <div role="alert" className="flex shrink-0 flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-[15px] text-amber-900" data-aviso-error>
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
  )

  return (
    <div className="space-y-4" data-llamada={fase} data-modo={modo ?? 'ninguno'}>
      {!enLlamada && (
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
      )}

      {!enLlamada && avisoError}

      {fase === 'previa' && (
        <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,420px)]">
          <Card className="p-5">
            <p className="flex items-center gap-2 text-[13px] font-semibold uppercase tracking-[0.06em] text-muted">
              <UserRound size={15} aria-hidden /> Su papel en la llamada
            </p>
            <h2 className="mt-2 text-[22px] font-semibold leading-tight text-ink">Usted es {caso.socio}, socio de la Cooperativa.</h2>
            <p className="mt-2 max-w-[62ch] text-[16px] leading-relaxed text-zinc-700">
              Tiene una cuota de <span className="num font-semibold text-ink">{fmtUSD(caso.cuota, true)}</span> vencida hace {caso.diasMora} días. {per.nombre} le llamará, confirmará que habla con usted y buscará una fecha de pago.
            </p>
            <ul className="mt-3 space-y-1.5 text-[15.5px] leading-snug text-zinc-700">
              <li>
                Cuando le pida su año de nacimiento, diga <span className="font-semibold text-ink">{caso.anioTexto}</span>.
              </li>
              <li>Conteste como en una llamada normal. Puede interrumpir o corregirse.</li>
              <li>Proponer una fecha no la registra: {per.nombre} le pedirá que la confirme.</li>
            </ul>
            <p className="mt-4 text-[13.5px] font-medium text-muted">Frases para probar</p>
            <ul className="mt-1.5 flex flex-wrap gap-1.5">
              {['El viernes sí puedo pagar.', 'Sí, confirmo el acuerdo.', 'Quisiera cambiar la fecha.', 'Solo puedo pagar la mitad.', 'Necesito hablar con un asesor.', 'Ya realicé el pago ayer.', 'No soy la persona que busca.'].map((f) => (
                <li key={f} className="rounded-full border border-line bg-subtle px-3 py-1 text-[14px] text-zinc-700">
                  «{f}»
                </li>
              ))}
            </ul>
            <p className="mt-4 flex items-center gap-1.5 text-[13.5px] text-muted">
              <Headphones size={14} aria-hidden /> Mejor con audífonos, para que el micrófono no capte la voz del agente.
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
            <div className="mt-4" data-voces>
              <label className="flex flex-wrap items-center gap-2 text-[14.5px] text-ink">
                <span className="font-semibold">Voz del agente</span>
                <select value={per.id} onChange={(e) => cambiarVoz(e.target.value)} className="h-9 rounded-lg border border-line bg-white px-2 text-[14.5px]" data-voz>
                  {[['m', 'Voz de hombre'], ['f', 'Voz de mujer']].map(([g, titulo]) => (
                    <optgroup key={g} label={titulo}>
                      {VOCES.filter((v) => v.genero === g).map((v) => (
                        <option key={v.id} value={v.id}>
                          {v.id[0].toUpperCase() + v.id.slice(1)} · {v.nota}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </label>
              <p className="mt-1.5 text-[13.5px] leading-snug text-muted">
                El agente se presenta como {per.nombre}. {per.genero === 'm' ? 'El servicio no tiene una voz de hombre nativa de español: estas pueden sonar con acento.' : per.id === 'lola' ? 'Es la única voz nativa de español.' : 'Puede sonar con acento.'} Se aplica a la próxima llamada.
              </p>
            </div>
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

      {enLlamada && (
        <div className="flex flex-col gap-3 lg:h-[calc(100dvh-var(--barra,0px)-var(--margen,32px))] lg:min-h-[430px]" data-llamada-area>
          {avisoError}
          {/* Cabecera compacta de la llamada */}
          <header className="relative z-20 shrink-0 rounded-xl bg-[#0a2f4e] text-white" data-cabecera-llamada>
            <div className="flex min-h-[56px] flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2">
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white/15 text-[15px] font-semibold" aria-hidden>
                  {per.nombre[0]}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-[16px] font-semibold leading-tight">{per.nombre}, asistente virtual</p>
                  <p className="truncate text-[13px] leading-tight text-white/70">Llamada a {caso.socio}</p>
                </div>
              </div>

              <p className="flex min-w-0 items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-[14px] font-medium" aria-live="polite" data-estado-llamada={habla}>
                <span className={`h-2 w-2 shrink-0 rounded-full ${!real ? 'bg-amber-400' : !viva ? 'animate-pulse-dot bg-amber-400' : habla === 'agente' ? 'bg-[#7db8ea]' : habla === 'socio' ? 'bg-emerald-400' : 'bg-white/50'}`} />
                <span className="truncate">{estadoLinea}</span>
              </p>

              {real ? (
                <div className="flex min-w-0 flex-1 basis-[150px] items-center gap-2" title={`Azul: voz de ${per.nombre}. Verde: su micrófono.`}>
                  <Onda leer={leerNiveles} silenciado={voz.muted} className="h-9 max-w-[280px]" fondo="rgba(255,255,255,0.22)" agente="#7db8ea" socio="#34d399" />
                  <span className="hidden shrink-0 text-[12.5px] text-white/65 2xl:inline">Voz real</span>
                </div>
              ) : (
                <p className="flex min-w-0 flex-1 basis-[150px] items-center gap-2 text-[13.5px] font-medium text-amber-200" data-indicador="guiada">
                  <PlayCircle size={15} className="shrink-0" aria-hidden />
                  <span className="truncate">Conversación guiada · sin audio</span>
                </p>
              )}

              <p className="shrink-0 text-[20px] font-semibold leading-none">
                <Reloj inicio={inicioMs} fijo={duracion} />
              </p>
              <div className="flex shrink-0 gap-2">
                {real && (
                  <button type="button" onClick={() => voz.setMuted(!voz.muted)} disabled={!viva} aria-pressed={voz.muted} className={`inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-[14px] font-semibold transition-colors disabled:opacity-40 ${voz.muted ? 'bg-white text-[#0a2f4e]' : 'bg-white/15 text-white hover:bg-white/25'}`} data-accion="silenciar">
                    {voz.muted ? <MicOff size={15} aria-hidden /> : <Mic size={15} aria-hidden />} {voz.muted ? 'Activar micrófono' : 'Silenciar'}
                  </button>
                )}
                <button type="button" onClick={colgar} className="inline-flex h-9 items-center gap-1.5 rounded-full bg-red-600 px-3.5 text-[14px] font-semibold text-white transition-colors hover:bg-red-700" data-accion="colgar">
                  <PhoneOff size={15} aria-hidden /> Colgar
                </button>
                <button type="button" onClick={toggleTecnico} aria-expanded={tecnico} className="inline-flex h-9 items-center gap-1 rounded-full px-2.5 text-[13.5px] font-medium text-white/75 transition-colors hover:bg-white/10 hover:text-white" data-accion-detalle>
                  Detalle <ChevronDown size={14} className={`transition-transform duration-200 ${tecnico ? 'rotate-180' : ''}`} aria-hidden />
                </button>
              </div>
            </div>
            {/* Agentes que intervienen: una sola línea para no competir con la conversación. */}
            <ol className="flex flex-wrap items-center gap-x-5 gap-y-1 rounded-b-xl bg-white/[0.07] px-4 py-1.5 text-[12.5px]" data-agentes-llamada aria-label="Agentes que intervienen">
              {AGENTES_LLAMADA.map((t, i) => {
                const estado = i === 0 || i + 1 === etapa ? 'activo' : i + 1 < etapa ? 'hecho' : 'espera'
                return (
                  <li key={t} data-estado={estado} className={`flex items-center gap-1.5 ${estado === 'espera' ? 'text-white/45' : 'text-white/90'}`}>
                    <span className={`grid h-3.5 w-3.5 place-items-center rounded-full ${estado === 'hecho' ? 'bg-emerald-400 text-[#0a2f4e]' : estado === 'activo' ? 'bg-[#7db8ea]' : 'border border-white/40'}`}>{estado === 'hecho' && <Check size={10} strokeWidth={3.5} aria-hidden />}</span>
                    {t}
                  </li>
                )
              })}
            </ol>
            {tecnico && (
              <div className="absolute right-0 top-full z-30 mt-2 max-h-[52dvh] w-[min(760px,100%)] space-y-3 overflow-y-auto rounded-xl border border-line bg-white p-3 text-ink shadow-[0_24px_48px_-20px_rgba(10,47,78,0.45)]" data-detalle-llamada>
                <Ficha demo="llamada" />
                <LineaTecnica demo="llamada" />
                <p className="text-[12.5px] leading-snug text-muted">Los datos captados se extraen en el navegador del texto reconocido y de los argumentos de las herramientas que llama el agente.</p>
              </div>
            )}
          </header>

          {real && silencio && (
            <p role="status" className="shrink-0 rounded-lg border border-amber-200 bg-amber-50 px-4 py-2 text-[14px] text-amber-900" data-aviso-silencio>
              {voz.muted ? 'Tiene el micrófono silenciado. Actívelo para seguir.' : 'No se escucha su voz. Hable más cerca del micrófono o revise que esté activo.'}
            </p>
          )}

          <div className="grid min-h-0 flex-1 gap-3 lg:grid-cols-[minmax(0,45fr)_minmax(0,25fr)_minmax(0,30fr)]">
            <Conversacion eventos={eventos} parcial={real ? voz.partial : ''} escribe={modo === 'sim' && simOcupado} conectando={real && conectando}>
              {modo === 'sim' ? (
                <div className="shrink-0 border-t border-line bg-white px-4 py-3" data-opciones>
                  <p className="text-[13px] font-medium text-muted">{simOcupado ? `${per.nombre} responde…` : 'El socio responde:'}</p>
                  <div className="mt-1.5 flex flex-wrap gap-2">
                    {opciones(simEtapa, sis).map((o) => (
                      <button key={o} type="button" disabled={simOcupado} onClick={() => responderSim(o)} className="rounded-full border border-brand/40 bg-white px-4 py-2 text-left text-[15.5px] font-medium text-ink transition-colors hover:border-brand hover:bg-brand-tint disabled:opacity-40">
                        {o}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <p className="shrink-0 border-t border-line px-4 py-2.5 text-[13.5px] leading-snug text-muted">Si {per.nombre} entendió mal, dígaselo de palabra. Para registrar un acuerdo le pedirá su confirmación: responda «sí, confirmo».</p>
              )}
            </Conversacion>

            <Entendido filas={filas} nuevos={nuevos} acuerdo={a} pendiente={pendiente} activa />

            <SistemaCobranza sis={sis} caso={caso} foco={foco} />
          </div>
        </div>
      )}
    </div>
  )
}
