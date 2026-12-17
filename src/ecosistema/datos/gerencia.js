import { AGENCIAS, CORTE, DATOS, MESES, ULTIMO } from '../../gerencia/datos.js'

/**
 * Los cinco indicadores de la revisión quincenal de gerencia, calculados sobre la misma cartera
 * ficticia que consulta el asistente de análisis (`gerencia/datos.js`). No son cifras de la
 * Cooperativa ni indicadores regulatorios: son una simulación coherente para la demostración.
 *
 * Supuestos de la simulación:
 * - Colocación del mes = saldo del mes − saldo del mes anterior × (1 − amortización mensual).
 * - Provisiones = cartera vencida × 132 % + cartera por vencer × 1,1 %.
 * - Morosidad = cartera vencida ÷ cartera total. Cobertura = provisiones ÷ cartera vencida.
 */
export const AMORTIZACION = 0.028
const PROV_VENCIDA = 1.32
const PROV_VIGENTE = 0.011

export const PERIODOS = [
  { id: 'quincena', nombre: 'Quincena', largo: 'últimos 15 días', meses: 0.5 },
  { id: 'mes', nombre: 'Mes', largo: 'último mes', meses: 1 },
  { id: 'trimestre', nombre: 'Trimestre', largo: 'últimos 3 meses', meses: 3 },
  { id: 'anio', nombre: '12 meses', largo: 'últimos 12 meses', meses: 12 },
]
export { CORTE, MESES, AGENCIAS }

function serie(agencia) {
  const filtra = (xs) => (agencia ? xs.filter((x) => x.agencia === agencia) : xs)
  const cartera = filtra(DATOS.cartera)
  const socios = filtra(DATOS.socios)
  return MESES.map((m) => {
    const c = cartera.filter((x) => x.mes === m.i)
    const saldo = c.reduce((t, x) => t + x.saldo, 0)
    const vencido = c.reduce((t, x) => t + x.vencido, 0)
    const provisiones = vencido * PROV_VENCIDA + (saldo - vencido) * PROV_VIGENTE
    return {
      i: m.i,
      mes: m.corto,
      saldo,
      vencido,
      provisiones,
      socios: socios.filter((x) => x.mes === m.i).reduce((t, x) => t + x.socios, 0),
      morosidad: vencido / saldo,
      cobertura: provisiones / vencido,
    }
  }).map((x, i, xs) => ({ ...x, colocacion: i ? Math.max(0, x.saldo - xs[i - 1].saldo * (1 - AMORTIZACION)) : null }))
}

const SERIE = serie()
const POR_AGENCIA = Object.fromEntries(AGENCIAS.map((a) => [a.id, serie(a.id)]))

/** Valor de un saldo al inicio de la ventana (interpola para la quincena). */
function enMes(xs, k, campo) {
  const p = ULTIMO - k
  const a = xs[Math.floor(p)][campo]
  const b = xs[Math.ceil(p)][campo]
  return a + (b - a) * (p - Math.floor(p))
}
function colocado(xs, meses) {
  if (meses < 1) return xs[ULTIMO].colocacion * meses
  return xs.slice(ULTIMO - meses + 1, ULTIMO + 1).reduce((t, x) => t + x.colocacion, 0)
}

export const INDICADORES = [
  { id: 'colocacion', nombre: 'Colocación de créditos', unidad: 'usd', bueno: 'sube', ayuda: 'Monto desembolsado en el periodo' },
  { id: 'socios', nombre: 'Número de socios', unidad: 'n', bueno: 'sube', ayuda: 'Socios activos al corte' },
  { id: 'provisiones', nombre: 'Provisiones', unidad: 'usd', bueno: 'neutro', ayuda: 'Provisiones constituidas al corte' },
  { id: 'morosidad', nombre: 'Morosidad', unidad: 'pct', bueno: 'baja', ayuda: 'Cartera vencida sobre cartera total' },
  { id: 'cobertura', nombre: 'Cobertura', unidad: 'pct', bueno: 'sube', ayuda: 'Provisiones sobre cartera vencida' },
]

/** Valor al corte y variación frente al inicio del periodo. */
function medir(xs, id, meses) {
  if (id === 'colocacion') {
    const actual = colocado(xs, meses)
    // Comparación con el periodo inmediatamente anterior de la misma duración.
    const desde = ULTIMO - 2 * meses + 1
    if (meses >= 1 && desde < 1) return { actual, previo: null } // sin un periodo anterior completo
    const previo = meses < 1 ? xs[ULTIMO - 1].colocacion * meses : xs.slice(desde, ULTIMO - meses + 1).reduce((t, x) => t + x.colocacion, 0)
    return { actual, previo }
  }
  return { actual: xs[ULTIMO][id], previo: enMes(xs, meses, id) }
}

export function tablero(periodoId = 'quincena') {
  const p = PERIODOS.find((x) => x.id === periodoId) ?? PERIODOS[0]
  const meses = p.meses
  return INDICADORES.map((ind) => {
    const { actual, previo } = medir(SERIE, ind.id, meses)
    const cambio = previo == null ? null : ind.unidad === 'pct' ? actual - previo : (actual - previo) / previo
    return {
      ...ind,
      actual,
      previo,
      cambio,
      serie: SERIE.filter((x) => x[ind.id] != null).map((x) => ({ mes: x.mes, v: x[ind.id] })),
      agencias: AGENCIAS.map((a) => ({ id: a.id, nombre: a.nombre, ...medir(POR_AGENCIA[a.id], ind.id, meses) })).sort((x, y) => (ind.bueno === 'baja' ? x.actual - y.actual : y.actual - x.actual)),
    }
  })
}

/* Formato ejecutivo, con coma decimal. */
const coma = (n, d) => n.toFixed(d).replace('.', ',')
export function valor(ind, v) {
  if (ind.unidad === 'usd') return v >= 1e6 ? `$${coma(v / 1e6, 2)} M` : `$${coma(v / 1e3, 0)} mil`
  if (ind.unidad === 'pct') return `${coma(v * 100, 2)} %`
  return Math.round(v).toLocaleString('es-EC')
}
export function variacion(ind, c) {
  const s = c > 0 ? '+' : c < 0 ? '−' : ''
  if (ind.unidad === 'pct') return `${s}${coma(Math.abs(c) * 100, 2)} p. p.`
  return `${s}${coma(Math.abs(c) * 100, 1)} %`
}
/** 'bien' | 'mal' | 'neutro' según la dirección deseada del indicador. */
export function lectura(ind, c) {
  if (ind.bueno === 'neutro' || Math.abs(c) < 1e-6) return 'neutro'
  return (c > 0) === (ind.bueno === 'sube') ? 'bien' : 'mal'
}
