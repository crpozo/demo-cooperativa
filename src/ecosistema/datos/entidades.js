import { OFICINA, OFICINAS, OFICIALES, oficial, oficinaDe } from './institucion.js'
import { oficialDeSocioN } from './modelo.js'
import { semilla } from '../../tienda/datos/socios.js'

/**
 * Entidades comunes del ecosistema. Las oficinas y los oficiales de cuenta viven en
 * `institucion.js` (fuente única); aquí se exponen las funciones que usan las pantallas.
 */
export { OFICINA, OFICINAS, OFICIALES, oficial }
/** Compatibilidad con los módulos que hablan de «agencias»: hoy es la lista de oficinas. */
export const AGENCIAS = OFICINAS
export const agenciaDe = oficinaDe

/** Todos los oficiales atienden la cartera comercial. */
export const OFICIALES_COMERCIALES = OFICIALES

export const agenciaDeOficial = (idONombre) => oficinaDe(oficial(idONombre)?.oficina).nombre

/**
 * Oficial responsable de un socio de la base comercial. La cartera se reparte por número de
 * socio de forma determinista: el mismo socio siempre tiene el mismo oficial.
 * Andrés Torres (n = 0) queda con Paola Guerrero.
 */
export const oficialDeSocio = (n) => (n == null || n < 0 ? OFICIALES[0] : oficialDeSocioN(n))

/** Responsable de un registro de crédito: el oficial que tomó el caso o, si no hay, el de la cartera del socio. */
export function responsable({ asesor, n } = {}) {
  const o = (asesor && oficial(asesor)) || oficialDeSocio(n)
  return { ...o, asignado: !!asesor, agenciaNombre: oficinaDe(o.oficina).nombre }
}

/** Cédula enmascarada y estable para la base comercial ficticia (nunca se muestra completa). */
export function cedulaSimulada(n) {
  const h = String(semilla('cedula', n)).padStart(10, '0')
  return `17${h.slice(0, 2)}••••${h.slice(-2)}`
}
