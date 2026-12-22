import { ASEGURADORAS_VEHICULO, cotizarSeguroVehicular, oferta } from '../../ecosistema/datos/marketplace.js'
import { usd } from '../calc/finanzas.js'
import { producto } from '../datos/catalogo.js'

/**
 * Cotizaciones de seguros de la demostración. Todos los valores son ficticios: el seguro vehicular
 * usa el mismo cotizador de PoliMarket y los demás, planes de ejemplo.
 */

/** Vehículo de ejemplo cuando la cotización se pide desde el chat, sin pasar por el cotizador. */
const VEHICULO_EJEMPLO = { marca: 'Kia', anio: 2026, valor: 25000, uso: 'particular' }

const plan = (nombre, detalle, mensual) => ({ nombre, detalle, mensual, anual: mensual * 12 })
const PLANES = {
  'seg-hogar': {
    datos: [['Vivienda', 'Departamento en Quito'], ['Valor asegurado', '$80.000']],
    opciones: [plan('Plan Esencial', 'Incendio y terremoto', 14), plan('Plan Completo', 'Suma robo y daños por agua', 21)],
    incluye: ['Incendio y terremoto', 'Robo de contenidos en el Plan Completo', 'Plomería y cerrajería de emergencia'],
  },
  'seg-vida': {
    datos: [['Edad del asegurado', '35 años'], ['Suma asegurada', '$20.000']],
    opciones: [plan('Plan Esencial', 'Muerte por cualquier causa', 9), plan('Plan Completo', 'Suma invalidez y accidentes', 14)],
    incluye: ['Muerte por cualquier causa', 'Invalidez total y permanente en el Plan Completo', 'Gastos médicos por accidente en el Plan Completo'],
  },
  'seg-salud': {
    datos: [['Asegurados', 'Titular, cónyuge y un hijo'], ['Monto máximo', '$30.000 por persona y año']],
    opciones: [plan('Plan Esencial', 'Hospitalización y cirugía', 58), plan('Plan Completo', 'Suma consultas y maternidad', 79)],
    incluye: ['Hospitalización y cirugía', 'Red de clínicas en Quito y Guayaquil', 'Consultas y maternidad en el Plan Completo'],
  },
  'seg-incendios': {
    datos: [['Vivienda', 'Casa en Quito'], ['Valor asegurado', '$80.000']],
    opciones: [plan('Plan Esencial', 'Incendio y rayo', 8), plan('Plan Completo', 'Suma explosión y terremoto', 12)],
    incluye: ['Incendio y rayo', 'Remoción de escombros', 'Explosión y terremoto en el Plan Completo'],
  },
}

export const tieneCotizacion = (productoId) => productoId === 'seg-vehicular' || productoId in PLANES
export const nombreVehiculo = (v) => `${v.marca ?? 'vehículo'} ${v.anio}`
export const archivoCotizacion = (c) => `Cotización ${c.ref}.pdf`

/** Contenido de una cotización registrada; lo comparten el chat, la vista previa y el PDF. */
export function detalleCotizacion({ ref, productoId, vehiculo, cliente }) {
  const p = producto(productoId)
  const base = { ref, titulo: p.nombre, proveedor: p.proveedor, cliente: cliente ?? 'Socio de la Cooperativa' }
  if (productoId !== 'seg-vehicular') return { ...base, ...PLANES[productoId] }
  const v = vehiculo ?? VEHICULO_EJEMPLO
  return {
    ...base,
    datos: [['Vehículo', v.marca ? nombreVehiculo(v) : `Otra marca, ${v.anio}`], ['Valor del vehículo', usd(v.valor)], ['Uso', v.uso === 'trabajo' ? 'Trabajo' : 'Particular']],
    opciones: cotizarSeguroVehicular(v).map((o) => ({ nombre: o.nombre, detalle: `Deducible: ${o.deducible.replace('del siniestro, mínimo', 'o mín.')}`, mensual: o.mensual, anual: o.anual })),
    incluye: [...oferta('MK-SEG-001').incluye.slice(0, 3), ...ASEGURADORAS_VEHICULO.map((a) => `${a.extra} (${a.nombre})`)],
  }
}
