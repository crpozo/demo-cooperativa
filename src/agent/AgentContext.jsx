import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'

const Ctx = createContext(null)
const CANCEL = Symbol('cancel')

export const PERMISOS = [
  { id: 'forms', label: 'Autocompletar formularios' },
  { id: 'tables', label: 'Filtrar tablas y gráficos' },
  { id: 'auto', label: 'Ejecutar sin pedir aprobación' },
]

/**
 * Estado compartido del agente: lo que muestra el dock de cada demo,
 * los permisos del sidebar y el disparador "Ver al agente trabajar".
 */
export function AgentProvider({ children }) {
  const [states, setStates] = useState({})
  const [perms, setPerms] = useState({ forms: true, tables: true, auto: false })
  const handlers = useRef({})

  const report = useCallback((id, patch) => setStates((s) => ({ ...s, [id]: { ...s[id], ...patch } })), [])
  const register = useCallback((id, meta) => {
    handlers.current[id] = meta
  }, [])
  const play = useCallback((id) => handlers.current[id]?.play(), [])
  const toggle = useCallback((id) => setPerms((p) => ({ ...p, [id]: !p[id] })), [])

  const value = useMemo(() => ({ states, perms, report, register, play, toggle }), [states, perms, report, register, play, toggle])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export const useAgentShell = () => useContext(Ctx)

/**
 * Controlador de una demo. `start(script)` ejecuta una coreografía asíncrona;
 * el script recibe utilidades para narrar pasos, resaltar el componente
 * sobre el que opera el agente y escribir valores en vivo.
 */
export function useAgent(id, { total, needs, play }) {
  const { states, perms, report, register } = useContext(Ctx)
  const [focus, setFocus] = useState(null)
  const token = useRef(0)
  const permsRef = useRef(perms)
  permsRef.current = perms
  const playRef = useRef(play)
  playRef.current = play

  useEffect(() => {
    register(id, { play: () => playRef.current(), needs })
    report(id, { phase: 'idle', step: 0, total, needs })
    return () => {
      token.current += 1
    }
  }, [id, total, needs, register, report])

  const start = useCallback(
    (script) => {
      const mine = ++token.current
      const wait = (ms) =>
        new Promise((resolve, reject) => setTimeout(() => (token.current === mine ? resolve() : reject(CANCEL)), ms))
      const api = {
        wait,
        perms: () => permsRef.current,
        step: (n, status) => report(id, { phase: 'running', step: n, status }),
        say: (status) => report(id, { status }),
        focus: (target, label = 'Agente escribiendo…') => setFocus(target ? { id: target, label } : null),
        /** Escribe `text` progresivamente llamando a `set` (~`ms` en total). */
        type: async (text, set, ms = 380) => {
          const chunks = Math.min(text.length, Math.max(6, Math.round(ms / 26)))
          for (let i = 1; i <= chunks; i++) {
            set(text.slice(0, Math.ceil((text.length * i) / chunks)))
            await wait(ms / chunks)
          }
        },
        awaiting: () => {
          setFocus(null)
          report(id, { phase: 'awaiting', status: 'Esperando tu aprobación' })
        },
        done: (status) => {
          setFocus(null)
          report(id, { phase: 'done', status })
        },
      }
      setFocus(null)
      script(api).catch((e) => {
        if (e !== CANCEL) throw e
      })
    },
    [id, report],
  )

  const finish = useCallback((status) => report(id, { phase: 'done', status }), [id, report])
  const on = (target) => focus?.id === target
  return { start, finish, focus, on, phase: states[id]?.phase ?? 'idle', perms }
}
