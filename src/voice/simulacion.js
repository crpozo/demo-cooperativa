// Simulación guiada de la llamada: un guion con ramas que usa las mismas reglas y
// herramientas simuladas que la llamada real. No hay voz ni reconocimiento: el presentador
// elige qué responde el socio. La interfaz siempre la rotula como simulación.

import { diasHasta, ejecutar, fechaLarga, plano } from './casoLlamada.js'

const OPCIONES = {
  saludo: ['Sí, soy yo.', 'No soy la persona que busca.'],
  identidad: ['Mil novecientos ochenta y cinco.', 'Mil novecientos noventa.'],
  motivo: ['Tuve un atraso: un cliente no me ha pagado.', 'Ya realicé el pago ayer.', '¿Puedo hablar con una persona?'],
  fecha: ['El viernes sí puedo pagar.', 'Solo puedo pagar la mitad.', 'Puedo pagar en tres semanas.', '¿Puedo hablar con una persona?'],
  cierre: ['Perdón, mejor el lunes.', 'Gracias, hasta luego.'],
  fin: [],
}

export const opciones = (etapa, sis) => (etapa === 'cierre' && sis.acuerdo?.cambio ? ['Gracias, hasta luego.'] : OPCIONES[etapa] ?? [])

/**
 * Un turno del guion: dado lo que dijo el socio, devuelve los pasos del agente
 * ({ herramienta, args } o { agente: texto }) y la etapa siguiente.
 */
export function turno(etapa, texto, sis, caso, motivo, now = new Date()) {
  const t = plano(texto)
  const pasos = []
  let s = sis
  const usar = (herramienta, args = {}) => {
    const r = ejecutar(s, herramienta, args, caso, now)
    s = r.sis
    pasos.push({ herramienta, args })
    return r.resultado
  }
  const di = (agente) => pasos.push({ agente })
  const sale = (siguiente) => ({ pasos, siguiente })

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
    const r = usar('verificar_identidad', { anio_nacimiento: texto })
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
    const cambio = Boolean(s.acuerdo)
    if (!cambio) di(`Por su buen historial puede pagar el ${fechaLarga(dias, now)}, la cuota completa y sin recargo. Con su confirmación, lo registro.`)
    usar('registrar_acuerdo', { fecha_pago: texto, motivo: motivo || 'No indicado' })
    di(cambio ? `No hay problema. Queda para el ${fechaLarga(dias, now)}, igual sin recargo.` : `Listo, quedó registrado para el ${fechaLarga(dias, now)}. Le llegará la confirmación por WhatsApp.`)
    return sale('cierre')
  }
  usar('derivar_a_gestor', { pedido: `Plazo hasta el ${fechaLarga(dias, now)}, más de lo que permite la regla`, motivo })
  di('Esa fecha supera el plazo que puedo ofrecerle. Paso su caso a un asesor, que le llamará mañana.')
  return sale('fin')
}
