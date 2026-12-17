import { AGENCIAS, agenciaDe } from '../../data/agencias.js'
import { semilla } from '../../tienda/datos/socios.js'

/**
 * Entidades comunes del ecosistema. Un solo registro de agencias y oficiales de cuenta para el
 * portal, el marketplace, la gestión interna y la gerencia. Todos son ficticios.
 */
export { AGENCIAS, agenciaDe }

/**
 * Oficiales de cuenta. Incluye a quienes ya aparecían en la demostración: los asesores de la
 * Tienda (Paola Guerrero, Diego Almeida, Verónica Jácome, Luis Tipán) y los oficiales del módulo
 * de agencias. Cada uno pertenece a una agencia.
 */
export const OFICIALES = [
  { id: 'OF-01', nombre: 'Paola Guerrero', agencia: 'matriz' },
  { id: 'OF-02', nombre: 'Diego Almeida', agencia: 'sur' },
  { id: 'OF-03', nombre: 'Verónica Jácome', agencia: 'valle' },
  { id: 'OF-04', nombre: 'Luis Tipán', agencia: 'matriz' },
  { id: 'OF-05', nombre: 'Sofía Almeida', agencia: 'matriz' },
  { id: 'OF-06', nombre: 'Jorge Benítez', agencia: 'matriz' },
  { id: 'OF-07', nombre: 'Paúl Simbaña', agencia: 'sur' },
  { id: 'OF-08', nombre: 'Lorena Caiza', agencia: 'valle' },
  { id: 'OF-09', nombre: 'Milton Pupiales', agencia: 'ibarra' },
  { id: 'OF-10', nombre: 'Gladys Masaquiza', agencia: 'ambato' },
  { id: 'OF-11', nombre: 'Elsa Morocho', agencia: 'riobamba' },
  { id: 'OF-12', nombre: 'Mateo Vintimilla', agencia: 'cuenca' },
  { id: 'OF-13', nombre: 'Andrea Quimí', agencia: 'guayaquil' },
]

/** Oficiales que atienden las campañas comerciales (los asesores de la Tienda). */
export const OFICIALES_COMERCIALES = OFICIALES.slice(0, 4)

export const oficial = (nombreOId) => OFICIALES.find((o) => o.id === nombreOId || o.nombre === nombreOId) ?? null
export const agenciaDeOficial = (nombreOId) => agenciaDe(oficial(nombreOId)?.agencia)?.nombre ?? '—'

/**
 * Oficial responsable de un socio de la base comercial. Mientras un asesor no tome el caso, la
 * cartera se reparte por agencia de forma determinista: el mismo socio siempre tiene el mismo oficial.
 * Andrés Torres (n = 0) queda con Paola Guerrero, Matriz Quito.
 */
export function oficialDeSocio(n) {
  if (n == null || n < 0) return OFICIALES[0]
  return OFICIALES_COMERCIALES[n % OFICIALES_COMERCIALES.length]
}

/** Oficial de una agencia para registros que solo traen la agencia (cartera de gerencia). */
export function oficialDeAgencia(agenciaId, clave = '') {
  const xs = OFICIALES.filter((o) => o.agencia === agenciaId)
  return xs.length ? xs[semilla(agenciaId, clave) % xs.length] : OFICIALES[0]
}

/** Responsable de un registro de crédito: el asesor asignado o, si no hay, el oficial del socio. */
export function responsable({ asesor, n } = {}) {
  const o = (asesor && oficial(asesor)) || oficialDeSocio(n)
  return { ...o, asignado: !!asesor, agenciaNombre: agenciaDe(o.agencia)?.nombre ?? '—' }
}

/** Cédula enmascarada y estable para la base comercial ficticia (nunca se muestra completa). */
export function cedulaSimulada(n) {
  const h = String(semilla('cedula', n)).padStart(10, '0')
  const prov = ['17', '17', '17', '10', '18', '06', '01', '09'][n % 8]
  return `${prov}${h.slice(0, 2)}••••${h.slice(-2)}`
}
