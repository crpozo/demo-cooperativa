import { producto } from '../datos/catalogo.js'
import { INTERESES, mulberry32, nombreCompleto, semilla } from '../datos/socios.js'
import { EVENTOS, guionDe, resultado, simulacionEnvio } from './campana.js'

/** Oportunidades comerciales e indicadores: todo se deriva de los eventos simulados. */
export const ETAPAS = [
  { id: 'interes', nombre: 'Nuevo interés' },
  { id: 'conversacion', nombre: 'Conversación iniciada' },
  { id: 'simulacion', nombre: 'Simulación realizada' },
  { id: 'autorizado', nombre: 'Contacto autorizado' },
  { id: 'asesor', nombre: 'Asesor asignado' },
  { id: 'seguimiento', nombre: 'En seguimiento' },
  { id: 'cerrado', nombre: 'Cerrado' },
  { id: 'sin-interes', nombre: 'Sin interés' },
]
export const nombreEtapa = (id) => ETAPAS.find((e) => e.id === id)?.nombre ?? id
const PROXIMA = {
  interes: 'Esperar la respuesta del socio. Sin autorización no se le puede contactar.',
  conversacion: 'El agente continúa la conversación. Sin autorización no se le puede contactar.',
  simulacion: 'Pedir autorización de contacto si el socio desea avanzar.',
  autorizado: 'Asignar un asesor.',
  asesor: 'El asesor contacta al socio y revisa la simulación.',
  seguimiento: 'Confirmar la decisión del socio.',
  cerrado: 'Sin acciones pendientes.',
  'sin-interes': 'No contactar. Respetar la decisión del socio.',
}

const montoDe = (sim) => (sim ? sim.financiado ?? sim.monto ?? null : null)
const plazoDe = (sim) => (sim ? (sim.meses ?? sim.plazo ? `${sim.meses ?? sim.plazo} meses` : sim.dias ? `${sim.dias} días` : null) : null)

function deCampana(c, d) {
  const reloj = c.reloj ?? 0
  const t = d.t
  const hizo = (e) => t[e] != null && t[e] <= reloj
  const r = mulberry32(semilla(c.id, 'etapa', d.s.n))()
  let etapa = hizo('baja') ? 'sin-interes' : hizo('asesor') ? 'asesor' : hizo('autorizo') ? 'autorizado' : hizo('simulo') ? 'simulacion' : r < 0.5 ? 'conversacion' : 'interes'
  // En una campaña ya cerrada, parte de los casos asignados avanzó.
  if (etapa === 'asesor' && c.fecha) etapa = r < 0.4 ? 'seguimiento' : r < 0.55 ? 'cerrado' : 'asesor'
  const sim = hizo('simulo') ? d.sim : null
  return {
    id: `${c.id}:${d.s.n}`,
    ref: hizo('autorizo') ? `OP-2026-${String((semilla(c.id, d.s.n) % 9000) + 1000)}` : null,
    socio: d.s,
    nombre: nombreCompleto(d.s),
    productoId: c.productoId,
    campanaId: c.id,
    campana: c.nombre,
    etapa,
    tipo: sim?.tipo ?? null,
    sim,
    monto: montoDe(sim),
    plazo: plazoDe(sim),
    cuota: sim?.cuota ?? null,
    autorizado: hizo('autorizo'),
    asesor: hizo('asesor') ? d.asesor : null,
    guion: () => guionDe(c, d).filter((m) => m.t <= reloj),
    eventos: EVENTOS.filter(hizo),
  }
}

function deConversacion(conv, campanas) {
  const c = campanas.find((x) => x.id === conv.campanaId)
  const sim = conv.oportunidad?.sim ?? conv.sim ?? conv.guardadas[0]?.sim ?? null
  const etapa = conv.baja || conv.sinInteres ? 'sin-interes' : conv.oportunidad ? 'asesor' : conv.autorizacion === 'si' ? 'autorizado' : sim ? 'simulacion' : 'conversacion'
  return {
    id: `vivo:${conv.id}`,
    ref: conv.oportunidad?.ref ?? null,
    socio: conv.socio,
    nombre: nombreCompleto(conv.socio),
    productoId: conv.oportunidad?.productoId ?? sim?.productoId ?? conv.productoId,
    campanaId: conv.campanaId,
    campana: c?.nombre ?? 'Consulta directa desde el catálogo',
    etapa,
    tipo: sim?.tipo ?? null,
    sim,
    monto: montoDe(sim),
    plazo: plazoDe(sim),
    cuota: sim?.cuota ?? null,
    autorizado: conv.autorizacion === 'si',
    asesor: conv.oportunidad?.asesor ?? null,
    cotizaciones: conv.cotizaciones,
    convId: conv.id,
    enVivo: true,
    eventos: ['respondio', ...(sim ? ['simulo'] : []), ...(conv.autorizacion === 'si' ? ['autorizo'] : []), ...(conv.oportunidad ? ['asesor'] : []), ...(conv.baja ? ['baja'] : [])],
  }
}

/** Todas las oportunidades e intereses registrados, con los cambios hechos a mano en el CRM. */
export function oportunidades({ campanas, convs, crm }) {
  const lista = []
  for (const conv of Object.values(convs)) if (conv.mensajes.some((m) => m.de === 'socio')) lista.push(deConversacion(conv, campanas))
  for (const c of campanas) {
    if (!(c.reloj > 0)) continue
    for (const d of simulacionEnvio(c).dest) if ((d.t.respondio != null && d.t.respondio <= c.reloj) || (d.t.baja != null && d.t.baja <= c.reloj)) lista.push(deCampana(c, d))
  }
  return lista.map((o) => {
    const x = crm[o.id] ?? {}
    const etapa = x.etapa ?? o.etapa
    return { ...o, ...x, etapa, notas: x.notas ?? [], proxima: x.seguimiento ? `Seguimiento programado: ${x.seguimiento}.` : PROXIMA[etapa] }
  })
}

export const enVivoDe = (c, convs) => Object.values(convs).find((v) => v.campanaId === c.id)

/** Indicadores ejecutivos. Cada cifra sale de `resultado()` y de la lista de oportunidades. */
export function indicadores(estado) {
  const { campanas, convs } = estado
  const porCampana = campanas.map((c) => ({ c, p: producto(c.productoId), r: resultado(c, c.reloj ?? 0, enVivoDe(c, convs)) }))
  const total = Object.fromEntries([...EVENTOS, 'activas', 'oportunidades', 'volCredito', 'volCreditoAut', 'volInversion', 'volInversionAut'].map((k) => [k, porCampana.reduce((s, x) => s + x.r[k], 0)]))
  const ops = oportunidades(estado)
  const directas = ops.filter((o) => o.enVivo && !o.campanaId)
  for (const o of directas) {
    total.respondio++
    if (o.sim) total.simulo++
    if (o.autorizado) {
      total.autorizo++
      total.oportunidades++
    }
    if (o.asesor) total.asesor++
    if (o.tipo === 'credito') total.volCredito += o.monto ?? 0
    if (o.tipo === 'inversion') total.volInversion += o.monto ?? 0
  }
  const porEtapa = ETAPAS.map((e) => ({ ...e, n: ops.filter((o) => o.etapa === e.id).length }))
  const agrupa = new Map()
  for (const o of ops) {
    if (!o.productoId) continue
    const g = agrupa.get(o.productoId) ?? { p: producto(o.productoId), respuestas: 0, simulaciones: 0, oportunidades: 0, monto: 0 }
    if (o.eventos.includes('respondio')) g.respuestas++
    if (o.sim) g.simulaciones++
    if (o.autorizado) g.oportunidades++
    if (o.sim) g.monto += o.monto ?? 0
    agrupa.set(o.productoId, g)
  }
  const interes = INTERESES.map((i) => ({ ...i, n: ops.filter((o) => o.socio.intereses?.includes(i.id) || (o.enVivo && producto(o.productoId)?.objetivos?.includes(i.id))).length }))
  return {
    campanas: campanas.length,
    lanzadas: campanas.filter((c) => c.reloj > 0).length,
    total,
    porCampana,
    porEtapa,
    porProducto: [...agrupa.values()].sort((a, b) => b.respuestas - a.respuestas),
    interes,
    ops,
  }
}
