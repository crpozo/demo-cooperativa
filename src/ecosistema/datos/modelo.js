import { CORTE, OFICIALES, OFICINA } from './institucion.js'
import { OFERTAS, aliado, ahorro as ahorroOferta } from './marketplace.js'

/**
 * Escenario financiero simulado de la Cooperativa Politécnica: fuente única para Gerencia,
 * Gestión interna, el asistente gerencial y la analítica de PoliMarket.
 *
 * Todo es ficticio y determinista (la misma semilla produce siempre las mismas cifras). La escala
 * se calibró con referencias públicas de la Cooperativa (≈4.700 socios y ≈$17 M de cartera neta a
 * diciembre de 2025): ver docs/GERENCIA_REDESIGN.md. Los importes no son cifras oficiales.
 *
 * Unidad de tiempo: la quincena. Hay 48 quincenas, de la segunda de diciembre de 2024 (q = 0)
 * a la primera de diciembre de 2026 (q = 47, corte al 15 de diciembre).
 *
 * Indicadores de SALDO (al corte): cartera, cartera improductiva, provisiones, socios, captaciones.
 * Indicadores de FLUJO (en el periodo): colocación, operaciones desembolsadas, solicitudes,
 * socios nuevos y retirados, uso de PoliMarket.
 */

/* ───────── Utilidades deterministas ───────── */
function azar(semilla) {
  let a = semilla >>> 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const elegir = (r, pesos) => {
  const total = pesos.reduce((s, [, p]) => s + p, 0)
  let x = r() * total
  for (const [v, p] of pesos) if ((x -= p) < 0) return v
  return pesos.at(-1)[0]
}
const suma = (xs, f = (x) => x) => xs.reduce((s, x) => s + f(x), 0)
const redondear = (v, paso = 100) => Math.round(v / paso) * paso

/* ───────── Calendario ───────── */
export const N = 48
export const ACTUAL = N - 1
const MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
const FIN_MES = (anio, mes) => new Date(anio, mes, 0).getDate()
export const QUINCENAS = Array.from({ length: N }, (_, q) => {
  const total = 2026 * 24 + 11 * 2 - (ACTUAL - q)
  const anio = Math.floor(total / 24)
  const resto = total % 24
  const mes = Math.floor(resto / 2) + 1
  const mitad = resto % 2
  const desde = mitad ? 16 : 1
  const hasta = mitad ? FIN_MES(anio, mes) : 15
  return { q, anio, mes, mitad, desde, hasta, clave: `${anio}-${String(mes).padStart(2, '0')}-${mitad + 1}`, corto: `${desde}–${hasta} ${MES[mes - 1].slice(0, 3)}`, largo: `${desde} al ${hasta} de ${MES[mes - 1]} de ${anio}` }
})
/** Meses calendario completos o en curso, en orden, con sus quincenas. */
export const MESES = []
for (const x of QUINCENAS) {
  const ult = MESES.at(-1)
  if (ult && ult.anio === x.anio && ult.mes === x.mes) ult.qs.push(x.q)
  else MESES.push({ anio: x.anio, mes: x.mes, qs: [x.q], corto: `${MES[x.mes - 1].slice(0, 3)} ${String(x.anio).slice(2)}`, largo: `${MES[x.mes - 1]} de ${x.anio}` })
}
MESES.forEach((m) => (m.parcial = m.qs.length < 2))

/** Periodos del selector de Gerencia, medidos en quincenas. */
export const PERIODOS = [
  { id: 'quincena', nombre: 'Quincena', titulo: 'de la quincena', n: 1, anterior: 'quincena anterior' },
  { id: 'mes', nombre: 'Mes', titulo: 'del mes', n: 2, anterior: 'mes anterior' },
  { id: 'trimestre', nombre: 'Trimestre', titulo: 'del trimestre', n: 6, anterior: 'trimestre anterior' },
  { id: 'anio', nombre: '12 meses', titulo: 'de los últimos 12 meses', n: 24, anterior: '12 meses anteriores' },
]
export const periodo = (id) => PERIODOS.find((p) => p.id === id) ?? PERIODOS[0]
/** Quincenas del periodo y del periodo anterior de igual duración. */
export function ventana(id) {
  const p = periodo(id)
  const actual = Array.from({ length: p.n }, (_, i) => ACTUAL - p.n + 1 + i)
  const previo = actual.map((q) => q - p.n)
  return { p, actual, previo, desde: QUINCENAS[actual[0]], hasta: QUINCENAS[ACTUAL], inicio: ACTUAL - p.n }
}
export const textoVentana = (id) => {
  const v = ventana(id)
  return `${v.desde.desde} de ${MES[v.desde.mes - 1]}${v.desde.anio !== v.hasta.anio ? ` de ${v.desde.anio}` : ''} al ${CORTE.texto}`
}

/* ───────── Productos de crédito (líneas del portafolio) ───────── */
export const PRODUCTOS = [
  { id: 'consumo', nombre: 'Consumo', del: 'del crédito de consumo', catalogo: 'cred-consumo', ticket: [1500, 12000], amort: 0.021, saldo0: 7600000, mora0: 5.4, mora1: 6.1, color: '#0c5795' },
  { id: 'vehicular', nombre: 'Vehicular', del: 'del crédito vehicular', catalogo: 'cred-vehicular', ticket: [9000, 26000], amort: 0.0135, saldo0: 2550000, mora0: 3.1, mora1: 3.6, color: '#3E83C2' },
  { id: 'inmobiliario', nombre: 'Inmobiliario', del: 'del crédito inmobiliario', catalogo: 'cred-inmobiliario', ticket: [24000, 60000], amort: 0.0055, saldo0: 4100000, mora0: 4.3, mora1: 4.0, color: '#7FA9D1' },
  { id: 'micro', nombre: 'Microcrédito', del: 'del microcrédito', catalogo: 'micro-minorista', ticket: [1000, 9000], amort: 0.023, saldo0: 2050000, mora0: 12.2, mora1: 13.4, color: '#B9CFE5' },
]
export const producto = (id) => PRODUCTOS.find((p) => p.id === id)
const CRECE = 0.0012 // crecimiento objetivo por quincena; con el sobrepaso del último desembolso, la cartera crece ≈8 % anual

/** Estacionalidad de la demanda de crédito por mes (diciembre alto, inicio de año bajo). */
const ESTACION = [0.88, 0.9, 1, 1.02, 1.03, 1, 1.02, 1.04, 1.01, 1.03, 1.06, 1.12]

/* ───────── Canales de origen ───────── */
export const CANALES = [
  { id: 'presencial', nombre: 'Atención presencial' },
  { id: 'whatsapp', nombre: 'WhatsApp' },
  { id: 'portal', nombre: 'Portal financiero' },
  { id: 'campana', nombre: 'Campañas comerciales' },
  { id: 'polimarket', nombre: 'PoliMarket' },
]
export const canal = (id) => CANALES.find((c) => c.id === id)
/** PoliMarket se lanza en piloto la primera quincena de julio de 2026. */
export const LANZAMIENTO_PM = QUINCENAS.find((x) => x.anio === 2026 && x.mes === 7 && x.mitad === 0).q
const CATEGORIA_PM = { vehicular: [['vehiculos', 1]], consumo: [['tecnologia', 3], ['hogar', 3], ['educacion', 2], ['viajes', 2], ['joyeria', 1]] }

/* ───────── Generación ───────── */
function generar() {
  const r = azar(20261215)
  const saldos = Object.fromEntries(PRODUCTOS.map((p) => [p.id, p.saldo0]))
  const serie = [] // por quincena
  const operaciones = [] // desembolsos
  let socios = 4452
  let nOp = 0

  for (const x of QUINCENAS) {
    const fila = { q: x.q, porProducto: {}, nuevos: 0, retirados: 0 }
    const acum = Object.fromEntries(OFICIALES.map((o) => [o.id, 0]))
    const estacion = ESTACION[x.mes - 1] * (x.mitad ? 1.04 : 0.96)
    for (const p of PRODUCTOS) {
      const objetivo = saldos[p.id] * (p.amort + CRECE) * estacion * (0.92 + r() * 0.16)
      let colocado = 0
      while (colocado < objetivo) {
        const [a, b] = p.ticket
        const monto = redondear(Math.exp(Math.log(a) + r() * (Math.log(b) - Math.log(a))))
        const pm = x.q >= LANZAMIENTO_PM && CATEGORIA_PM[p.id] ? Math.min(0.2, 0.06 + (x.q - LANZAMIENTO_PM) * 0.013) : 0
        const via = r() < pm ? 'polimarket' : elegir(r, [['presencial', 46], ['whatsapp', 19], ['portal', 15], ['campana', 12]])
        const categoria = via === 'polimarket' ? elegir(r, CATEGORIA_PM[p.id]) : null
        // Reparto: casi siempre recibe la operación el oficial más rezagado respecto de su peso y su ritmo.
        const of = r() < 0.65 ? OFICIALES.reduce((m, o) => (acum[o.id] / (o.peso * o.ritmo) < acum[m.id] / (m.peso * m.ritmo) ? o : m)).id : elegir(r, OFICIALES.map((o) => [o.id, o.peso]))
        acum[of] += monto
        const dia = x.desde + Math.floor(r() * (x.hasta - x.desde + 1))
        nOp++
        operaciones.push({
          id: `OP-${x.anio}-${String(nOp).padStart(5, '0')}`,
          q: x.q,
          fecha: `${x.anio}-${String(x.mes).padStart(2, '0')}-${String(dia).padStart(2, '0')}`,
          producto: p.id,
          monto,
          oficial: of,
          canal: via,
          categoria,
          aliado: categoria ? elegir(r, ALIADOS_DE(categoria)) : null,
          // Días desde la recepción hasta la decisión y desde la decisión hasta el desembolso.
          diasDecision: Math.round((1.5 + r() * 3.5 + (of === 'OF-05' ? 1.2 : 0)) * 10) / 10,
          diasDesembolso: Math.round((0.5 + r() * 1.8) * 10) / 10,
        })
        colocado += monto
      }
      saldos[p.id] = saldos[p.id] * (1 - p.amort) + colocado
      const avance = x.q / ACTUAL
      // Morosidad (cartera improductiva / cartera bruta) con tendencia suave y un repunte reciente del vehicular.
      const repunte = p.id === 'vehicular' && x.q >= ACTUAL - 2 ? (x.q - (ACTUAL - 3)) * 0.09 : 0
      const mora = p.mora0 + (p.mora1 - p.mora0) * avance + Math.sin(x.q * 0.9 + p.saldo0) * 0.12 + repunte
      fila.porProducto[p.id] = { saldo: Math.round(saldos[p.id]), mora, colocado }
    }
    // Socios: los nuevos y los retirados explican toda la variación del padrón.
    fila.nuevos = Math.round((10.5 + r() * 3) * (x.mes === 1 ? 0.8 : 1))
    fila.retirados = Math.round(3 + r() * 2.6)
    socios += fila.nuevos - fila.retirados
    fila.socios = socios
    serie.push(fila)
  }
  return { serie, operaciones }
}
const ALIADOS_DE = (cat) => {
  const ids = [...new Set(OFERTAS.filter((o) => o.categoria === cat).map((o) => o.aliado))]
  return ids.map((id) => [id, 1])
}

const BASE = generar()
export const OPERACIONES = BASE.operaciones

/* ───────── Cartera y riesgo (saldos al corte de cada quincena) ───────── */
export const TRAMOS = [
  { id: 'aldia', nombre: 'Al día', prov: 0.01 },
  { id: 't1', nombre: '1 a 30 días', prov: 0.05 },
  { id: 't2', nombre: '31 a 60 días', prov: 0.25, improductiva: true },
  { id: 't3', nombre: '61 a 90 días', prov: 0.5, improductiva: true },
  { id: 't4', nombre: 'Más de 90 días', prov: 1, improductiva: true },
]
/** Provisión genérica adicional sobre la cartera total (supuesto de la demostración). */
export const PROV_GENERICA = 0.015
const REPARTO_IMPRODUCTIVA = { t2: 0.33, t3: 0.2, t4: 0.47 }
const ATRASO_TEMPRANO = 0.045 // parte de la cartera productiva con 1 a 30 días de atraso

function carteraDe(fila, productos = PRODUCTOS.map((p) => p.id)) {
  let saldo = 0
  let improductiva = 0
  const tramos = Object.fromEntries(TRAMOS.map((t) => [t.id, 0]))
  for (const id of productos) {
    const x = fila.porProducto[id]
    const imp = Math.round(x.saldo * (x.mora / 100))
    const temprano = Math.round((x.saldo - imp) * ATRASO_TEMPRANO)
    saldo += x.saldo
    improductiva += imp
    tramos.t2 += Math.round(imp * REPARTO_IMPRODUCTIVA.t2)
    tramos.t3 += Math.round(imp * REPARTO_IMPRODUCTIVA.t3)
    tramos.t4 += imp - Math.round(imp * REPARTO_IMPRODUCTIVA.t2) - Math.round(imp * REPARTO_IMPRODUCTIVA.t3)
    tramos.t1 += temprano
    tramos.aldia += x.saldo - imp - temprano
  }
  const especificas = suma(TRAMOS, (t) => tramos[t.id] * t.prov)
  const provisiones = Math.round(especificas + saldo * PROV_GENERICA)
  return { saldo, improductiva, vigente: saldo - improductiva, tramos, provisiones, morosidad: improductiva / saldo, cobertura: provisiones / improductiva }
}
export const cartera = (q = ACTUAL, productos) => carteraDe(BASE.serie[q], productos)
export const socios = (q = ACTUAL) => BASE.serie[q].socios
export const SOCIOS_CORTE = socios(ACTUAL)

/* ───────── Captaciones (saldo) ───────── */
export const CAPTACIONES = [
  { id: 'vista', nombre: 'Ahorros a la vista', base: 7900000, crece: 0.0028 },
  { id: 'plazo', nombre: 'Depósitos a plazo fijo', base: 15600000, crece: 0.0042 },
  { id: 'programado', nombre: 'Ahorro programado', base: 690000, crece: 0.0085 },
]
export function captaciones(q = ACTUAL) {
  const filas = CAPTACIONES.map((c) => ({ ...c, saldo: Math.round(c.base * (1 + c.crece) ** q * (1 + Math.sin(q * 1.3 + c.base) * 0.006) * (q === ACTUAL && c.id === 'vista' ? 1.018 : 1)) }))
  return { filas, total: suma(filas, (f) => f.saldo) }
}

/* ───────── Flujos de colocación ───────── */
export const operacionesEn = (qs, filtro = {}) =>
  OPERACIONES.filter((o) => qs.includes(o.q) && (!filtro.producto || o.producto === filtro.producto) && (!filtro.oficial || o.oficial === filtro.oficial) && (!filtro.canal || o.canal === filtro.canal))
export const colocado = (qs, filtro) => suma(operacionesEn(qs, filtro), (o) => o.monto)

/** Meta interna de colocación por quincena: plan anual con la misma estacionalidad de la demanda. */
export const PLAN_ANUAL = { 2024: 7600000, 2025: 8100000, 2026: 8900000 }
const PESO_MES = ESTACION.map((e) => e / suma(ESTACION))
export function meta(q, oficialId) {
  const x = QUINCENAS[q]
  const m = PLAN_ANUAL[x.anio] * PESO_MES[x.mes - 1] * (x.mitad ? 0.52 : 0.48)
  return Math.round(oficialId ? m * OFICIALES.find((o) => o.id === oficialId).peso : m)
}
export const metaEn = (qs, oficialId) => suma(qs, (q) => meta(q, oficialId))

/* ───────── Referencias internas (simuladas) ───────── */
export const REFERENCIAS = {
  morosidad: 0.055, // tolerancia interna
  cobertura: 1.0,
  sociosMeta: 4850, // meta de socios al cierre de 2026
}

/* ───────── Solicitudes de crédito ───────── */
export const ESTADOS_ABIERTOS = ['Pendiente de revisión', 'En análisis', 'Documentos incompletos', 'En comité de crédito', 'Aprobada por desembolsar']
const NOMBRES = ['María José', 'Juan Pablo', 'Carlos', 'Daniela', 'Andrea', 'Luis', 'Gabriela', 'Diego', 'Verónica', 'Fernando', 'Paola', 'Santiago', 'Lorena', 'Marco', 'Patricia', 'Javier', 'Ximena', 'Ricardo', 'Mónica', 'Esteban', 'Cristina', 'Hugo', 'Silvia', 'Mauricio', 'Karina', 'Byron', 'Elena', 'Wilson', 'Tatiana', 'Óscar']
const APELLIDOS = ['Andrade', 'Benavides', 'Cárdenas', 'Chiriboga', 'Erazo', 'Flores', 'Guamán', 'Herrera', 'Jácome', 'Larrea', 'Mena', 'Narváez', 'Ortiz', 'Pazmiño', 'Quishpe', 'Recalde', 'Salazar', 'Toapanta', 'Ulloa', 'Villacrés', 'Yépez', 'Zambrano', 'Proaño', 'Cevallos', 'Morales', 'Rosero', 'Espinoza', 'Paredes', 'Tipantuña', 'Vásconez']
const nombre = (r) => `${NOMBRES[Math.floor(r() * NOMBRES.length)]} ${APELLIDOS[Math.floor(r() * APELLIDOS.length)]}`
const sociosIdDe = (r) => `S-${String(1 + Math.floor(r() * (SOCIOS_CORTE - 1))).padStart(5, '0')}`

function generarSolicitudes() {
  const r = azar(77120)
  const lista = []
  let n = 4100
  // Cada desembolso tuvo una solicitud aprobada; además hay negadas o desistidas (≈ 22 %).
  for (const o of OPERACIONES) {
    lista.push({ ref: `SC-${o.fecha.slice(0, 4)}-${n++}`, q: o.q, recibida: o.fecha, producto: o.producto, monto: o.monto, oficial: o.oficial, canal: o.canal, categoria: o.categoria, resultado: 'desembolsada', diasDecision: o.diasDecision })
    if (r() < 0.28) {
      const p = producto(o.producto)
      lista.push({ ref: `SC-${o.fecha.slice(0, 4)}-${n++}`, q: o.q, recibida: o.fecha, producto: p.id, monto: redondear(o.monto * (0.7 + r() * 0.6)), oficial: elegir(r, OFICIALES.map((x) => [x.id, x.peso])), canal: o.canal, categoria: o.categoria, resultado: r() < 0.6 ? 'negada' : 'desistida', diasDecision: Math.round((1.5 + r() * 4) * 10) / 10 })
    }
  }
  return lista
}
export const HISTORICO_SOLICITUDES = generarSolicitudes()

/** Solicitudes en trámite al corte, con horas desde la última atención. */
function generarAbiertas() {
  const r = azar(15122026)
  const filas = []
  const total = 46
  for (let i = 0; i < total; i++) {
    const estado = i < 4 ? 'Pendiente de revisión' : elegir(r, [['En análisis', 15], ['Documentos incompletos', 11], ['En comité de crédito', 6], ['Aprobada por desembolsar', 7]])
    const p = elegir(r, [['consumo', 52], ['vehicular', 16], ['inmobiliario', 8], ['micro', 24]])
    const [a, b] = producto(p).ticket
    const via = elegir(r, [['presencial', 40], ['whatsapp', 20], ['portal', 15], ['campana', 10], ['polimarket', p === 'consumo' || p === 'vehicular' ? 15 : 0]])
    const dias = estado === 'Pendiente de revisión' ? Math.floor(r() * 3) : estado === 'Documentos incompletos' ? 4 + Math.floor(r() * 18) : 1 + Math.floor(r() * 9)
    const horasSinAtencion = estado === 'Pendiente de revisión' ? 6 + Math.floor(r() * 70) : estado === 'Documentos incompletos' ? 20 + Math.floor(r() * 140) : Math.floor(r() * 60)
    filas.push({
      ref: `SC-2026-${5200 + i}`,
      socio: nombre(r),
      socioId: sociosIdDe(r),
      producto: p,
      monto: redondear(Math.exp(Math.log(a) + r() * (Math.log(b) - Math.log(a)))),
      estado,
      oficial: estado === 'Pendiente de revisión' ? null : elegir(r, OFICIALES.map((o) => [o.id, o.peso])),
      canal: via,
      categoria: via === 'polimarket' ? elegir(r, CATEGORIA_PM[p] ?? [['hogar', 1]]) : null,
      dias,
      horasSinAtencion,
    })
  }
  return filas
}
export const SOLICITUDES_ABIERTAS = generarAbiertas()

/**
 * Embudo por cohorte: de las solicitudes recibidas en el periodo, cuántas fueron evaluadas,
 * aprobadas y desembolsadas hasta el corte. Las etapas son acumuladas (cada una contiene a la siguiente).
 * Las solicitudes aún abiertas de la quincena actual figuran como recibidas.
 */
export function embudo(qs, filtro = {}) {
  const cerradas = HISTORICO_SOLICITUDES.filter((s) => qs.includes(s.q) && (!filtro.oficial || s.oficial === filtro.oficial) && (!filtro.canal || s.canal === filtro.canal))
  const abiertas = qs.includes(ACTUAL) ? SOLICITUDES_ABIERTAS.filter((s) => (!filtro.oficial || s.oficial === filtro.oficial) && (!filtro.canal || s.canal === filtro.canal)) : []
  const aprobadasAbiertas = abiertas.filter((s) => s.estado === 'Aprobada por desembolsar').length
  const recibidas = cerradas.length + abiertas.length
  const evaluadas = cerradas.length + aprobadasAbiertas // negadas, desistidas, aprobadas y desembolsadas
  const aprobadas = cerradas.filter((s) => s.resultado === 'desembolsada').length + aprobadasAbiertas
  const desembolsadas = cerradas.filter((s) => s.resultado === 'desembolsada').length
  const diasDecision = cerradas.length ? suma(cerradas, (s) => s.diasDecision) / cerradas.length : 0
  const ops = operacionesEn(qs, filtro)
  const diasDesembolso = ops.length ? suma(ops, (o) => o.diasDesembolso) / ops.length : 0
  return { recibidas, evaluadas, aprobadas, desembolsadas, diasDecision, diasDesembolso }
}

/* ───────── Oficiales ───────── */
/** Socios asignados: la base comercial reparte los socios entre los oficiales por número de socio. */
export const oficialDeSocioN = (n) => OFICIALES[((n % OFICIALES.length) + OFICIALES.length) % OFICIALES.length]
export function sociosAsignados(oficialId) {
  const i = OFICIALES.findIndex((o) => o.id === oficialId)
  return Math.floor((SOCIOS_CORTE - 1 - i) / OFICIALES.length) + 1
}
export function rendimientoOficiales(periodoId) {
  const v = ventana(periodoId)
  return OFICIALES.map((o) => {
    const ops = operacionesEn(v.actual, { oficial: o.id })
    const monto = suma(ops, (x) => x.monto)
    const m = metaEn(v.actual, o.id)
    const abiertas = SOLICITUDES_ABIERTAS.filter((s) => s.oficial === o.id)
    const recibidas = HISTORICO_SOLICITUDES.filter((s) => v.actual.includes(s.q) && s.oficial === o.id).length + (v.actual.includes(ACTUAL) ? abiertas.length : 0)
    const cerradas = HISTORICO_SOLICITUDES.filter((s) => v.actual.includes(s.q) && s.oficial === o.id)
    return {
      ...o,
      oficina: OFICINA.nombre,
      socios: sociosAsignados(o.id),
      recibidas,
      pendientes: abiertas.length,
      atrasadas: abiertas.filter((s) => s.horasSinAtencion > 48).length,
      creditos: ops.length,
      monto,
      meta: m,
      cumplimiento: m ? monto / m : 0,
      anterior: colocado(v.previo, { oficial: o.id }),
      diasAtencion: cerradas.length ? suma(cerradas, (s) => s.diasDecision) / cerradas.length : 0,
    }
  })
}

/* ───────── Operaciones con atraso al corte (detalle de la cartera improductiva y temprana) ───────── */
export const ESTADOS_SEGUIMIENTO = ['Sin gestión', 'Contactado', 'Compromiso de pago', 'Compromiso vencido']
function generarAtrasos() {
  const r = azar(9015)
  const fila = BASE.serie[ACTUAL]
  const lista = []
  let n = 1
  for (const p of PRODUCTOS) {
    const c = carteraDe(fila, [p.id])
    const [a, b] = p.ticket
    for (const t of TRAMOS.filter((x) => x.id !== 'aldia')) {
      let falta = c.tramos[t.id]
      const rango = { t1: [1, 30], t2: [31, 60], t3: [61, 90], t4: [91, 240] }[t.id]
      while (falta > 0) {
        let saldo = redondear(Math.exp(Math.log(a * 0.4) + r() * (Math.log(b * 0.8) - Math.log(a * 0.4))), 10)
        if (saldo > falta || falta - saldo < a * 0.3) saldo = falta // la última operación completa el tramo exacto
        falta -= saldo
        const dias = rango[0] + Math.floor(r() * (rango[1] - rango[0] + 1))
        lista.push({
          ref: `OP-${String(2021 + Math.floor(r() * 5))}-${String(n++).padStart(5, '0')}`,
          socio: nombre(r),
          socioId: sociosIdDe(r),
          producto: p.id,
          saldo,
          dias,
          tramo: t.id,
          oficial: elegir(r, OFICIALES.map((o) => [o.id, o.peso])),
          seguimiento: dias > 90 ? elegir(r, [['Compromiso vencido', 3], ['Sin gestión', 2], ['Contactado', 2]]) : elegir(r, [['Sin gestión', 3], ['Contactado', 4], ['Compromiso de pago', 3], ['Compromiso vencido', 1]]),
        })
      }
    }
  }
  return lista.sort((x, y) => y.dias * y.saldo - x.dias * x.saldo)
}
export const ATRASOS = generarAtrasos()

/* ───────── PoliMarket ───────── */
/** Uso del marketplace por quincena desde el lanzamiento. Convenios hipotéticos. */
function generarPoliMarket() {
  const r = azar(7777)
  const filas = []
  let usuarios = 0
  for (let q = LANZAMIENTO_PM; q <= ACTUAL; q++) {
    const k = q - LANZAMIENTO_PM
    const nuevos = Math.round(30 + k * 5 + r() * 10)
    usuarios += nuevos
    const consultas = Math.round(usuarios * (0.55 + r() * 0.15) + 120)
    const beneficios = Object.fromEntries(OFERTAS.filter((o) => o.categoria !== 'vehiculos').map((o) => [o.id, Math.round((o.mensual ? 7 : o.precio < 100 ? 6 : 2.2) * (1 + k * 0.18) * (0.8 + r() * 0.4))]))
    filas.push({ q, nuevos, usuarios, consultas, beneficios })
  }
  return filas
}
export const POLIMARKET = generarPoliMarket()

/** Ahorro de un beneficio: los planes mensuales se valoran por 12 meses (supuesto). */
export const ahorroBeneficio = (o) => ahorroOferta(o) * (o.mensual ? 12 : 1)

export function polimarket(periodoId) {
  const v = ventana(periodoId)
  const filas = POLIMARKET.filter((f) => v.actual.includes(f.q))
  const previas = POLIMARKET.filter((f) => v.previo.includes(f.q))
  const ops = operacionesEn(v.actual, { canal: 'polimarket' })
  const opsPrev = operacionesEn(v.previo, { canal: 'polimarket' })
  const solicitudes = HISTORICO_SOLICITUDES.filter((s) => v.actual.includes(s.q) && s.canal === 'polimarket').length + (v.actual.includes(ACTUAL) ? SOLICITUDES_ABIERTAS.filter((s) => s.canal === 'polimarket').length : 0)
  const usos = OFERTAS.map((o) => {
    const ben = suma(filas, (f) => f.beneficios[o.id] ?? 0)
    const fin = ops.filter((x) => x.categoria === o.categoria && x.aliado === o.aliado)
    return { oferta: o, beneficios: ben, financiamientos: fin.length, montoFinanciado: suma(fin, (x) => x.monto) }
  })
  // Ahorro: beneficios directos más el descuento de cada compra financiada.
  const porAliado = Object.values(
    usos.reduce((acc, u) => {
      const a = u.oferta.aliado
      acc[a] ??= { aliado: aliado(a), categoria: u.oferta.categoria, consultas: 0, beneficios: 0, financiamientos: 0, monto: 0, ahorro: 0 }
      acc[a].beneficios += u.beneficios
      acc[a].financiamientos += u.financiamientos
      acc[a].monto += u.montoFinanciado
      acc[a].ahorro += u.beneficios * ahorroBeneficio(u.oferta) + u.financiamientos * ahorroOferta(u.oferta)
      return acc
    }, {}),
  )
  const totalConsultas = suma(filas, (f) => f.consultas)
  const pesoAliado = porAliado.map((a) => a.beneficios * 3 + a.financiamientos * 25 + 10)
  const sumPeso = suma(pesoAliado)
  let resto = totalConsultas
  porAliado.forEach((a, i) => {
    a.consultas = i === porAliado.length - 1 ? resto : Math.round((totalConsultas * pesoAliado[i]) / sumPeso)
    resto -= a.consultas
  })
  const beneficios = suma(usos, (u) => u.beneficios)
  const ahorroTotal = Math.round(suma(porAliado, (a) => a.ahorro))
  return {
    activo: filas.length > 0,
    usuarios: filas.length ? filas.at(-1).usuarios : 0,
    usuariosPrevio: previas.length ? previas.at(-1).usuarios : 0,
    nuevos: suma(filas, (f) => f.nuevos),
    consultas: totalConsultas,
    beneficios,
    beneficiosPrevio: suma(previas, (f) => suma(Object.values(f.beneficios))),
    ahorro: ahorroTotal,
    solicitudes,
    creditos: ops.length,
    colocacion: suma(ops, (x) => x.monto),
    colocacionPrevio: suma(opsPrev, (x) => x.monto),
    conversion: solicitudes ? ops.length / solicitudes : 0,
    convenios: new Set(OFERTAS.map((o) => o.aliado)).size,
    porAliado: porAliado.sort((a, b) => b.consultas - a.consultas),
    ops,
  }
}

/* ───────── Formato (Ecuador: punto de miles, coma decimal) ───────── */
const num = (v, d = 0) => v.toLocaleString('es-EC', { minimumFractionDigits: d, maximumFractionDigits: d, useGrouping: 'always' })
export const fmt = {
  usd: (v) => `$${num(Math.round(v))}`,
  M: (v) => (Math.abs(v) >= 1e6 ? `$${num(v / 1e6, 2)} M` : Math.abs(v) >= 1e4 ? `$${num(v / 1e3, 0)} mil` : `$${num(Math.round(v))}`),
  n: (v) => num(Math.round(v)),
  pct: (v, d = 1) => `${num(v * 100, d)} %`,
  pp: (v, d = 2) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${num(Math.abs(v * 100), d)} p. p.`,
  var: (v, d = 1) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${num(Math.abs(v * 100), d)} %`,
  dias: (v) => `${num(v, 1)} días`,
}
