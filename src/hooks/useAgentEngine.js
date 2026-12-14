import { useCallback, useRef, useState } from 'react'
import { horaActual } from '../lib/format.js'

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const vacio = () => ({ credito: [], cumplimiento: [], operacion: [], comercial: [] })

/**
 * Motor de ejecución simulada de agentes. Todo corre en el navegador:
 * cada paso avanza pendiente → ejecutando → verificado con su duración,
 * y cada pestaña conserva su propio historial (ejecuciones + auditoría).
 */
export function useAgentEngine() {
  const [timelines, setTimelines] = useState(vacio)
  const [running, setRunning] = useState({})
  const generation = useRef(0)
  const seq = useRef(0)

  const patchRun = (tab, id, fn) =>
    setTimelines((t) => ({ ...t, [tab]: t[tab].map((e) => (e.id === id ? fn(e) : e)) }))

  const setStep = (tab, id, index, status) =>
    patchRun(tab, id, (run) => ({
      ...run,
      steps: run.steps.map((s, i) => (i === index ? { ...s, status } : s)),
    }))

  const run = useCallback(async (tab, script, { onStep } = {}) => {
    const gen = generation.current
    const n = ++seq.current
    const id = `run-${n}`
    setRunning((r) => ({ ...r, [tab]: true }))
    setTimelines((t) => ({
      ...t,
      [tab]: [
        ...t[tab],
        {
          kind: 'run',
          id,
          traza: `TRZ-${String(4810 + n).padStart(6, '0')}`,
          agent: script.agent,
          title: script.title,
          hitl: script.hitl,
          at: horaActual(),
          status: 'running',
          steps: script.steps.map((s) => ({ ...s, status: 'pending' })),
        },
      ],
    }))

    for (let i = 0; i < script.steps.length; i++) {
      if (generation.current !== gen) return false
      setStep(tab, id, i, 'running')
      onStep?.(i, 'start')
      await sleep(Math.max(480, script.steps[i].ms))
      if (generation.current !== gen) return false
      setStep(tab, id, i, 'done')
      onStep?.(i, 'done')
      await sleep(110)
    }
    if (generation.current !== gen) return false
    patchRun(tab, id, (r) => ({ ...r, status: 'done' }))
    setRunning((r) => ({ ...r, [tab]: false }))
    return true
  }, [])

  const audit = useCallback((tab, { action, detail, actor, tone = 'neutral' }) => {
    const n = ++seq.current
    setTimelines((t) => ({
      ...t,
      [tab]: [
        ...t[tab],
        { kind: 'audit', id: `aud-${n}`, folio: `AUD-${String(90120 + n)}`, at: horaActual(), action, detail, actor, tone },
      ],
    }))
  }, [])

  const reset = useCallback(() => {
    generation.current += 1
    setTimelines(vacio())
    setRunning({})
  }, [])

  return { timelines, running, run, audit, reset }
}
