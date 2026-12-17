import { CARLOS } from '../../data/socios.js'
import { CREDITOS, DATOS } from '../../gerencia/datos.js'
import { registroSolicitud } from '../../tienda/demo/escenario.js'
import { nombreCompleto, socio } from '../../tienda/datos/socios.js'
import { SOCIO_DEMO } from '../rutas.js'
import { agenciaDe, oficial, oficialDeAgencia, responsable } from './entidades.js'

/**
 * Bandeja única de solicitudes de crédito de la gestión interna. Reúne, sin duplicar datos:
 * - la solicitud de Andrés Torres, que nace en la conversación de WhatsApp (estado de la Tienda);
 * - la de Carlos Mendoza, que procesa el agente de análisis documental;
 * - las solicitudes en trámite de la cartera ficticia que usa la gerencia (`gerencia/datos.js`).
 * Cada registro lleva siempre su oficial de cuenta responsable y su agencia.
 */
export const ESTADOS = ['Pendiente de revisión', 'En análisis documental', 'En análisis', 'Documentos incompletos', 'En comité de crédito']

const producto = (id) => CREDITOS.find((c) => c.id === id)?.label ?? id

export function solicitudAndres(s) {
  const r = s.demo.solicitud ?? registroSolicitud(s.demo.params)
  const resp = responsable({ asesor: r.asesor, n: 0 })
  return {
    ref: r.ref,
    socio: r.socio,
    socioId: SOCIO_DEMO,
    producto: r.producto,
    monto: r.monto,
    plazo: r.plazo,
    estado: r.asesor ? 'En análisis' : r.estado,
    dias: 0,
    oficial: resp.nombre,
    oficialAsignado: resp.asignado,
    agencia: resp.agenciaNombre,
    origen: 'Campaña de WhatsApp',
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
    monto: CARLOS.solicitud.monto,
    plazo: CARLOS.solicitud.plazo,
    estado: 'En análisis documental',
    dias: 1,
    oficial: of.nombre,
    oficialAsignado: true,
    agencia: agenciaDe(of.agencia).nombre,
    origen: 'Agencia',
    ruta: '/gestion/solicitudes/analisis',
  }
}

let cartera
/** Solicitudes en trámite de la cartera ficticia: los mismos 164 registros que consulta la gerencia. */
export function solicitudesCartera() {
  if (cartera) return cartera
  cartera = DATOS.solicitudes.map((x, i) => {
    const so = socio(40 + i * 37)
    const of = oficialDeAgencia(x.agencia, x.id)
    return {
      ref: x.id,
      socio: nombreCompleto(so),
      socioId: so.id,
      producto: producto(x.producto),
      monto: x.monto,
      plazo: null,
      estado: x.estado,
      dias: x.dias,
      oficial: of.nombre,
      oficialAsignado: true,
      agencia: agenciaDe(x.agencia).nombre,
      origen: 'Agencia',
      ruta: null,
    }
  })
  return cartera
}

export const bandeja = (s) => [solicitudAndres(s), solicitudCarlos(), ...solicitudesCartera()]

export function resumenBandeja(s) {
  const xs = bandeja(s)
  const por = (e) => xs.filter((x) => x.estado === e).length
  return {
    total: xs.length,
    pendientes: por('Pendiente de revisión'),
    incompletas: por('Documentos incompletos'),
    comite: por('En comité de crédito'),
    analisis: por('En análisis') + por('En análisis documental'),
    monto: xs.reduce((t, x) => t + (x.monto ?? 0), 0),
    atrasadas: xs.filter((x) => x.estado === 'Documentos incompletos' && x.dias > 15).length,
  }
}
