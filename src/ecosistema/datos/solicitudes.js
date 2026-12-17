import { CARLOS } from '../../data/socios.js'
import { registroSolicitud } from '../../tienda/demo/escenario.js'
import { SOCIO_DEMO } from '../rutas.js'
import { OFICINA, oficial, responsable } from './entidades.js'
import { ESTADOS_ABIERTOS, SOLICITUDES_ABIERTAS, canal, producto } from './modelo.js'

/**
 * Bandeja única de solicitudes de crédito en trámite. Reúne, sin duplicar datos:
 * - la solicitud de Andrés Torres, que nace en la conversación de WhatsApp (estado de la Tienda);
 * - la de Carlos Mendoza, que procesa el agente de análisis documental;
 * - las solicitudes abiertas del escenario financiero (`modelo.js`), las mismas que ve Gerencia.
 * Cada registro lleva su oficial de cuenta responsable o figura como «Sin asignar».
 */
export const ESTADOS = [ESTADOS_ABIERTOS[0], 'En análisis documental', ...ESTADOS_ABIERTOS.slice(1)]
export const SIN_ASIGNAR = 'Sin asignar'
export const nombreCredito = (id) => ({ micro: 'Microcrédito', consumo: 'Crédito de consumo' })[id] ?? `Crédito ${producto(id).nombre.toLowerCase()}`

export function solicitudAndres(s) {
  const r = s.demo.solicitud ?? registroSolicitud(s.demo.params)
  const resp = responsable({ asesor: r.asesor, n: 0 })
  return {
    ref: r.ref,
    socio: r.socio,
    socioId: SOCIO_DEMO,
    producto: r.producto,
    productoId: 'vehicular',
    monto: r.monto,
    plazo: r.plazo,
    estado: r.asesor ? 'En análisis' : 'Pendiente de revisión',
    dias: 0,
    horasSinAtencion: 0,
    oficial: resp.nombre,
    oficialId: resp.id,
    oficialAsignado: resp.asignado,
    oficina: OFICINA.nombre,
    origen: 'Campaña de WhatsApp',
    canal: 'campana',
    ruta: `/gestion/socios/${SOCIO_DEMO}`,
    enCurso: !!s.demo.solicitud,
  }
}

export function solicitudCarlos() {
  const of = oficial('Sofía Almeida')
  return {
    ref: CARLOS.solicitud.id,
    socio: CARLOS.nombreCorto,
    socioId: CARLOS.numeroSocio,
    producto: CARLOS.solicitud.producto,
    productoId: 'vehicular',
    monto: CARLOS.solicitud.monto,
    plazo: CARLOS.solicitud.plazo,
    estado: 'En análisis documental',
    dias: 1,
    horasSinAtencion: 4,
    oficial: of.nombre,
    oficialId: of.id,
    oficialAsignado: true,
    oficina: OFICINA.nombre,
    origen: 'Atención presencial',
    canal: 'presencial',
    ruta: '/gestion/solicitudes/analisis',
  }
}

let abiertas
/** Solicitudes abiertas del escenario financiero, con el formato de la bandeja. */
export function solicitudesEscenario() {
  abiertas ??= SOLICITUDES_ABIERTAS.map((x) => {
    const of = x.oficial ? oficial(x.oficial) : null
    return {
      ref: x.ref,
      socio: x.socio,
      socioId: x.socioId,
      producto: nombreCredito(x.producto),
      productoId: x.producto,
      monto: x.monto,
      plazo: null,
      estado: x.estado,
      dias: x.dias,
      horasSinAtencion: x.horasSinAtencion,
      oficial: of?.nombre ?? SIN_ASIGNAR,
      oficialId: of?.id ?? null,
      oficialAsignado: !!of,
      oficina: OFICINA.nombre,
      origen: canal(x.canal).nombre,
      canal: x.canal,
      ruta: null,
    }
  })
  return abiertas
}

export const bandeja = (s) => [solicitudAndres(s), solicitudCarlos(), ...solicitudesEscenario()]

export function resumenBandeja(s) {
  const xs = bandeja(s)
  const por = (e) => xs.filter((x) => x.estado === e).length
  return {
    total: xs.length,
    pendientes: por('Pendiente de revisión'),
    incompletas: por('Documentos incompletos'),
    comite: por('En comité de crédito'),
    porDesembolsar: por('Aprobada por desembolsar'),
    analisis: por('En análisis') + por('En análisis documental'),
    sinAsignar: xs.filter((x) => !x.oficialAsignado && x.oficial === SIN_ASIGNAR).length,
    monto: xs.reduce((t, x) => t + (x.monto ?? 0), 0),
    atrasadas: xs.filter((x) => x.horasSinAtencion > 48).length,
  }
}
