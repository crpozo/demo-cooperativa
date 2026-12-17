import { mulberry32 } from '../datos/socios.js'
import { CAMPANA, calcular } from './escenario.js'

/**
 * Resultados simulados de la campaña de crédito vehicular. Conjunto determinista: cada cifra del
 * tablero sale de aquí y de los registros ficticios que se generan abajo, nunca de un número suelto.
 * La solicitud de Andrés Torres forma parte de las 38; se cuenta entre las derivadas solo cuando
 * un asesor la toma en la pestaña Oportunidades.
 */
export const EMBUDO = [
  { id: 'enviados', nombre: 'Mensajes enviados', n: CAMPANA.audiencia },
  { id: 'entregados', nombre: 'Mensajes entregados', n: Math.round(CAMPANA.audiencia * 0.965) },
  { id: 'leidos', nombre: 'Mensajes leídos', n: Math.round(CAMPANA.audiencia * 0.785) },
  { id: 'respuestas', nombre: 'Respuestas', n: 362 },
  { id: 'simulaciones', nombre: 'Simulaciones', n: 214 },
  { id: 'solicitudes', nombre: 'Solicitudes', n: 38 },
  { id: 'derivadas', nombre: 'Derivadas a asesores', n: 26 },
]
const N = Object.fromEntries(EMBUDO.map((e) => [e.id, e.n]))

/** Resultado de cada socio que respondió: categorías excluyentes que suman todas las respuestas. */
export const SIN_INTERES = 49
export function distribucion() {
  const conSim = N.simulaciones
  const sinSim = N.respuestas - conSim
  return [
    { id: 'solicitud', nombre: 'Solicitud confirmada', n: N.solicitudes, color: '#4D8B12' },
    { id: 'simulacion', nombre: 'Simulación sin solicitud', n: conSim - N.solicitudes, color: '#2F6FB8' },
    { id: 'consulta', nombre: 'Consulta sin simulación', n: sinSim - SIN_INTERES, color: '#F4B400' },
    { id: 'sin-interes', nombre: 'Sin interés', n: SIN_INTERES, color: '#C3CDD7' },
  ]
}

/** Solicitudes ficticias de otros socios (todas menos la de Andrés) con su monto a financiar. Las primeras ya pasaron a un asesor. */
let cacheSolicitudes
export function solicitudesFicticias() {
  if (cacheSolicitudes) return cacheSolicitudes
  const r = mulberry32(20261216)
  cacheSolicitudes = Array.from({ length: N.solicitudes - 1 }, (_, i) => {
    const precio = 11000 + Math.round((r() * 19000) / 500) * 500
    const entrada = Math.round((precio * (0.15 + r() * 0.2)) / 500) * 500
    return { i, monto: precio - entrada, derivada: i < N.derivadas }
  })
  return cacheSolicitudes
}

const repartir = (pesos, total) => {
  // Mayor resto: enteros que suman exactamente `total`.
  const s = pesos.reduce((a, b) => a + b, 0)
  const crudo = pesos.map((p) => (p / s) * total)
  const base = crudo.map(Math.floor)
  let falta = total - base.reduce((a, b) => a + b, 0)
  crudo.map((v, i) => [v - base[i], i]).sort((a, b) => b[0] - a[0]).forEach(([, i]) => falta-- > 0 && base[i]++)
  return base
}

/** Actividad de la campaña cada dos horas durante tres días (inicio: martes 09:00). */
const DIAS = ['Mar', 'Mié', 'Jue', 'Vie']
export function actividad() {
  const pasos = 37
  const peso = (h, retraso) => {
    const t = Math.max(0, h - retraso)
    const hora = (9 + h) % 24
    const diurno = hora >= 8 && hora <= 21 ? 1 : 0.12
    return h < retraso ? 0 : Math.exp(-t / 16) * diurno
  }
  const horas = Array.from({ length: pasos }, (_, k) => k * 2)
  const resp = repartir(horas.map((h) => (h === 0 ? 0 : peso(h, 0))), N.respuestas)
  const sol = repartir(horas.map((h) => (h === 0 ? 0 : peso(h, 3))), N.solicitudes)
  let a = 0
  let b = 0
  return horas.map((h, k) => {
    a += resp[k]
    b += sol[k]
    const abs = 9 + h
    return { h, etiqueta: `${DIAS[Math.floor(abs / 24)]} ${String(abs % 24).padStart(2, '0')}:00`, respuestas: a, solicitudes: b }
  })
}

/**
 * Indicadores del tablero. `andres`: la solicitud registrada en la demostración (o null);
 * `params`: valores actuales del ejemplo, para que su monto coincida con el resto de pestañas.
 */
export function resultados({ params, andres = null } = {}) {
  const otras = solicitudesFicticias()
  const derivadasOtras = otras.filter((x) => x.derivada)
  const andresDerivada = !!andres?.asesor
  const montoAndres = calcular(params).financiado
  const derivadas = derivadasOtras.length + (andresDerivada ? 1 : 0)
  const potencial = derivadasOtras.reduce((s, x) => s + x.monto, 0) + (andresDerivada ? montoAndres : 0)
  const embudo = EMBUDO.map((e) => (e.id === 'derivadas' ? { ...e, n: derivadas } : e))
  return {
    embudo,
    enviados: N.enviados,
    respuestas: N.respuestas,
    solicitudes: N.solicitudes,
    derivadas,
    potencial,
    tasaRespuesta: N.respuestas / N.enviados,
    tasaSimulacion: N.simulaciones / N.respuestas,
    conversion: N.solicitudes / N.respuestas,
    tasaDerivacion: derivadas / N.solicitudes,
    distribucion: distribucion(),
    actividad: actividad(),
    montoAndres,
  }
}

/** $2,22 M · formato ejecutivo en millones, con coma decimal. */
export const millones = (n) => `$${(n / 1e6).toFixed(2).replace('.', ',')} M`
export const porcentaje = (x, dec = 1) => `${(x * 100).toFixed(dec).replace('.', ',')}%`
