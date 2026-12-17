import { compararPlazos, cuotaFrancesa, montoParaCuota, plazoParaPresupuesto, simularCredito } from '../calc/finanzas.js'
import { producto } from '../datos/catalogo.js'
import { AUTORIZADOS } from '../datos/socios.js'
import { OFICIALES } from '../../ecosistema/datos/institucion.js'

/**
 * Escenario único de la demostración comercial: una campaña, un socio (Andrés Torres) y un producto.
 * Todas las pestañas (Campañas, Conversaciones, Oportunidades y Resultados) leen de aquí.
 * Socio, campaña y solicitud son ficticios.
 */
export const PRODUCTO_ID = 'cred-vehicular'
export const SOCIO = { n: 0, nombre: 'Andrés', apellido: 'Torres', codigo: 'S-00001', celular: '099 000 4821', ciudad: 'Quito' }
export const NOMBRE_SOCIO = `${SOCIO.nombre} ${SOCIO.apellido}`
export const CAMPANA = {
  id: 'CMP-2026-VEH-01',
  nombre: 'Tu próximo vehículo con Cooperativa Politécnica',
  titulo: 'Promocionar crédito vehicular',
  titular: 'Tu próximo vehículo, con cuotas fijas',
  // La campaña llega a todos los socios que autorizaron recibir promociones.
  audiencia: AUTORIZADOS,
  audienciaTexto: `${AUTORIZADOS.toLocaleString('es-EC', { useGrouping: 'always' })} socios autorizados`,
  resumen: '¿Estás pensando en comprar un vehículo? Calcula en segundos cuánto pagarías cada mes.',
}
export const REF_SOLICITUD = 'SOL-2026-004821'
export const ASESORES = OFICIALES.map((o) => o.nombre)

/** Valores de partida; el presentador puede cambiarlos y todo se recalcula. */
export const PARAMS_INICIALES = { precio: 20000, entrada: 5000, presupuesto: 350, plazo: 60 }

export const productoDemo = () => producto(PRODUCTO_ID)
/** Tasa nominal anual referencial: sale del tarifario a través del catálogo, nunca se escribe aquí. */
export const tasaDemo = () => productoDemo().tasa
export const plazosDemo = () => productoDemo().plazos

/** Mensaje promocional de la campaña (mensaje 1 del guion). */
export const mensajeCampana = (nombre = SOCIO.nombre) =>
  `Hola, ${nombre}.\n\n¿Estás pensando en comprar un vehículo?\n\nCon nuestro crédito vehicular puedes conocer cuánto pagarías cada mes.\n\n¿Te gustaría realizar una simulación?`

/** Todo lo que depende de los valores del socio: financiamiento, comparación de plazos y alternativa elegida. */
export function calcular(params = PARAMS_INICIALES) {
  const tasa = tasaDemo()
  const plazos = plazosDemo()
  const financiado = Math.max(0, (params.precio ?? 0) - (params.entrada ?? 0))
  const filas = compararPlazos({ monto: financiado, tasa, plazos }).map((s) => ({ meses: s.meses, cuota: s.cuota, interes: s.interesTotal, total: s.totalPagar }))
  const cabe = params.presupuesto != null ? plazoParaPresupuesto({ monto: financiado, tasa, plazos, presupuesto: params.presupuesto }) : null
  const plazo = params.plazoElegido ?? cabe ?? params.plazo ?? plazos[plazos.length - 1]
  const sim = simularCredito({ monto: financiado, tasa, meses: plazo })
  const largo = Math.max(...plazos)
  // Si ninguna cuota cabe en el presupuesto: financiamiento máximo y entrada necesaria para lograrlo.
  const maximo = params.presupuesto ? Math.floor(montoParaCuota(params.presupuesto, tasa, largo) / 100) * 100 : null
  return {
    tasa,
    plazos,
    financiado,
    filas,
    cabe,
    plazo,
    cuota: sim.cuota,
    interesTotal: sim.interesTotal,
    totalPagar: sim.totalPagar,
    cuotaMasBaja: cuotaFrancesa(financiado, tasa, largo),
    entradaNecesaria: maximo != null ? Math.max(0, (params.precio ?? 0) - maximo) : null,
  }
}

/** Simulación en el formato que usan el chat, el CRM y los PDF de la tienda. */
export function simDemo(params) {
  const c = calcular(params)
  return { tipo: 'credito', productoId: PRODUCTO_ID, precio: params.precio, entrada: params.entrada, financiado: c.financiado, meses: c.plazo, tasa: c.tasa, cuota: c.cuota, interesTotal: c.interesTotal, totalPagar: c.totalPagar }
}

/** Registro de la oportunidad comercial: uno solo, identificado siempre por la misma referencia. */
export function registroSolicitud(params, extra = {}) {
  const c = calcular(params)
  return {
    ref: REF_SOLICITUD,
    socio: NOMBRE_SOCIO,
    codigo: SOCIO.codigo,
    celular: SOCIO.celular,
    productoId: PRODUCTO_ID,
    producto: productoDemo().nombre,
    campana: CAMPANA.nombre,
    campanaId: CAMPANA.id,
    origen: 'Campaña de WhatsApp',
    precio: params.precio,
    entrada: params.entrada,
    monto: c.financiado,
    plazo: c.plazo,
    cuota: c.cuota,
    tasa: c.tasa,
    estado: 'Pendiente de revisión',
    asesor: null,
    hora: '10:23',
    ...extra,
  }
}
