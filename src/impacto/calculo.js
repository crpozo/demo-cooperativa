// Cálculo del módulo «Impacto en la cooperativa». Funciones puras.
// Todo es una estimación a partir de supuestos que el usuario puede cambiar: el tiempo
// liberado se valora al costo por hora, pero NO es dinero ahorrado ni supone menos personal.

export const HORAS_JORNADA_MES = 160 // horas de trabajo de una persona a tiempo completo en un mes

export const CAMPOS = [
  { id: 'solicitudes', label: 'Solicitudes al mes', unidad: 'solicitudes', min: 0, max: 1e7, entero: true },
  { id: 'minManual', label: 'Tiempo manual por solicitud', unidad: 'minutos', min: 0, max: 10000 },
  { id: 'costoHora', label: 'Costo por hora del personal', unidad: 'USD', min: 0, max: 10000, dinero: true },
  { id: 'costoMensual', label: 'Costo mensual de la tecnología', unidad: 'USD', min: 0, max: 1e8, dinero: true },
  { id: 'costoInicial', label: 'Costo inicial de implementación', unidad: 'USD', min: 0, max: 1e9, dinero: true },
]
export const CAMPOS_ESCENARIO = [
  { id: 'cobertura', label: 'Solicitudes que pasan por el flujo asistido', unidad: '%', min: 0, max: 100 },
  { id: 'minAsistido', label: 'Tiempo asistido por solicitud', unidad: 'minutos', min: 0, max: 10000 },
]

/** Valores de ejemplo. Son hipotéticos: no describen a ninguna cooperativa. */
export const EJEMPLO = { solicitudes: '1200', minManual: '45', costoHora: '6.50', costoMensual: '900', costoInicial: '12000' }
export const ESCENARIOS = [
  { id: 'conservador', label: 'Conservador', cobertura: '30', minAsistido: '32' },
  { id: 'moderado', label: 'Moderado', cobertura: '50', minAsistido: '22' },
  { id: 'optimista', label: 'Optimista', cobertura: '70', minAsistido: '15' },
]

/** Convierte el texto de un campo en número. Acepta coma decimal. Devuelve { valor } o { error }. */
export function leer(texto, campo) {
  const limpio = String(texto ?? '').trim().replace(/\s/g, '').replace(/^\$/, '')
  if (limpio === '') return { error: 'Escriba un valor.' }
  const normal = /^\d{1,3}(,\d{3})+(\.\d+)?$/.test(limpio) ? limpio.replace(/,/g, '') : limpio.replace(',', '.')
  if (!/^-?\d*\.?\d+$/.test(normal)) return { error: 'Use solo números.' }
  const v = Number(normal)
  if (!Number.isFinite(v)) return { error: 'Use solo números.' }
  if (v < campo.min) return { error: campo.min === 0 ? 'No puede ser negativo.' : `Mínimo ${campo.min}.` }
  if (v > campo.max) return { error: campo.unidad === '%' ? 'Máximo 100%.' : 'El valor es demasiado alto.' }
  if (campo.entero && !Number.isInteger(v)) return { error: 'Use un número entero.' }
  return { valor: v }
}

/**
 * Estimación para un conjunto de valores ya validados.
 * `recuperacion`: meses para recuperar el costo inicial, 0 si no hay costo inicial,
 * o null si con estos supuestos no se recupera.
 */
export function estimar({ solicitudes, minManual, minAsistido, costoHora, cobertura, costoMensual, costoInicial }) {
  const asistidas = solicitudes * (cobertura / 100)
  const minutosLiberados = minManual - minAsistido // negativo si el flujo asistido tarda más
  const horasMes = (asistidas * minutosLiberados) / 60
  const horasAnio = horasMes * 12
  const horasHoy = (solicitudes * minManual) / 60
  const horasDespues = horasHoy - horasMes
  const jornadas = horasMes / HORAS_JORNADA_MES
  // Con el mismo tiempo del equipo, cuántas solicitudes más se podrían atender por el flujo asistido.
  const solicitudesExtra = horasMes > 0 && minAsistido > 0 ? (horasMes * 60) / minAsistido : 0
  const valorMes = horasMes * costoHora
  const beneficioAnual = valorMes * 12
  const costoAnual = costoMensual * 12
  const netoMes = valorMes - costoMensual
  const netoRecurrente = beneficioAnual - costoAnual
  const netoPrimerAnio = netoRecurrente - costoInicial
  const inversion = costoInicial + costoAnual
  const recuperacion = netoMes > 0 ? costoInicial / netoMes : null
  const roi = inversion > 0 ? (netoPrimerAnio / inversion) * 100 : null
  return {
    asistidas,
    minutosLiberados,
    horasMes,
    horasAnio,
    horasHoy,
    horasDespues,
    jornadas,
    solicitudesExtra,
    valorMes,
    beneficioAnual,
    costoAnual,
    netoMes,
    netoRecurrente,
    netoPrimerAnio,
    inversion,
    recuperacion,
    roi,
    acumulado: Array.from({ length: 13 }, (_, m) => ({ mes: m, valor: -costoInicial + netoMes * m })),
  }
}

/** Valida todos los campos. Devuelve { valores, errores }; `valores` es null si hay algún error. */
export function validar(base, escenario) {
  const errores = {}
  const valores = {}
  for (const c of CAMPOS) {
    const r = leer(base[c.id], c)
    if (r.error) errores[c.id] = r.error
    else valores[c.id] = r.valor
  }
  for (const c of CAMPOS_ESCENARIO) {
    const r = leer(escenario[c.id], c)
    if (r.error) errores[c.id] = r.error
    else valores[c.id] = r.valor
  }
  return { valores: Object.keys(errores).length ? null : valores, errores }
}

const usd0 = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })
const usd2 = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2 })
const num = (d) => new Intl.NumberFormat('en-US', { minimumFractionDigits: d, maximumFractionDigits: d })
export const f = {
  usd: (v) => (v < 0 ? `−${usd0.format(Math.abs(v))}` : usd0.format(v)),
  usd2: (v) => usd2.format(v),
  horas: (v) => `${v < 0 ? '−' : ''}${num(Math.abs(v) >= 100 || v === 0 ? 0 : 1).format(Math.abs(v))} h`,
  n: (v, d = 0) => `${v < 0 ? '−' : ''}${num(d).format(Math.abs(v))}`,
  pct: (v) => `${v < 0 ? '−' : ''}${num(0).format(Math.abs(v))}%`,
  meses: (v) => (v === null ? 'No se recupera' : v === 0 ? 'Sin costo inicial' : v < 1 ? 'Menos de 1 mes' : `${num(1).format(v)} meses`),
}

export const FORMULAS = [
  ['Solicitudes asistidas', 'solicitudes al mes × cobertura'],
  ['Horas liberadas al mes', 'solicitudes asistidas × (tiempo manual − tiempo asistido) ÷ 60'],
  ['Horas liberadas al año', 'horas liberadas al mes × 12'],
  ['Capacidad equivalente', `horas liberadas al mes ÷ ${HORAS_JORNADA_MES} horas de una jornada completa mensual`],
  ['Solicitudes adicionales posibles', 'horas liberadas al mes × 60 ÷ tiempo asistido'],
  ['Beneficio operativo anual', 'horas liberadas al año × costo por hora'],
  ['Beneficio neto del primer año', 'beneficio operativo anual − costo de tecnología de 12 meses − costo inicial'],
  ['Plazo de recuperación', 'costo inicial ÷ (valor mensual del tiempo liberado − costo mensual de tecnología), solo si el resultado mensual es positivo'],
  ['Retorno del primer año', 'beneficio neto del primer año ÷ (costo inicial + costo de tecnología de 12 meses)'],
]
export const SUPUESTOS = [
  'El tiempo liberado se valora al costo por hora del personal. Es capacidad disponible para otras tareas, no dinero que deja de gastarse.',
  'No se asume ninguna reducción de personal: la nómina es la misma en todos los escenarios.',
  'El único flujo de efectivo nuevo es el costo de la tecnología (mensual e inicial).',
  'La cobertura y el tiempo asistido son hipótesis. Solo un piloto con casos reales puede confirmarlas.',
  'No se incluyen costos de capacitación, cambios de proceso ni efectos sobre la calidad o el riesgo.',
  `Una jornada completa se toma como ${HORAS_JORNADA_MES} horas al mes.`,
]
