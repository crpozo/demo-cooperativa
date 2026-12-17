import { SOCIOS_CORTE } from '../../ecosistema/datos/modelo.js'

/**
 * Base ficticia de socios (tantos como el escenario financiero al corte), generada de forma
 * determinista: la demostración se repite igual en cada reunión. No contiene datos reales ni atributos sensibles; solo el interés que el socio
 * declaró y si autorizó recibir promociones.
 */
export function mulberry32(a) {
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
export function semilla(...partes) {
  let h = 2166136261
  for (const c of partes.join('|')) h = Math.imul(h ^ c.charCodeAt(0), 16777619)
  return h >>> 0
}

export const TOTAL_SOCIOS = SOCIOS_CORTE
export const AUTORIZADOS = Math.round(TOTAL_SOCIOS * 0.82) // autorizaron recibir promociones
const BAJAS = Math.round(TOTAL_SOCIOS * 0.05) // pidieron no recibir promociones

export const INTERESES = [
  { id: 'vehiculo', nombre: 'Vehículos', p: 0.18 },
  { id: 'vivienda', nombre: 'Vivienda', p: 0.15 },
  { id: 'invertir', nombre: 'Inversiones', p: 0.12 },
  { id: 'ahorrar', nombre: 'Productos de ahorro', p: 0.26 },
  { id: 'proteger', nombre: 'Seguros', p: 0.14 },
  { id: 'negocio', nombre: 'Negocios', p: 0.13 },
]

const NOMBRES = ['Andrés', 'María Fernanda', 'Daniel', 'Carolina', 'Jorge', 'Lucía', 'Esteban', 'Gabriela', 'Rosa', 'Santiago', 'Valeria', 'Diego', 'Paola', 'Fernando', 'Camila', 'Luis', 'Daniela', 'Juan Carlos', 'Verónica', 'Cristian', 'Andrea', 'Pablo', 'Mónica', 'Ricardo', 'Karina', 'Sebastián', 'Patricia', 'Byron', 'Silvia', 'Marco', 'Estefanía', 'Wilson', 'Tatiana', 'Édgar', 'Lorena', 'Javier', 'Ximena', 'Mauricio', 'Nathaly', 'Rodrigo', 'Jéssica', 'Fabián', 'Alexandra', 'Gonzalo', 'Mayra', 'Iván', 'Elizabeth', 'Henry', 'Sofía', 'Óscar', 'Belén', 'Raúl', 'Doménica', 'Freddy', 'Nicole', 'Hugo', 'Marcela', 'Vinicio', 'Pamela', 'Álex']
const APELLIDOS = ['Torres', 'Salazar', 'Cevallos', 'Vega', 'Andrade', 'Morales', 'Ruiz', 'Chávez', 'Quishpe', 'Guamán', 'Zambrano', 'Paredes', 'Almeida', 'Jácome', 'Tipán', 'Benítez', 'Caiza', 'Espinoza', 'Villacís', 'Proaño', 'Narváez', 'Simbaña', 'Carrera', 'Herrera', 'Lema', 'Molina', 'Ortiz', 'Pazmiño', 'Rosero', 'Suárez', 'Toapanta', 'Ulloa', 'Yánez', 'Albán', 'Bravo', 'Calderón', 'Dávila', 'Erazo', 'Flores', 'Garzón', 'Hidalgo', 'Jaramillo', 'Larrea', 'Mena', 'Naranjo', 'Oña', 'Pillajo', 'Quiroga', 'Recalde', 'Sandoval']

/** Protagonistas de la demostración: siempre los mismos, autorizados y con un interés declarado. */
export const PROTAGONISTAS = [
  { nombre: 'Andrés', apellido: 'Torres', intereses: ['vehiculo'] },
  { nombre: 'María Fernanda', apellido: 'Salazar', intereses: ['vehiculo', 'ahorrar'] },
  { nombre: 'Daniel', apellido: 'Cevallos', intereses: ['vehiculo'] },
  { nombre: 'Carolina', apellido: 'Vega', intereses: ['vehiculo', 'proteger'] },
  { nombre: 'Lucía', apellido: 'Morales', intereses: ['vivienda'] },
  { nombre: 'Esteban', apellido: 'Ruiz', intereses: ['invertir'] },
  { nombre: 'Gabriela', apellido: 'Chávez', intereses: ['ahorrar'] },
  { nombre: 'Rosa', apellido: 'Quishpe', intereses: ['negocio'] },
]

let cache
/** Todos los socios: { n, id, nombre, apellido, intereses, consentimiento: 'autorizado' | 'sin-autorizacion' | 'baja' }. */
export function socios() {
  if (cache) return cache
  const r = mulberry32(20261116)
  const lista = []
  let faltanAut = AUTORIZADOS - PROTAGONISTAS.length
  let faltanBajas = BAJAS
  for (let n = 0; n < TOTAL_SOCIOS; n++) {
    const fijo = PROTAGONISTAS[n]
    const restantes = TOTAL_SOCIOS - n
    let consentimiento = 'autorizado'
    if (!fijo) {
      const noAut = restantes - faltanAut
      if (r() < faltanAut / restantes) faltanAut--
      else if (r() < faltanBajas / noAut) {
        consentimiento = 'baja'
        faltanBajas--
      } else consentimiento = 'sin-autorizacion'
    }
    const nombre = fijo?.nombre ?? NOMBRES[Math.floor(r() * NOMBRES.length)]
    const apellido = fijo?.apellido ?? APELLIDOS[Math.floor(r() * APELLIDOS.length)]
    const azar = INTERESES.map((i) => r() < i.p)
    const intereses = fijo?.intereses ?? INTERESES.filter((_, i) => azar[i]).map((i) => i.id)
    lista.push({ n, id: `S-${String(n + 1).padStart(5, '0')}`, nombre, apellido, intereses, consentimiento })
  }
  cache = lista
  return lista
}

export const socio = (n) => socios()[n]
export const nombreCompleto = (s) => `${s.nombre} ${s.apellido}`
export const primerNombre = (s) => s.nombre.split(' ')[0]

/** Resumen de la base para el selector de audiencia. Todo se cuenta sobre los registros. */
export function resumenBase() {
  const todos = socios()
  const aut = todos.filter((s) => s.consentimiento === 'autorizado')
  return {
    total: todos.length,
    autorizados: aut.length,
    bajas: todos.filter((s) => s.consentimiento === 'baja').length,
    sinAutorizacion: todos.filter((s) => s.consentimiento === 'sin-autorizacion').length,
    porInteres: INTERESES.map((i) => ({ ...i, n: aut.filter((s) => s.intereses.includes(i.id)).length })),
  }
}

export const LISTA_SIMULADA = 200
/**
 * Audiencia de una campaña. Solo incluye socios que autorizaron promociones:
 * quien pidió la baja o nunca autorizó queda siempre fuera.
 */
export function audiencia({ tipo = 'todos', interes } = {}) {
  const aut = socios().filter((s) => s.consentimiento === 'autorizado')
  if (tipo === 'interes') return aut.filter((s) => s.intereses.includes(interes))
  if (tipo === 'lista') return aut.filter((s) => s.n < PROTAGONISTAS.length || s.n % 20 === 7).slice(0, LISTA_SIMULADA)
  return aut
}
export function nombreAudiencia({ tipo = 'todos', interes } = {}) {
  if (tipo === 'interes') return `Interesados en ${INTERESES.find((i) => i.id === interes)?.nombre.toLowerCase() ?? '—'}`
  if (tipo === 'lista') return 'Lista personalizada (simulada)'
  return 'Todos los socios autorizados'
}
