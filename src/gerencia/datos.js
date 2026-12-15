// Conjunto de datos ficticio de la Cooperativa para el asistente gerencial.
// Se genera una sola vez, de forma determinista, y todo lo que muestra el módulo
// (respuestas, gráficos, tablas e informe en PDF) se calcula a partir de él.
// Relaciones: agencia → socios, cartera por producto (saldo, vencido, operaciones),
// captaciones por producto y solicitudes de crédito individuales. No son datos reales.

import { AGENCIAS } from '../data/agencias.js'

function azar(semilla) {
  let a = semilla >>> 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const NOMBRE_MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
/** Trece cierres mensuales: de diciembre de 2025 a diciembre de 2026 (último, con corte al día 11). */
export const MESES = Array.from({ length: 13 }, (_, i) => {
  const m = (11 + i) % 12
  const anio = i === 0 ? 2025 : 2026
  return { i, corto: `${NOMBRE_MES[m].slice(0, 3)} ${String(anio).slice(2)}`, largo: `${NOMBRE_MES[m]} de ${anio}` }
})
export const ULTIMO = MESES.length - 1
export const CORTE = '11 de diciembre de 2026'

export const CREDITOS = [
  { id: 'micro', label: 'Microcrédito', ticket: 3200, peso: 0.5, crece: 0.011, mora: 0.041, sube: 0.0009 },
  { id: 'consumo', label: 'Crédito de consumo', ticket: 4800, peso: 0.32, crece: 0.006, mora: 0.031, sube: 0.0002 },
  { id: 'vivienda', label: 'Crédito de vivienda', ticket: 38000, peso: 0.18, crece: 0.003, mora: 0.016, sube: 0 },
]
export const DEPOSITOS = [
  { id: 'vista', label: 'Ahorros a la vista', porSocio: 900, crece: 0.005 },
  { id: 'plazo', label: 'Depósitos a plazo fijo', porSocio: 1100, crece: 0.012 },
  { id: 'programado', label: 'Ahorro programado', porSocio: 90, crece: 0.024 },
]
export const PRODUCTOS = [...CREDITOS.map((p) => ({ ...p, clase: 'credito' })), ...DEPOSITOS.map((p) => ({ ...p, clase: 'deposito' }))]
export const ESTADOS_SOLICITUD = ['En análisis', 'Documentos incompletos', 'En comité de crédito']

// Rasgos de cada agencia: qué tan apalancada está y cómo se comporta su mora.
const RASGO = {
  matriz: { cartera: 1.1, mora: -0.004, sube: 0 },
  sur: { cartera: 1.0, mora: 0.009, sube: 0.0011 },
  valle: { cartera: 0.95, mora: -0.006, sube: 0 },
  ibarra: { cartera: 0.9, mora: 0.002, sube: 0.0002 },
  ambato: { cartera: 1.05, mora: 0.001, sube: 0.0003 },
  riobamba: { cartera: 0.85, mora: 0.006, sube: 0.0005 },
  cuenca: { cartera: 0.9, mora: -0.008, sube: 0 },
  guayaquil: { cartera: 1.15, mora: 0.011, sube: 0.0013 },
}

function generar() {
  const r = azar(20261211)
  const ruido = (amp) => (r() - 0.5) * 2 * amp
  const cartera = [] // { mes, agencia, producto, saldo, vencido, operaciones }
  const captaciones = [] // { mes, agencia, producto, saldo }
  const socios = [] // { mes, agencia, socios }

  for (const ag of AGENCIAS) {
    const t = RASGO[ag.id]
    const sociosFin = ag.socios // dato de diciembre de 2026, el mismo del módulo de agencias
    for (const p of CREDITOS) {
      let saldo = sociosFin * 1250 * t.cartera * p.peso * (0.9 + r() * 0.1)
      let tasa = Math.max(0.006, p.mora + t.mora * (p.id === 'vivienda' ? 0.3 : 1) + ruido(0.002))
      for (const mes of MESES) {
        if (mes.i) {
          saldo *= 1 + p.crece + ruido(0.004)
          tasa = Math.max(0.005, tasa + (p.id === 'micro' ? p.sube + t.sube : p.sube + t.sube * 0.3) + ruido(0.0006))
        }
        const s = Math.round(saldo)
        cartera.push({ mes: mes.i, agencia: ag.id, producto: p.id, saldo: s, vencido: Math.round(s * tasa), operaciones: Math.max(1, Math.round(s / p.ticket)) })
      }
    }
    for (const p of DEPOSITOS) {
      let saldo = sociosFin * p.porSocio * (0.82 + r() * 0.12)
      for (const mes of MESES) {
        if (mes.i) saldo *= 1 + p.crece + ruido(0.005) + (p.id === 'vista' && mes.i === ULTIMO ? 0.012 : 0) // décimo tercero
        captaciones.push({ mes: mes.i, agencia: ag.id, producto: p.id, saldo: Math.round(saldo) })
      }
    }
    for (const mes of MESES) socios.push({ mes: mes.i, agencia: ag.id, socios: Math.round(sociosFin / 1.0035 ** (ULTIMO - mes.i)) })
  }

  // Solicitudes de crédito en trámite al corte: registros individuales.
  const totalSocios = AGENCIAS.reduce((s, a) => s + a.socios, 0)
  const solicitudes = Array.from({ length: 164 }, (_, i) => {
    let x = r() * totalSocios
    const ag = AGENCIAS.find((a) => (x -= a.socios) < 0) ?? AGENCIAS[0]
    x = r()
    const p = x < 0.58 ? CREDITOS[0] : x < 0.9 ? CREDITOS[1] : CREDITOS[2]
    x = r()
    const estado = x < 0.46 ? ESTADOS_SOLICITUD[0] : x < 0.74 ? ESTADOS_SOLICITUD[1] : ESTADOS_SOLICITUD[2]
    const base = p.id === 'vivienda' ? 22000 + r() * 48000 : p.id === 'consumo' ? 1500 + r() * 9000 : 800 + r() * 7500
    return {
      id: `SC-2026-${String(4100 + i)}`,
      agencia: ag.id,
      producto: p.id,
      estado,
      monto: Math.round(base / 100) * 100,
      dias: estado === ESTADOS_SOLICITUD[1] ? 6 + Math.floor(r() * 19) : estado === ESTADOS_SOLICITUD[2] ? 3 + Math.floor(r() * 9) : 1 + Math.floor(r() * 7),
    }
  })
  return { cartera, captaciones, socios, solicitudes }
}

export const DATOS = generar()
export { AGENCIAS }
