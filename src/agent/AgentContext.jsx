import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'

const Ctx = createContext(null)
const CANCEL = Symbol('cancel')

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

  const report = useCallback((id, patch) => setStates((s) => ({ ...s, [id]: { ...s[id], ...patch } })), [])
  const toggle = useCallback((id) => setPerms((p) => ({ ...p, [id]: !p[id] })), [])

  const value = useMemo(() => ({ states, perms, cursor, setCursor, report, toggle }), [states, perms, cursor, report, toggle])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export const useAgentShell = () => useContext(Ctx)

/**
 * Controlador de una demo. `start(script)` ejecuta una coreografía asíncrona:
 * el script mueve el cursor del agente entre elementos marcados con
 * `data-agent`, simula clics y escribe carácter por carácter.
 */
export function useAgent(id, { needs } = {}) {
  const { states, perms, cursor, setCursor, report } = useContext(Ctx)
  const token = useRef(0)
  const permsRef = useRef(perms)
  permsRef.current = perms

  useEffect(() => {
    report(id, { phase: 'idle', stage: 0, status: '' })
    return () => {
      token.current += 1
    }
  }, [id, report])

  const start = useCallback(
    (script) => {
      const mine = ++token.current
      const wait = (ms) =>
        new Promise((resolve, reject) => setTimeout(() => (token.current === mine ? resolve() : reject(CANCEL)), ms))
      const point = (target, label) => setCursor(target ? { demo: id, target, label, clicks: 0 } : null)
      const api = {
        wait,
        perms: () => permsRef.current,
        stage: (n, status) => report(id, { phase: 'running', stage: n, status }),
        say: (status) => report(id, { status }),
        /** Mueve el cursor del agente hasta `target` y espera a que llegue. */
        go: async (target, label) => {
          point(target, label)
          await wait(430)
        },
        click: async () => {
          setCursor((c) => (c ? { ...c, clicks: c.clicks + 1 } : c))
          await wait(240)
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
      script(api).catch((e) => {
        if (e !== CANCEL) throw e
      })
    },
    [id, report, setCursor],
  )

  const finish = useCallback((status) => report(id, { phase: 'done', status }), [id, report])
  const on = (target) => cursor?.demo === id && cursor.target === target
  const state = states[id] ?? { phase: 'idle', stage: 0 }
  const blocked = needs && !perms[needs] ? PERMISOS.find((p) => p.id === needs).label : null
  return { id, start, finish, on, state, phase: state.phase, running: state.phase === 'running', perms, blocked }
}
