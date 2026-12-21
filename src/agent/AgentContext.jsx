import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'

const Ctx = createContext(null)
const CANCEL = Symbol('cancel')

/**
 * Ritmo de la demo: multiplica todas las esperas de las coreografías.
 * El público no es técnico; 1 era el ritmo original, demasiado rápido para seguirlo.
 */
export const RITMO = 1.9
/** Tiempo que tarda el cursor del agente en llegar a su destino (ms reales). */
export const VIAJE_CURSOR = 520 * RITMO

export const PERMISOS = [
  { id: 'forms', label: 'Autocompletar formularios' },
  { id: 'tables', label: 'Filtrar tablas y gráficos' },
  { id: 'auto', label: 'Ejecutar sin pedir aprobación' },
]

/**
 * Estado compartido del agente: etapa del pipeline de cada demo,
 * posición del cursor del agente y permisos del sidebar.
 */
export function AgentProvider({ children }) {
  const [states, setStates] = useState({})
  const [cursor, setCursor] = useState(null) // { demo, target, label, clicks, modo: 'observa' | 'actua' }
  // Resultado de una acción: { demo, target, k } resalta un momento lo que cambió.
  const [resultado, setResultado] = useState(null)
  const [perms, setPerms] = useState({ forms: true, tables: true, auto: false })
  const [guiado, setGuiado] = useState(false) // avanza solo; se detiene únicamente cuando una persona debe decidir

  const report = useCallback((id, patch) => setStates((s) => ({ ...s, [id]: { ...s[id], ...patch } })), [])
  const toggle = useCallback((id) => setPerms((p) => ({ ...p, [id]: !p[id] })), [])

  const toggleGuiado = useCallback(() => setGuiado((g) => !g), [])
  // Pausa global (modo presentación): congela la coreografía en curso sin cancelarla.
  const [pausado, setPausado] = useState(false)
  const pausadoRef = useRef(false)
  pausadoRef.current = pausado
  // Registro de eventos de cada demo: alimenta el flujo de agentes y la vista técnica.
  const [eventos, setEventos] = useState({})
  const emitir = useCallback((id, ev) => setEventos((m) => ({ ...m, [id]: [...(ev.tipo === 'inicio' ? [] : (m[id] ?? []).slice(-150)), { t: Date.now(), ...ev }] })), [])
  const [tecnico, setTecnico] = useState(false) // vista técnica: oculta por defecto
  const toggleTecnico = useCallback(() => setTecnico((v) => !v), [])
  // Ritmo: velocidad de la presentación, salto de acciones repetitivas y movimiento reducido.
  const [velocidad, setVelocidad] = useState('normal') // 'normal' | 'rapida'
  const velRef = useRef(1)
  velRef.current = velocidad === 'rapida' ? 0.5 : 1
  const [reducido, setReducido] = useState(() => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false)
  const reducidoRef = useRef(reducido)
  reducidoRef.current = reducido
  const saltarRef = useRef(null) // id de la demo cuya serie repetitiva se está saltando
  const saltar = useCallback((id) => (saltarRef.current = id), [])
  // Traslado de un dato: { demo, from, to, k } une el origen (documento) con su destino (campo del formulario).
  const [traslado, setTraslado] = useState(null)
  // Controles de cada demo ({ play, next }) para manejarla desde fuera: barra de presentación y teclado.
  const controles = useRef({})

  const value = useMemo(() => ({ states, perms, cursor, setCursor, report, toggle, guiado, toggleGuiado, setGuiado, pausado, setPausado, pausadoRef, controles, eventos, emitir, tecnico, toggleTecnico, velocidad, setVelocidad, velRef, reducido, setReducido, reducidoRef, saltar, saltarRef, traslado, setTraslado, resultado, setResultado }),
    [resultado, states, perms, cursor, report, toggle, guiado, toggleGuiado, pausado, eventos, emitir, tecnico, toggleTecnico, velocidad, reducido, saltar, traslado],
  )
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export const useAgentShell = () => useContext(Ctx)

/**
 * Controlador de una demo. `start(script)` ejecuta una coreografía asíncrona:
 * el script mueve el cursor del agente entre elementos marcados con
 * `data-agent`, simula clics y escribe carácter por carácter.
 *
 * En modo guiado, al pasar de una etapa a la siguiente la coreografía se detiene
 * (fase `paused`) y muestra el resumen de lo que acaba de hacer; `next()` la reanuda.
 */
export function useAgent(id, { needs } = {}) {
  const { states, perms, cursor, setCursor, report, guiado, pausadoRef, emitir, velRef, reducidoRef, saltarRef, setTraslado, setResultado } = useContext(Ctx)
  const token = useRef(0)
  const permsRef = useRef(perms)
  permsRef.current = perms
  const guiadoRef = useRef(guiado)
  guiadoRef.current = guiado
  const seguir = useRef(null)
  const elegir = useRef(null)

  useEffect(() => {
    report(id, { phase: 'idle', stage: 0, status: '' })
    return () => {
      token.current += 1
    }
  }, [id, report])

  const start = useCallback(
    (script) => {
      const mine = ++token.current
      const pausa = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
      let breve = false // dentro de una serie repetitiva, pasados los primeros elementos
      let lento = false // momento clave: el público necesita tiempo para mirar la evidencia
      let resultados = 0
      const saltando = () => saltarRef.current === id
      /** Espera en milisegundos reales: respeta la pausa y la cancelación. */
      const real = async (ms) => {
        await pausa(saltando() ? 0 : ms)
        while (pausadoRef.current && token.current === mine) await pausa(120)
        if (token.current !== mine) throw CANCEL
      }
      const wait = (ms) => real(ms * RITMO * velRef.current * (breve ? 0.45 : lento ? 1.5 : 1))
      const el = (t) => [...document.querySelectorAll(`[data-agent="${t}"]`)].find((x) => x.offsetParent !== null)
      let anterior = null
      let traslados = 0
      /** Duración del viaje del cursor según la distancia: los saltos cortos son rápidos. */
      const viaje = (target) => {
        const a = anterior && el(anterior)
        const b = el(target)
        if (!a || !b) return 520
        const ra = a.getBoundingClientRect()
        const rb = b.getBoundingClientRect()
        return Math.min(900, Math.max(260, 200 + Math.hypot(rb.left - ra.left, rb.top - ra.top) * 0.9))
      }
      let etapa = 0
      const ev = (tipo, extra) => emitir(id, { tipo, n: etapa, ...extra })
      ev('inicio')
            const api = {
        wait,
        perms: () => permsRef.current,
        /**
         * Entra a la etapa `n`. Si es una etapa nueva y el modo guiado está activo,
         * antes se detiene mostrando `hecho`: qué logró el agente en la etapa anterior.
         */
        stage: async (n, status, hecho) => {
          if (token.current !== mine) throw CANCEL
          if (n > etapa && etapa > 0) ev('resultado', { texto: hecho })
          if (n > etapa && etapa > 0 && guiadoRef.current) {
            ev('pausa')
            setCursor(null)
            report(id, { phase: 'paused', stage: etapa, status: hecho ?? 'Paso completado.' })
            await new Promise((resolve) => (seguir.current = resolve))
            seguir.current = null
            if (token.current !== mine) throw CANCEL
          }
          const nueva = n > etapa
          etapa = Math.max(etapa, n)
          ev(nueva ? 'etapa' : 'nota', { n, texto: status })
          report(id, { phase: 'running', stage: n, status })
        },
        say: (status) => {
          ev('nota', { texto: status })
          report(id, { status })
        },
        /**
         * Mueve el cursor del agente hasta `target` y espera a que llegue. Llega OBSERVANDO (lee la
         * fuente); en cuanto hace clic o escribe pasa a ACTUAR, y al irse deja ver el RESULTADO.
         */
        go: async (target, label, modo = 'observa') => {
          ev('cursor', { target, label, modo })
          const ms = reducidoRef.current || saltando() ? 0 : Math.round(viaje(target) * velRef.current * (lento ? 1.25 : 1))
          anterior = target
          setCursor({ demo: id, target, label, clicks: 0, ms, modo })
          await real(ms + 160) // llegada y un instante para leer la etiqueta
        },
        /** OBSERVAR: el agente lee una fuente concreta (un mensaje, un documento, un registro). */
        observar: async (target, label, ms = 420) => {
          await api.go(target, label, 'observa')
          await wait(ms)
        },
        /** ACTUAR: el agente hace algo visible sobre `target` (abrir, completar, seleccionar, adjuntar). */
        actuar: (target, label) => api.go(target, label, 'actua'),
        /** RESULTADO: resalta un momento lo que cambió como consecuencia de la acción. */
        resultado: (target) => {
          if (!saltando()) setResultado({ demo: id, target, k: `${mine}-${++resultados}` })
        },
        /**
         * Momento clave (una diferencia, una corrección del socio, una aprobación): baja el ritmo y
         * deja tiempo para mirar la evidencia. Se puede pausar y saltar como cualquier otra espera.
         */
        evidencia: async (ms = 1300) => {
          lento = true
          report(id, { clave: true })
          try {
            await wait(ms)
          } finally {
            lento = false
            report(id, { clave: false })
          }
        },
        /** Muestra un dato viajando desde su origen (`from`) hasta su destino (`to`), ambos `data-agent`. */
        transfer: (from, to) => {
          if (!saltando()) setTraslado({ demo: id, from, to, k: `${mine}-${++traslados}` })
        },
        /**
         * Recorre una lista repetitiva: los primeros `detalle` elementos a ritmo normal y el resto
         * en modo breve (sin tecleo y con esperas cortas). `fn(item, i, breve)` puede omitir pasos si `breve`.
         */
        serie: async (items, fn, detalle = 2) => {
          for (const [i, it] of items.entries()) {
            if (i >= detalle && !breve) {
              breve = true
              report(id, { repetitivo: true })
            }
            await fn(it, i, breve)
          }
          const salto = saltando()
          breve = false
          if (salto) saltarRef.current = null
          report(id, { repetitivo: false })
          if (salto) await real(350)
        },
        click: async () => {
          setCursor((c) => (c ? { ...c, clicks: c.clicks + 1, modo: 'actua' } : c))
          await wait(300)
        },
        hide: () => setCursor(null),
        /** Escribe `text` carácter por carácter llamando a `set`. */
        type: async (text, set, ms = 420) => {
          setCursor((c) => (c && c.modo !== 'actua' ? { ...c, modo: 'actua' } : c))
          if (breve || reducidoRef.current) {
            set(text)
            return wait(180)
          }
          const delay = Math.min(34, Math.max(9, ms / text.length))
          const jump = Math.max(1, Math.ceil(text.length / (ms / delay)))
          for (let i = jump; i < text.length + jump; i += jump) {
            set(text.slice(0, i))
            await wait(delay)
          }
        },
        awaiting: (status = 'Esperando su aprobación', stage = 4) => {
          ev('resultado')
          ev('aprobacion')
          setCursor(null)
          report(id, { phase: 'awaiting', stage, status })
        },
        /**
         * Decisión a mitad del flujo: se detiene en la etapa actual hasta que una persona elige
         * (`agent.resolve(valor)`) y devuelve ese valor. El flujo continúa después.
         */
        decision: async (status) => {
          ev('aprobacion')
          setCursor(null)
          report(id, { phase: 'awaiting', stage: etapa, status })
          const valor = await new Promise((resolve) => (elegir.current = resolve))
          elegir.current = null
          if (token.current !== mine) throw CANCEL
          report(id, { phase: 'running', stage: etapa, status: '' })
          return valor
        },
        done: (status) => {
          ev('resultado')
          ev('fin', { texto: status })
          setCursor(null)
          report(id, { phase: 'done', status })
        },
      }
      setCursor(null)
      setTraslado(null)
      setResultado(null)
      if (saltarRef.current === id) saltarRef.current = null
      report(id, { repetitivo: false, clave: false })
      seguir.current = null
      elegir.current = null
      script(api).catch((e) => {
        if (e !== CANCEL) throw e
      })
    },
    [id, report, setCursor, pausadoRef, emitir, velRef, reducidoRef, saltarRef, setTraslado, setResultado],
  )

  const finish = useCallback(
    (status) => {
      emitir(id, { tipo: 'fin', texto: status, humano: true })
      report(id, { phase: 'done', status })
    },
    [id, report, emitir],
  )
  const next = useCallback(() => seguir.current?.(), [])
  const resolve = useCallback((valor) => elegir.current?.(valor), [])
  const on = (target) => cursor?.demo === id && cursor.target === target
  const state = states[id] ?? { phase: 'idle', stage: 0 }
  const blocked = needs && !perms[needs] ? PERMISOS.find((p) => p.id === needs).label : null
  return { id, start, finish, next, resolve, on, state, phase: state.phase, running: state.phase === 'running', perms, blocked }
}
