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
  const [cursor, setCursor] = useState(null) // { demo, target, label, clicks }
  const [perms, setPerms] = useState({ forms: true, tables: true, auto: false })
  const [guiado, setGuiado] = useState(true) // se detiene al terminar cada paso hasta que el presentador continúa

  const report = useCallback((id, patch) => setStates((s) => ({ ...s, [id]: { ...s[id], ...patch } })), [])
  const toggle = useCallback((id) => setPerms((p) => ({ ...p, [id]: !p[id] })), [])

  const toggleGuiado = useCallback(() => setGuiado((g) => !g), [])
  // Pausa global (modo presentación): congela la coreografía en curso sin cancelarla.
  const [pausado, setPausado] = useState(false)
  const pausadoRef = useRef(false)
  pausadoRef.current = pausado
  // Controles de cada demo ({ play, next }) para manejarla desde fuera: barra de presentación y teclado.
  const controles = useRef({})

  const value = useMemo(() => ({ states, perms, cursor, setCursor, report, toggle, guiado, toggleGuiado, setGuiado, pausado, setPausado, pausadoRef, controles }),
    [states, perms, cursor, report, toggle, guiado, toggleGuiado, pausado],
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
  const { states, perms, cursor, setCursor, report, guiado, pausadoRef } = useContext(Ctx)
  const token = useRef(0)
  const permsRef = useRef(perms)
  permsRef.current = perms
  const guiadoRef = useRef(guiado)
  guiadoRef.current = guiado
  const seguir = useRef(null)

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
      const wait = async (ms) => {
        await pausa(ms * RITMO)
        while (pausadoRef.current && token.current === mine) await pausa(120)
        if (token.current !== mine) throw CANCEL
      }
      let etapa = 0
      const point = (target, label) => setCursor(target ? { demo: id, target, label, clicks: 0 } : null)
      const api = {
        wait,
        perms: () => permsRef.current,
        /**
         * Entra a la etapa `n`. Si es una etapa nueva y el modo guiado está activo,
         * antes se detiene mostrando `hecho`: qué logró el agente en la etapa anterior.
         */
        stage: async (n, status, hecho) => {
          if (token.current !== mine) throw CANCEL
          if (n > etapa && etapa > 0 && guiadoRef.current) {
            setCursor(null)
            report(id, { phase: 'paused', stage: etapa, status: hecho ?? 'Paso completado.' })
            await new Promise((resolve) => (seguir.current = resolve))
            seguir.current = null
            if (token.current !== mine) throw CANCEL
          }
          etapa = Math.max(etapa, n)
          report(id, { phase: 'running', stage: n, status })
        },
        say: (status) => report(id, { status }),
        /** Mueve el cursor del agente hasta `target` y espera a que llegue. */
        go: async (target, label) => {
          point(target, label)
          await wait(520)
        },
        click: async () => {
          setCursor((c) => (c ? { ...c, clicks: c.clicks + 1 } : c))
          await wait(300)
        },
        hide: () => setCursor(null),
        /** Escribe `text` carácter por carácter llamando a `set`. */
        type: async (text, set, ms = 420) => {
          const delay = Math.min(34, Math.max(9, ms / text.length))
          const jump = Math.max(1, Math.ceil(text.length / (ms / delay)))
          for (let i = jump; i < text.length + jump; i += jump) {
            set(text.slice(0, i))
            await wait(delay)
          }
        },
        awaiting: () => {
          setCursor(null)
          report(id, { phase: 'awaiting', stage: 4, status: 'Esperando tu aprobación' })
        },
        done: (status) => {
          setCursor(null)
          report(id, { phase: 'done', status })
        },
      }
      setCursor(null)
      seguir.current = null
      script(api).catch((e) => {
        if (e !== CANCEL) throw e
      })
    },
    [id, report, setCursor, pausadoRef],
  )

  const finish = useCallback((status) => report(id, { phase: 'done', status }), [id, report])
  const next = useCallback(() => seguir.current?.(), [])
  const on = (target) => cursor?.demo === id && cursor.target === target
  const state = states[id] ?? { phase: 'idle', stage: 0 }
  const blocked = needs && !perms[needs] ? PERMISOS.find((p) => p.id === needs).label : null
  return { id, start, finish, next, on, state, phase: state.phase, running: state.phase === 'running', perms, blocked }
}
