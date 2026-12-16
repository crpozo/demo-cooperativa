import { GUION_ANDRES } from '../motor/conversacion.js'
import * as E from './estado.js'

/**
 * Recorrido comercial «De una campaña a una oportunidad».
 * Cada escena es una transición pura del estado (`entrar`) más pasos con su segundo de inicio.
 * Así se puede avanzar, retroceder o reiniciar y siempre se llega al mismo punto.
 */
export const ID_CAMPANA = 'cmp-recorrido'
const CONV = E.idConvCampana(ID_CAMPANA, 0)
const ui = (s, cambios) => ({ ...s, ui: { ...s.ui, ...cambios } })
const di = (i) => (s) => E.enviar(s, CONV, GUION_ANDRES[i])

export const ESCENAS = [
  {
    titulo: 'El catálogo completo de la Cooperativa',
    texto: 'Así ve el socio la oferta: créditos, ahorros, inversiones, seguros, beneficios y servicios digitales.',
    dur: 13,
    entrar: () => E.inicial(),
    pasos: [{ t: 7, hacer: (s) => ui(s, { productoId: 'cred-vehicular' }) }],
  },
  {
    titulo: 'Una campaña para el crédito vehicular',
    texto: 'El equipo comercial elige el producto que quiere promocionar. No necesita conocimientos técnicos.',
    dur: 8,
    entrar: (s) => E.asistente(E.abrirAsistente(s), { paso: 1, productoId: 'cred-vehicular' }),
    pasos: [],
  },
  {
    titulo: 'Solo socios que autorizaron promociones',
    texto: 'La audiencia sale de la base de socios. Quien pidió no recibir promociones queda siempre fuera.',
    dur: 12,
    entrar: (s) => E.asistente(s, { paso: 2, audiencia: { tipo: 'todos' } }),
    pasos: [
      { t: 4, hacer: (s) => E.asistente(s, { audiencia: { tipo: 'interes', interes: 'vehiculo' } }) },
      { t: 8, hacer: (s) => E.asistente(s, { audiencia: { tipo: 'todos' } }) },
    ],
  },
  {
    titulo: 'Un mensaje personal para cada socio',
    texto: 'A partir de una instrucción en lenguaje natural se prepara el mensaje, con el nombre de cada socio.',
    dur: 15,
    entrar: (s) => E.generarBorrador(E.asistente(s, { paso: 3, instruccion: E.INSTRUCCION_EJEMPLO })),
    pasos: [
      { t: 5, hacer: (s) => E.asistente(s, { paso: 4 }) },
      { t: 10, hacer: (s) => E.asistente(s, { vistaPrevia: 1 }) },
    ],
  },
  {
    titulo: 'Miles de conversaciones al mismo tiempo',
    texto: 'Cada socio recibe su mensaje y responde a su ritmo. Los agentes atienden todas las conversaciones.',
    dur: 30,
    envio: true,
    entrar: (s) => E.guardarCampana(ui(s, { seccion: 'campanas', vista: 'coop' }), 'enviando', { id: ID_CAMPANA }),
    pasos: [{ t: 30, hacer: (s) => E.relojCampana(s, ID_CAMPANA, 100) }],
  },
  {
    titulo: 'La conversación de Andrés Torres',
    texto: 'Andrés abrió el mensaje. Entramos a su conversación de WhatsApp.',
    dur: 7,
    entrar: (s) => ui(E.abrirConvCampana(E.relojCampana(s, ID_CAMPANA, 100), ID_CAMPANA, 0), { perspectiva: 'agente' }),
    pasos: [],
  },
  {
    titulo: 'Una simulación a su medida',
    texto: 'El agente entiende el mensaje, extrae los datos y calcula las opciones de pago en segundos.',
    dur: 19,
    entrar: (s) => s,
    pasos: [
      { t: 1.5, hacer: di(0) },
      { t: 10, hacer: di(1) },
    ],
  },
  {
    titulo: 'El socio ajusta su presupuesto',
    texto: 'Pruebe a cambiar la entrada, el plazo o la cuota: todo se recalcula al instante.',
    dur: 12,
    espera: true,
    entrar: (s) => s,
    pasos: [{ t: 1.5, hacer: di(2) }],
  },
  {
    titulo: 'Autorización antes de compartir sus datos',
    texto: 'Nada llega a un asesor sin el permiso explícito del socio.',
    dur: 15,
    entrar: (s) => s,
    pasos: [
      { t: 1.5, hacer: di(3) },
      { t: 8, hacer: di(4) },
    ],
  },
  {
    titulo: 'La oportunidad queda registrada',
    texto: 'La conversación y la simulación llegan completas al equipo comercial.',
    dur: 11,
    entrar: (s) => E.ir(ui(s, { vista: 'coop' }), 'oportunidades', { oppId: null, crmVista: 'embudo' }),
    pasos: [{ t: 3.5, hacer: (s) => ui(s, { oppId: `vivo:${CONV}` }) }],
  },
  {
    titulo: 'Un asesor toma el caso',
    texto: 'El asesor recibe el caso con todo el contexto. La decisión de crédito sigue siendo de la Cooperativa.',
    dur: 8,
    entrar: (s) => ui(s, { oppId: `vivo:${CONV}`, oppFoco: 'asesor' }),
    pasos: [],
  },
  {
    titulo: 'El resultado de la campaña',
    texto: 'Cada cifra proviene de lo que hicieron los socios durante la campaña simulada.',
    dur: 12,
    entrar: (s) => E.ir(ui(s, { oppFoco: null, oppId: null }), 'resultados'),
    pasos: [],
  },
]

/** Estado al comenzar la escena `i`, reproduciendo todas las anteriores. */
export function estadoEscena(i) {
  let s = E.inicial()
  for (let k = 0; k <= i; k++) {
    s = ESCENAS[k].entrar(s)
    if (k < i) for (const p of ESCENAS[k].pasos) s = p.hacer(s)
  }
  return s
}
