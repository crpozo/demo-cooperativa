import { CORTE, OFICIALES, oficial } from './institucion.js'
import {
  ACTUAL,
  ATRASOS,
  MESES,
  PRODUCTOS,
  QUINCENAS,
  REFERENCIAS,
  SOLICITUDES_ABIERTAS,
  TRAMOS,
  cartera,
  colocado,
  fmt,
  meta,
  metaEn,
  operacionesEn,
  periodo,
  producto,
  socios,
  ventana,
} from './modelo.js'

/**
 * Indicadores de Gerencia calculados sobre el escenario de `modelo.js`. Los usan el tablero, el
 * asistente gerencial y el informe ejecutivo: una cifra se calcula en un solo lugar.
 *
 * Saldos: valor al corte frente al valor al inicio del periodo.
 * Flujos: total del periodo frente al periodo anterior de igual duración.
 */
export const KPIS = [
  {
    id: 'colocacion',
    nombre: 'Colocación de créditos',
    tipo: 'flujo',
    unidad: 'usd',
    bueno: 'sube',
    definicion: 'Monto desembolsado en el periodo: suma de todas las operaciones de crédito desembolsadas.',
  },
  {
    id: 'socios',
    nombre: 'Número de socios',
    tipo: 'saldo',
    unidad: 'n',
    bueno: 'sube',
    definicion: 'Socios activos al corte. Socios al inicio del periodo + socios nuevos − socios retirados.',
  },
  {
    id: 'provisiones',
    nombre: 'Provisiones',
    tipo: 'saldo',
    unidad: 'usd',
    bueno: 'neutro',
    definicion: 'Provisiones constituidas al corte. Simplificación de la demo: porcentaje por tramo de atraso (1 %, 5 %, 25 %, 50 % y 100 %) más una provisión genérica del 1,5 % de la cartera.',
  },
  {
    id: 'morosidad',
    nombre: 'Morosidad',
    tipo: 'saldo',
    unidad: 'pct',
    bueno: 'baja',
    definicion: 'Cartera improductiva ÷ cartera bruta. Simplificación de la demo: se considera improductivo el saldo de las operaciones con más de 30 días de atraso.',
  },
  {
    id: 'cobertura',
    nombre: 'Cobertura',
    tipo: 'saldo',
    unidad: 'pct',
    bueno: 'sube',
    definicion: 'Provisiones constituidas ÷ cartera improductiva.',
  },
]
export const kpi = (id) => KPIS.find((k) => k.id === id)

export function valor(k, v) {
  if (v == null) return '—'
  return k.unidad === 'usd' ? fmt.M(v) : k.unidad === 'pct' ? fmt.pct(v, 2) : fmt.n(v)
}
export function variacion(k, actual, previo) {
  if (previo == null || actual == null) return null
  return k.unidad === 'pct' ? actual - previo : previo ? actual / previo - 1 : null
}
export const textoVariacion = (k, c) => (c == null ? '—' : k.unidad === 'pct' ? fmt.pp(c) : fmt.var(c))
/** 'bien' | 'mal' | 'neutro' según el significado financiero del indicador. */
export function lectura(k, c) {
  if (c == null || k.bueno === 'neutro' || Math.abs(c) < 1e-6) return 'neutro'
  return (c > 0) === (k.bueno === 'sube') ? 'bien' : 'mal'
}

/** Doce meses calendario hasta el corte (diciembre de 2026 va al 15). */
export const ULTIMOS_MESES = MESES.slice(-12)
const ultimaQ = (m) => m.qs.at(-1)

function valorSaldo(id, q) {
  if (id === 'socios') return socios(q)
  const c = cartera(q)
  return { provisiones: c.provisiones, morosidad: c.morosidad, cobertura: c.cobertura }[id]
}

function referencia(id, v, valorActual) {
  const c = cartera()
  if (id === 'colocacion') {
    const m = metaEn(v.actual)
    const x = valorActual / m
    return { valor: m, texto: `Meta ${fmt.M(m)}`, avance: x, estado: x >= 1 ? 'cumple' : x >= 0.9 ? 'alerta' : 'riesgo', etiqueta: `${fmt.pct(x, 0)} de la meta` }
  }
  if (id === 'socios') {
    const x = valorActual / REFERENCIAS.sociosMeta
    return { valor: REFERENCIAS.sociosMeta, texto: `Meta ${fmt.n(REFERENCIAS.sociosMeta)}`, avance: x, estado: x >= 1 ? 'cumple' : x >= 0.98 ? 'alerta' : 'riesgo', etiqueta: `${fmt.pct(x, 1)} de la meta` }
  }
  if (id === 'provisiones') {
    const x = valorActual / c.improductiva
    return { valor: c.improductiva, texto: `Improductiva ${fmt.M(c.improductiva)}`, avance: x, estado: x >= REFERENCIAS.cobertura ? 'cumple' : 'riesgo', etiqueta: `Cubre ${fmt.pct(x, 0)}` }
  }
  if (id === 'morosidad') {
    return { valor: REFERENCIAS.morosidad, texto: `Tolerancia ${fmt.pct(REFERENCIAS.morosidad, 1)}`, estado: valorActual <= REFERENCIAS.morosidad ? 'cumple' : valorActual <= REFERENCIAS.morosidad + 0.005 ? 'alerta' : 'riesgo', etiqueta: valorActual <= REFERENCIAS.morosidad ? 'Dentro' : `${fmt.pp(valorActual - REFERENCIAS.morosidad)}` }
  }
  return { valor: REFERENCIAS.cobertura, texto: `Referencia ${fmt.pct(REFERENCIAS.cobertura, 0)}`, estado: valorActual >= REFERENCIAS.cobertura ? 'cumple' : 'riesgo', etiqueta: valorActual >= REFERENCIAS.cobertura ? 'Cumple' : 'Bajo la referencia' }
}

/** Los cinco indicadores estratégicos para el periodo elegido. */
export function tablero(periodoId) {
  const v = ventana(periodoId)
  return KPIS.map((k) => {
    const actual = k.tipo === 'flujo' ? colocado(v.actual) : valorSaldo(k.id, ACTUAL)
    const previo = k.tipo === 'flujo' ? colocado(v.previo) : valorSaldo(k.id, v.inicio)
    const serie = ULTIMOS_MESES.map((m) => ({ mes: m.corto, v: k.tipo === 'flujo' ? colocado(m.qs) : valorSaldo(k.id, ultimaQ(m)) }))
    const cambio = variacion(k, actual, previo)
    return { ...k, actual, previo, cambio, serie, referencia: referencia(k.id, v, actual) }
  })
}

/** Colocación mensual frente a la meta y al mismo mes del año anterior. */
export function colocacionMensual() {
  return ULTIMOS_MESES.map((m) => {
    const anterior = MESES.find((x) => x.anio === m.anio - 1 && x.mes === m.mes)
    // Para comparar meses incompletos, se toman las mismas quincenas del año anterior.
    const qsAnt = anterior ? anterior.qs.slice(0, m.qs.length) : null
    const real = colocado(m.qs)
    const objetivo = metaEn(m.qs)
    return { mes: m.corto + (m.parcial ? '*' : ''), largo: m.largo + (m.parcial ? ' (al 15)' : ''), real, meta: objetivo, anterior: qsAnt ? colocado(qsAnt) : null, cumplimiento: real / objetivo, operaciones: operacionesEn(m.qs).length }
  })
}

/** Composición de la cartera por línea de producto al corte. */
export function composicion(q = ACTUAL) {
  const total = cartera(q).saldo
  return PRODUCTOS.map((p) => {
    const c = cartera(q, [p.id])
    return { ...p, saldo: c.saldo, participacion: c.saldo / total, morosidad: c.morosidad, improductiva: c.improductiva, provisiones: c.provisiones, cobertura: c.cobertura }
  })
}

/** Morosidad total y por producto al cierre de cada mes. */
export function serieMorosidad() {
  return ULTIMOS_MESES.map((m) => {
    const q = ultimaQ(m)
    const fila = { mes: m.corto + (m.parcial ? '*' : ''), total: cartera(q).morosidad, cobertura: cartera(q).cobertura, referencia: REFERENCIAS.morosidad }
    for (const p of PRODUCTOS) fila[p.id] = cartera(q, [p.id]).morosidad
    return fila
  })
}

/** Cartera por tramo de atraso al corte, con el número de operaciones con atraso. */
export function antiguedad(productoId) {
  const c = productoId ? cartera(ACTUAL, [productoId]) : cartera()
  return TRAMOS.map((t) => ({
    ...t,
    saldo: c.tramos[t.id],
    participacion: c.tramos[t.id] / c.saldo,
    operaciones: t.id === 'aldia' ? null : ATRASOS.filter((a) => a.tramo === t.id && (!productoId || a.producto === productoId)).length,
  }))
}

/** Variación de morosidad por producto en el periodo, en puntos porcentuales. */
export function cambiosMorosidad(periodoId) {
  const v = ventana(periodoId)
  return PRODUCTOS.map((p) => {
    const hoy = cartera(ACTUAL, [p.id]).morosidad
    const antes = cartera(v.inicio, [p.id]).morosidad
    return { ...p, hoy, antes, cambio: hoy - antes }
  }).sort((a, b) => b.cambio - a.cambio)
}

/** Crecimiento de saldo por producto en el periodo. */
export function crecimientoProductos(periodoId) {
  const v = ventana(periodoId)
  return PRODUCTOS.map((p) => {
    const hoy = cartera(ACTUAL, [p.id]).saldo
    const antes = cartera(v.inicio, [p.id]).saldo
    return { ...p, hoy, antes, aumento: hoy - antes, crecimiento: hoy / antes - 1, colocado: colocado(v.actual, { producto: p.id }) }
  }).sort((a, b) => b.crecimiento - a.crecimiento)
}

/** Solicitudes abiertas que llevan más de 48 horas sin atención, con su oficial. */
export const atrasadas48 = () => SOLICITUDES_ABIERTAS.filter((s) => s.horasSinAtencion > 48).sort((a, b) => b.horasSinAtencion - a.horasSinAtencion)

/**
 * Hallazgos del periodo, calculados desde los mismos datos del tablero (máximo tres).
 * Cada uno indica su gravedad y adónde lleva cada acción.
 */
export function hallazgos(periodoId) {
  const v = ventana(periodoId)
  const p = periodo(periodoId)
  const lista = []
  const real = colocado(v.actual)
  const m = metaEn(v.actual)
  const x = real / m
  lista.push({
    id: 'meta',
    tono: x >= 1 ? 'bien' : x >= 0.9 ? 'alerta' : 'mal',
    texto: `La colocación ${p.titulo} alcanzó el ${fmt.pct(x, 0)} de la meta: ${fmt.M(real)} de ${fmt.M(m)}.`,
    analizar: { ruta: '/gerencia/comercial' },
    asistente: { tema: 'meta' },
  })
  const atr = atrasadas48()
  if (atr.length) {
    const porOf = OFICIALES.map((o) => ({ o, n: atr.filter((s) => s.oficial === o.id).length })).sort((a, b) => b.n - a.n)
    const sinOf = atr.filter((s) => !s.oficial).length
    lista.push({
      id: 'atrasadas',
      tono: atr.length > 8 ? 'mal' : 'alerta',
      texto: `${atr.length} solicitudes llevan más de 48 horas sin atención${porOf[0].n ? `; ${porOf[0].o.nombre} tiene ${porOf[0].n}` : ''}${sinOf ? ` y ${sinOf} siguen sin oficial asignado` : ''}.`,
      analizar: { ruta: '/gerencia/comercial', params: { foco: 'pendientes' } },
      detalle: { ruta: '/gestion/solicitudes' },
      asistente: { tema: 'atrasadas' },
    })
  }
  const peor = cambiosMorosidad(periodoId)[0]
  const total = cartera().morosidad - cartera(v.inicio).morosidad
  lista.push(
    Math.abs(peor.cambio) >= 0.0005
      ? {
          id: 'mora',
          tono: peor.cambio > 0.0015 ? 'mal' : peor.cambio > 0 ? 'alerta' : 'bien',
          texto: `La morosidad ${peor.del} ${peor.cambio > 0 ? 'subió' : 'bajó'} ${fmt.pp(Math.abs(peor.cambio)).replace('+', '')} ${EN_PERIODO[periodoId]} y se ubica en ${fmt.pct(peor.hoy, 2)}; la morosidad total ${total >= 0 ? 'sube' : 'baja'} ${fmt.pp(Math.abs(total)).replace('+', '')}`,
          analizar: { ruta: '/gerencia/cartera', params: { producto: peor.id } },
          asistente: { tema: 'mora', producto: peor.id },
        }
      : { id: 'mora', tono: 'bien', texto: `La morosidad se mantiene estable en ${fmt.pct(cartera().morosidad, 2)}.`, analizar: { ruta: '/gerencia/cartera' }, asistente: { tema: 'mora' } },
  )
  return lista.slice(0, 3)
}

export const EN_PERIODO = { quincena: 'en la quincena', mes: 'en el mes', trimestre: 'en el trimestre', anio: 'en 12 meses' }
export const tituloResumen = (periodoId) => `Resumen ${periodo(periodoId).titulo}`

export const nombreOficial = (id) => (id ? oficial(id)?.nombre ?? '—' : 'Sin asignar')
export const nombreProducto = (id) => producto(id)?.nombre ?? id
export { CORTE, QUINCENAS, meta }
