import { DPF, VISTA } from '../datos/tasas.js'

/** Formato de la tienda: $15.000 y $494,64, como se escribe en Ecuador. */
export function usd(n, dec = 0) {
  if (n == null || Number.isNaN(n)) return '—'
  const [e, d] = Math.abs(n).toFixed(dec).split('.')
  return `${n < 0 ? '-' : ''}$${e.replace(/\B(?=(\d{3})+(?!\d))/g, '.')}${d ? `,${d}` : ''}`
}
export const pct = (n, dec = 2) => (n == null ? '—' : `${n.toFixed(dec).replace('.', ',')}%`)
export const miles = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.')

/** Cuota fija mensual (amortización francesa). Tasa nominal anual en %. */
export function cuotaFrancesa(monto, tasaAnual, meses) {
  if (!(monto > 0) || !(meses > 0)) return 0
  const i = tasaAnual / 100 / 12
  if (i === 0) return monto / meses
  return (monto * i) / (1 - Math.pow(1 + i, -meses))
}

/** Tabla de amortización sin redondeos intermedios. `metodo`: 'frances' | 'aleman'. */
export function tablaAmortizacion({ monto, tasa, meses, metodo = 'frances' }) {
  const i = tasa / 100 / 12
  const filas = []
  let saldo = monto
  const fija = cuotaFrancesa(monto, tasa, meses)
  const capitalFijo = monto / meses
  for (let n = 1; n <= meses; n++) {
    const interes = saldo * i
    const capital = metodo === 'aleman' ? capitalFijo : fija - interes
    saldo = Math.max(0, saldo - capital)
    filas.push({ n, cuota: capital + interes, interes, capital, saldo: n === meses ? 0 : saldo })
  }
  return filas
}

/**
 * Simulación de crédito. Con `precio` y `entrada` financia la diferencia; si no, usa `monto`.
 * No incluye seguros, impuestos ni otros cargos.
 */
export function simularCredito({ precio, entrada = 0, monto, tasa, meses, metodo = 'frances' }) {
  const financiado = Math.max(0, precio != null ? precio - entrada : monto ?? 0)
  const tabla = tablaAmortizacion({ monto: financiado, tasa, meses, metodo })
  const totalPagar = tabla.reduce((s, f) => s + f.cuota, 0)
  return {
    financiado,
    tasa,
    meses,
    metodo,
    cuota: tabla[0]?.cuota ?? 0,
    cuotaFinal: tabla[tabla.length - 1]?.cuota ?? 0,
    interesTotal: totalPagar - financiado,
    totalPagar,
    tabla,
  }
}

/** Compara plazos para un mismo monto y tasa. */
export const compararPlazos = ({ monto, tasa, plazos, metodo }) => plazos.map((meses) => simularCredito({ monto, tasa, meses, metodo }))

/** El plazo más corto cuya cuota cabe en el presupuesto mensual; null si ninguno cabe. */
export function plazoParaPresupuesto({ monto, tasa, plazos, presupuesto }) {
  return [...plazos].sort((a, b) => a - b).find((m) => cuotaFrancesa(monto, tasa, m) <= presupuesto + 1e-9) ?? null
}

/** Monto máximo que se puede financiar con una cuota dada (inversa de la cuota francesa). */
export function montoParaCuota(cuota, tasaAnual, meses) {
  const i = tasaAnual / 100 / 12
  return i === 0 ? cuota * meses : (cuota * (1 - Math.pow(1 + i, -meses))) / i
}

export const tasaVista = (saldo) => VISTA.find((b) => saldo <= b.hasta).tasa

/**
 * Ahorro programado. Supuesto ilustrativo: el aporte entra al inicio de cada mes y el interés
 * se calcula cada mes sobre el saldo (tasa anual / 12) y se capitaliza.
 * `tasa` puede ser un número o una función del saldo (ahorro a la vista).
 */
export function simularAhorro({ inicial = 0, aporte = 0, meses, tasa }) {
  let saldo = inicial
  let interes = 0
  const evolucion = []
  for (let n = 1; n <= meses; n++) {
    saldo += aporte
    const t = typeof tasa === 'function' ? tasa(saldo) : tasa
    const ganado = (saldo * t) / 100 / 12
    saldo += ganado
    interes += ganado
    evolucion.push({ n, saldo, interes })
  }
  return { aportado: inicial + aporte * meses, interes, saldoFinal: saldo, evolucion }
}

/** Tasa del depósito a plazo fijo según la matriz. Devuelve null fuera de lo publicado: nunca extrapola. */
export function tasaDpf(monto, dias) {
  if (!(monto >= DPF.minimo) || !(dias >= DPF.plazoMinimo)) return null
  const banda = DPF.bandas.find((b) => monto <= b.hasta) ?? DPF.bandas[DPF.bandas.length - 1]
  let col = 0
  DPF.plazos.forEach((p, i) => {
    if (dias >= p) col = i
  })
  return { tasa: banda.tasas[col], plazoBanda: DPF.plazos[col], banda }
}

/** Inversión a plazo fijo. Supuesto: interés simple, año comercial de 360 días, pago al vencimiento. */
export function simularInversion({ monto, dias }) {
  const r = tasaDpf(monto, dias)
  if (!r) return null
  const interes = (monto * r.tasa * dias) / 100 / 360
  return { monto, dias, tasa: r.tasa, plazoBanda: r.plazoBanda, banda: r.banda, interes, total: monto + interes }
}

export const SUPUESTOS = {
  credito: 'Cálculo ilustrativo con la tasa nominal anual referencial. No incluye seguros, impuestos ni otros cargos, y no constituye una aprobación de crédito.',
  ahorro: 'Supuesto ilustrativo: aportes al inicio de cada mes e interés mensual capitalizado sobre el saldo. El rendimiento real depende de las condiciones vigentes.',
  inversion: 'Supuesto: interés simple, año de 360 días y pago al vencimiento. Rendimiento bruto estimado, antes de impuestos y retenciones.',
}
