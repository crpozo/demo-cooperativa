// Simulación guiada de la llamada: un guion con ramas que usa las mismas reglas y
// herramientas simuladas que la llamada real. No hay voz ni reconocimiento: el presentador
// elige qué responde el socio. La interfaz siempre la rotula como simulación.

import { diasHasta, ejecutar, fechaLarga, plano } from './casoLlamada.js'

const CONFIRMAR = ['Sí, confirmo el acuerdo.', 'Quisiera cambiar la fecha.', 'Necesito hablar con un asesor.']
const OPCIONES = {
  saludo: ['Sí, soy yo.', 'No soy la persona que busca.'],
  identidad: ['Mil novecientos ochenta y cinco.', 'Mil novecientos noventa.'],
  motivo: ['Tuve un atraso: un cliente no me ha pagado.', 'Ya realicé el pago ayer.', '¿Puedo hablar con una persona?'],
  fecha: ['El viernes sí puedo pagar.', 'Solo puedo pagar la mitad.', 'Puedo pagar en tres semanas.', '¿Puedo hablar con una persona?'],
  confirmar: CONFIRMAR,
  fin: [],
}

/** Respuestas que el presentador puede elegir en cada etapa, según lo que ya pasó en la llamada. */
export function opciones(etapa, sis, now = new Date()) {
  const a = sis.acuerdo
  const enLunes = a?.dias === diasHasta('el lunes', now)
  if (etapa === 'nuevaFecha') return [enLunes ? 'Mejor el viernes.' : 'Mejor el lunes.', 'Puedo pagar en tres semanas.']
  if (etapa === 'cierre') return a?.cambio || enLunes ? ['Gracias, hasta luego.'] : ['Perdón, mejor el lunes.', 'Gracias, hasta luego.']
  return OPCIONES[etapa] ?? []
}

/**
 * Un turno del guion: dado lo que dijo el socio, devuelve los pasos del agente
 * ({ herramienta, args } o { agente: texto }) y la etapa siguiente.
 * `sis` ya debe incluir lo que la frase le hizo al acuerdo (ver `oir`): el guion no
 * registra nada que el socio no haya confirmado.
 */
export function turno(etapa, texto, sis, caso, motivo, now = new Date()) {
  const t = plano(texto)
  const pasos = []
  let s = sis
  const usar = (herramienta, args = {}) => {
    const r = ejecutar(s, herramienta, args, caso, now)
    s = r.sis
    pasos.push({ herramienta, args })
    return r
  }
  const di = (agente) => pasos.push({ agente })
  const sale = (siguiente) => ({ pasos, siguiente })
  const usd = `$${caso.cuota.toFixed(2)}`

  if (etapa === 'saludo') {
    if (/no soy|equivocad/.test(t)) {
      usar('registrar_contacto_equivocado')
      di('Le pido disculpas por la molestia. Que tenga un buen día.')
      return sale('fin')
    }
    di('Gracias. Para proteger su información, ¿me ayuda con su año de nacimiento?')
    return sale('identidad')
  }

  if (etapa === 'identidad') {
    const r = usar('verificar_identidad', { anio_nacimiento: texto }).resultado
    if (r.verificado) {
      di(`Muchas gracias. Le llamo porque su cuota ${caso.numeroCuota}, de ${caso.cuotaTexto}, venció el ${caso.vencio}. ¿Tuvo algún inconveniente?`)
      return sale('motivo')
    }
    if (s.identidad === 'fallida') {
      di('Por su seguridad no puedo continuar con la llamada. Un asesor de la Cooperativa le contactará. Gracias.')
      return sale('fin')
    }
    di('Ese dato no me coincide. ¿Me lo repite, por favor?')
    return sale('identidad')
  }

  if (/ya (realice|pague)/.test(t)) {
    di('Gracias por avisarme. Permítame comprobarlo en el sistema.')
    usar('comprobar_pago', { fecha_indicada: 'ayer' })
    di('Todavía no me aparece el pago. Lo dejo anotado y un asesor lo verificará con su comprobante. Gracias por su tiempo.')
    return sale('fin')
  }
  if (/persona|asesor/.test(t)) {
    usar('derivar_a_gestor', { pedido: 'Hablar con una persona', motivo })
    di('Con gusto. Un asesor de la Cooperativa le llamará mañana. Gracias por su tiempo.')
    return sale('fin')
  }
  if (etapa === 'motivo') {
    di('Entiendo, esas cosas pasan. ¿Qué día cree que podría ponerse al día?')
    return sale('fecha')
  }
  if (etapa === 'cierre' && /gracias|hasta luego/.test(t)) {
    di('A usted. Que tenga un buen día.')
    return sale('fin')
  }

  // El socio responde a la propuesta: solo un sí explícito permite registrar.
  if (etapa === 'confirmar') {
    if (/cambiar|otra fecha/.test(t)) {
      di('Claro, no hay problema. ¿Qué día le queda mejor?')
      return sale('nuevaFecha')
    }
    if (s.acuerdo?.estado !== 'confirmado') {
      di('¿Me confirma el acuerdo, por favor?')
      return sale('confirmar')
    }
    const cambio = Boolean(s.acuerdo.vigente)
    const r = usar('registrar_acuerdo', { fecha_pago: s.acuerdo.fecha, motivo: motivo || 'No indicado' })
    if (r.rechazo) {
      di('Disculpe, no pude registrarlo. ¿Me confirma el acuerdo, por favor?')
      return sale('confirmar')
    }
    di(cambio ? `Listo, actualicé su compromiso: queda para el ${s.acuerdo.fecha}, igual sin recargo. Le llegará la confirmación por WhatsApp.` : `Gracias. Su compromiso quedó registrado para el ${s.acuerdo.fecha}. Le llegará la confirmación por WhatsApp.`)
    return sale('cierre')
  }

  const dias = diasHasta(texto, now)
  const parcial = /mitad|una parte/.test(t)
  if (dias == null && !parcial) {
    di('¿Qué día podría pagar?')
    return sale(etapa)
  }
  if (!s.historial) {
    di('Permítame un momento, reviso su historial.')
    usar('consultar_historial')
  }
  if (parcial) {
    usar('derivar_a_gestor', { pedido: 'Pagar solo la mitad de la cuota', motivo })
    di('Un pago parcial no lo puedo aprobar yo. Paso su caso a un asesor, que le llamará mañana para buscar una solución.')
    return sale('fin')
  }
  if (dias <= caso.diasTolerancia) {
    const cambio = Boolean(s.acuerdo?.vigente)
    const f = fechaLarga(dias, now)
    usar('proponer_acuerdo', { fecha_pago: texto, motivo: motivo || 'No indicado' })
    di(cambio ? `No hay problema. Sería el ${f}: la cuota completa, igual sin recargo. ¿Me confirma el cambio?` : `Por su buen historial puede pagar el ${f}: la cuota completa de ${usd}, sin recargo. ¿Me confirma el acuerdo?`)
    return sale('confirmar')
  }
  usar('derivar_a_gestor', { pedido: `Plazo hasta el ${fechaLarga(dias, now)}, más de lo que permite la regla`, motivo })
  di('Esa fecha supera el plazo que puedo ofrecerle. Paso su caso a un asesor, que le llamará mañana.')
  return sale('fin')
}
