// Motor del Centro de operaciones: una simulación por eventos discretos.
// Cada solicitud recorre los pasos de su tipo; cada paso lo toma un agente con un número
// limitado de frentes simultáneos, así que se forman colas reales. Todas las cifras de la
// pantalla se calculan a partir de este estado: no hay contadores independientes.
// Es una simulación de carga de trabajo con datos ficticios, no una medición de capacidad.

import { TIPOS, crearSolicitud, mezcla } from './datos.js'

/** Frentes simultáneos de cada agente en la simulación (parámetro de la demo, no un dato medido). */
export const CAPACIDAD = { atencion: 6, documental: 5, financiero: 4, cumplimiento: 4, operaciones: 5, seguimiento: 4 }
export const ORDEN_AGENTES = ['atencion', 'documental', 'financiero', 'cumplimiento', 'operaciones', 'seguimiento']

/** Generador determinista: la misma carga produce siempre la misma simulación. */
export function azar(semilla) {
  let a = semilla >>> 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function crear(n, semilla = 2026) {
  const r = azar(semilla + n * 7919)
  const ventana = n === 1 ? 0 : Math.min(80, 5 + n * 0.75) // segundos simulados en que llegan todas
  const tipos = mezcla(n, r)
  const casos = tipos
    .map((tipo) => ({ tipo, llegada: n === 1 ? 0 : r() * ventana }))
    .sort((a, b) => a.llegada - b.llegada)
    .map((x, i) => ({
      ...crearSolicitud(x.tipo, i, r),
      llegada: x.llegada,
      estado: 'programada', // programada | cola | procesando | intervencion | completada
      paso: -1,
      agente: null,
      accion: '',
      pendiente: null,
      finT: null,
      historial: [],
      evidencias: [],
      rev: 0,
    }))
  const sim = {
    n,
    t: 0,
    casos,
    porId: new Map(casos.map((c) => [c.id, c])),
    eventos: [], // ordenados por tiempo
    cursor: 0,
    agentes: Object.fromEntries(ORDEN_AGENTES.map((id) => [id, { activos: new Set(), cola: [], hechos: 0 }])),
  }
  casos.forEach((c) => programar(sim, c.llegada, 'llega', c.id))
  return sim
}

function programar(sim, t, tipo, id) {
  const ev = { t, tipo, id }
  let lo = sim.cursor
  let hi = sim.eventos.length
  while (lo < hi) {
    const mid = (lo + hi) >> 1
    if (sim.eventos[mid].t <= t) lo = mid + 1
    else hi = mid
  }
  sim.eventos.splice(lo, 0, ev)
}

const anotar = (c, t, quien, texto) => {
  c.historial.push({ t, quien, texto })
  c.rev++
}

function iniciar(sim, c, t) {
  const paso = c.pasos[c.paso]
  sim.agentes[paso.agente].activos.add(c.id)
  c.estado = 'procesando'
  c.agente = paso.agente
  c.accion = paso.accion
  anotar(c, t, paso.agente, `Empieza: ${paso.accion}`)
  programar(sim, t + paso.dur, 'termina', c.id)
}

function encolar(sim, c, idx, t) {
  c.paso = idx
  const paso = c.pasos[idx]
  const ag = sim.agentes[paso.agente]
  if (ag.activos.size < CAPACIDAD[paso.agente]) return iniciar(sim, c, t)
  ag.cola.push(c.id)
  c.estado = 'cola'
  c.agente = paso.agente
  c.accion = `En cola: ${paso.accion}`
  anotar(c, t, 'coordinador', 'En cola: el agente tiene todos sus frentes ocupados')
}

function completar(c, t) {
  c.estado = 'completada'
  c.agente = null
  c.accion = c.resultado
  c.pendiente = null
  c.finT = t
  anotar(c, t, 'coordinador', `Completada: ${c.resultado}`)
}

function procesar(sim, ev) {
  const c = sim.porId.get(ev.id)
  if (ev.tipo === 'llega') {
    anotar(c, ev.t, 'coordinador', `Solicitud recibida por ${c.canal}. Se asigna al ${TIPOS[c.tipo].primero}`)
    return encolar(sim, c, 0, ev.t)
  }
  // 'termina': el agente suelta el caso y toma el siguiente de su cola.
  const paso = c.pasos[c.paso]
  const ag = sim.agentes[paso.agente]
  ag.activos.delete(c.id)
  ag.hechos++
  c.evidencias.push({ agente: paso.agente, titulo: paso.accion, lineas: paso.evidencia })
  anotar(c, ev.t, paso.agente, `Termina: ${paso.hecho}`)
  const sig = ag.cola.shift()
  if (sig) iniciar(sim, sim.porId.get(sig), ev.t)

  if (c.humano && c.humano.despues === c.paso && !c.humano.resuelto) {
    c.estado = 'intervencion'
    c.agente = 'persona'
    c.accion = 'Espera a una persona'
    c.pendiente = c.humano.motivo
    return anotar(c, ev.t, 'coordinador', `Se detiene y pide a una persona: ${c.humano.motivo}`)
  }
  if (c.paso + 1 < c.pasos.length) return encolar(sim, c, c.paso + 1, ev.t)
  completar(c, ev.t)
}

/** Avanza el reloj simulado `dt` segundos y procesa los eventos que vencen. Devuelve cuántos procesó. */
export function avanzar(sim, dt) {
  sim.t += dt
  let n = 0
  while (sim.cursor < sim.eventos.length && sim.eventos[sim.cursor].t <= sim.t) {
    procesar(sim, sim.eventos[sim.cursor++])
    n++
  }
  return n
}

/** El presentador marca que una persona atendió el caso: el flujo sigue desde donde se detuvo. */
export function resolver(sim, id) {
  const c = sim.porId.get(id)
  if (!c || c.estado !== 'intervencion') return false
  c.humano.resuelto = true
  c.pendiente = null
  anotar(c, sim.t, 'persona', `Una persona atendió el caso: ${c.humano.motivo}`)
  if (c.paso + 1 < c.pasos.length) encolar(sim, c, c.paso + 1, sim.t)
  else completar(c, sim.t)
  return true
}

/** Las cuatro métricas, contadas sobre el estado real de cada solicitud. */
export function metricas(sim) {
  const m = { recibidas: 0, procesando: 0, completadas: 0, intervencion: 0, porLlegar: 0 }
  for (const c of sim.casos) {
    if (c.estado === 'programada') m.porLlegar++
    else {
      m.recibidas++
      if (c.estado === 'completada') m.completadas++
      else if (c.estado === 'intervencion') m.intervencion++
      else m.procesando++
    }
  }
  return m
}

export const transcurrido = (sim, c) => Math.max(0, (c.finT ?? sim.t) - c.llegada)

/** Ya no queda nada que los agentes puedan hacer solos (puede haber casos esperando a una persona). */
export const enReposo = (sim) => sim.cursor >= sim.eventos.length
