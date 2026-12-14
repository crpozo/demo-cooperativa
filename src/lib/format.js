const usd2 = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2 })
const usd0 = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })
const int = new Intl.NumberFormat('en-US')

export const fmtUSD = (n, decimals = false) => (decimals ? usd2 : usd0).format(n)
export const fmtInt = (n) => int.format(n)
export const fmtPct = (n, d = 2) => `${n.toFixed(d)}%`

/** Cuota fija mensual (sistema francés) a partir de la tasa nominal anual en %. */
export function cuotaMensual(monto, tasaAnual, meses) {
  const i = tasaAnual / 100 / 12
  return (monto * i) / (1 - Math.pow(1 + i, -meses))
}

export const horaActual = () =>
  new Date().toLocaleTimeString('es-EC', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })
