import { pct, usd } from '../calc/finanzas.js'
import { interpretar } from '../motor/conversacion.js'
import { CAMPANA, PARAMS_INICIALES, REF_SOLICITUD, SOCIO, calcular, mensajeCampana, productoDemo, registroSolicitud } from './escenario.js'

/**
 * Guion de la conversación de Andrés como máquina de estados pura.
 *
 * `responder(demo, entrada)` no cambia nada de inmediato: agrega a la cola los «tiempos» que el
 * reproductor anima uno a uno (lo que escribe el socio, lo que lee el agente, cada acción del agente
 * en la tienda en línea y cada mensaje de vuelta). `aplicar(demo, tiempo)` confirma un tiempo ya
 * animado. Así, pausar, cambiar de pestaña o repetir nunca deja el estado a medias: lo pendiente
 * sigue en la cola y se vuelve a animar desde su inicio.
 */

export const NAV_INICIAL = { pagina: 'vacia', q: '', sim: { precio: 0, entrada: 0, meses: 60 }, form: {}, esperando: false, comprobante: false }

const ESPERA = 'El agente espera la respuesta de Andrés.'
const BOTONES = {
  campana: [{ id: 'interes', texto: 'Calcular mi cuota' }, { id: 'otros', texto: 'Conocer otros productos' }, { id: 'baja', texto: 'No recibir promociones' }],
  comparar: [{ id: 'si', texto: 'Sí, por favor' }],
  decidir: [{ id: 'continuar', texto: 'Sí, continuar' }, { id: 'entrada', texto: 'Cambiar la entrada' }, { id: 'plazo', texto: 'Cambiar el plazo' }, { id: 'asesor', texto: 'Hablar con un asesor' }],
  confirmar: [{ id: 'confirmar', texto: 'Confirmar solicitud' }, { id: 'modificar', texto: 'Modificar datos' }, { id: 'cancelar', texto: 'Cancelar' }],
}

/** Primer estado de la conversación: Andrés ya recibió la campaña y aún no responde. */
export function convInicial(mensaje = mensajeCampana()) {
  return {
    punto: 'campana',
    estado: ESPERA,
    mensajes: [{ de: 'agente', tipo: 'campana', img: productoDemo().img, titular: CAMPANA.titular, texto: mensaje, botones: BOTONES.campana, hora: '10:14' }],
    cola: [],
  }
}

export function demoInicial(params = PARAMS_INICIALES) {
  return { params: { ...params }, campana: { enviada: false }, conv: convInicial(), nav: { ...NAV_INICIAL }, solicitud: null, ctrl: { modo: 'auto', vel: 'normal' } }
}

/** Reinicia solo la conversación y el navegador del agente. La solicitud ya registrada no se duplica ni se borra. */
export const reiniciarConversacion = (d, params = d.params) => ({ ...d, params: { ...params, plazoElegido: null }, campana: { ...d.campana, enviada: true }, conv: convInicial(d.campana.mensaje), nav: { ...NAV_INICIAL } })

/** Estado al terminar la animación de la campaña: Andrés ya respondió y el agente tiene su mensaje por leer. */
export function campanaRespondida(d) {
  const x = reiniciarConversacion(d)
  return responder(x, respuestaGuion(x))
}

const horaDe = (n) => {
  const min = 14 + Math.round(n * 0.6)
  return `10:${String(min).padStart(2, '0')}`
}

/* ───────── Interpretación de lo que escribe el socio ───────── */
function leer(entrada) {
  if (entrada.boton) {
    const [k, v] = entrada.boton.split(':')
    const datos = {}
    if (k === 'entrada' && v) datos.entrada = Number(v)
    if (k === 'plazo' && v) datos.plazo = Number(v)
    return { boton: v && (k === 'entrada' || k === 'plazo') ? `${k}-valor` : k, datos }
  }
  const t = entrada.texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
  const c = interpretar(entrada.texto)
  const datos = {}
  if (c.datos.monto != null) datos.precio = c.datos.monto
  if (c.datos.entrada != null) datos.entrada = c.datos.entrada
  if (c.datos.presupuesto != null) datos.presupuesto = c.datos.presupuesto
  if (c.datos.plazo != null) datos.plazo = c.datos.plazo
  let intento = c.intento
  if (/confirm/.test(t)) intento = 'confirmar'
  else if (/cancel/.test(t)) intento = 'cancelar'
  else if (/(cambiar|modificar|otra) (la )?entrada/.test(t)) intento = 'entrada'
  else if (/(cambiar|modificar|otro) (el )?plazo/.test(t)) intento = 'plazo'
  else if (/(modificar|cambiar) (los )?datos/.test(t)) intento = 'modificar'
  else if (/(continuar|seguir|iniciar|empezar)/.test(t) && !intento) intento = 'continuar'
  else if (/(me interesa|calcular|simul)/.test(t) && (!intento || intento === 'saludo')) intento = 'si'
  const otroProducto = c.producto && c.producto !== 'cred-vehicular' && c.producto !== 'cred-vehicular-productivo'
  return { intento, datos, otros: otroProducto || /otros productos/.test(t) }
}

/** Respuesta que da Andrés en la reproducción automática, según el punto de la conversación. */
export function respuestaGuion(d) {
  const p = d.params
  switch (d.conv.punto) {
    case 'campana':
      return { boton: 'interes', texto: 'Hola, me interesa. ¿Me pueden ayudar a calcular la cuota?' }
    case 'datos':
      return { texto: `Sí, estoy viendo un carro de ${usd(p.precio)} y tengo ${usd(p.entrada)} de entrada.` }
    case 'comparar':
      return { boton: 'si', texto: 'Sí, por favor.' }
    case 'presupuesto':
      return { texto: `Quisiera pagar máximo ${usd(p.presupuesto)} mensuales.` }
    case 'decidir':
      return { boton: 'continuar', texto: 'Sí, continuar.' }
    case 'confirmar':
      return { boton: 'confirmar', texto: 'Confirmar solicitud.' }
    default:
      return null
  }
}
export const esperaSocio = (d) => d.conv.cola.length === 0 && !['fin', 'baja'].includes(d.conv.punto)

/* ───────── Tiempos ───────── */
const di = (m) => ({ t: 'agente', m: { de: 'agente', tipo: 'texto', ...m } })
const nav = (paso, extra = {}) => ({ t: 'nav', paso, ...extra })
const estado = (texto) => ({ t: 'estado', texto })
const punto = (p) => ({ t: 'punto', punto: p })
const conDatos = (params) => ({ t: 'params', params })

function textoDecision(c) {
  return `La alternativa de ${c.plazo} meses tendría una cuota estimada de ${usd(c.cuota, 2)} antes de seguros y otros cargos.\n\n¿Quieres iniciar la solicitud?`
}
const resumen = (p, c) =>
  `Andrés, he preparado tu solicitud.\n\nValor del vehículo: ${usd(p.precio)}\nEntrada: ${usd(p.entrada)}\nFinanciamiento: ${usd(c.financiado)}\nPlazo: ${c.plazo} meses\nCuota estimada: ${usd(c.cuota, 2)}\n\n¿Confirmas que deseas enviar esta solicitud a un asesor de la Cooperativa?`

/** Calcula el financiamiento en la tienda: buscar, abrir el producto y usar el simulador. */
function calcularEnTienda(p, desdeCero) {
  const c = calcular(p)
  return [
    conDatos(p),
    ...(desdeCero
      ? [estado('El agente abre la tienda en línea de la Cooperativa.'), nav('abrir'), estado('El agente está buscando el crédito vehicular.'), nav('buscar'), nav('abrirProducto'), estado('El agente revisa las condiciones de referencia.'), nav('condiciones')]
      : [estado('El agente vuelve al simulador del crédito vehicular.'), nav('volverSimulador')]),
    estado('El agente ingresa los valores en el simulador.'),
    ...(desdeCero ? [nav('simulador'), nav('precio')] : []),
    nav('entrada'),
    estado('El agente está calculando el monto a financiar.'),
    nav('financiado'),
    ...(desdeCero
      ? [di({ texto: `Perfecto, Andrés. Necesitarías financiar ${usd(c.financiado)}.\n\n¿Quieres que comparemos diferentes plazos?`, botones: BOTONES.comparar }), punto('comparar')]
      : []),
  ]
}

function compararEnTienda(p) {
  const c = calcular(p)
  return [
    estado(`El agente compara los plazos de ${c.plazos.join(', ').replace(/, (\d+)$/, ' y $1')} meses.`),
    nav('plazos'),
    estado('El agente prepara la cotización ilustrativa.'),
    di({
      tipo: 'comparacion',
      texto: `Estas son las cuotas estimadas para financiar ${usd(c.financiado)}:`,
      filas: c.filas.map((f) => ({ etiqueta: `${f.meses} meses`, cuota: f.cuota, interes: f.interes })),
      soloCuota: true,
      nota: `Valores ilustrativos con la tasa nominal anual referencial del ${pct(c.tasa)}. No incluyen seguros, impuestos ni otros cargos.`,
    }),
    di({ texto: '¿Qué cuota mensual se ajusta mejor a tu presupuesto?', botones: c.plazos.map((m) => ({ id: `plazo:${m}`, texto: `${m} meses` })) }),
    punto('presupuesto'),
  ]
}

function elegir(p) {
  const c = calcular(p)
  if (c.cabe == null && p.plazoElegido == null && p.presupuesto != null) {
    return [
      conDatos(p),
      estado('El agente revisa las simulaciones frente al presupuesto de Andrés.'),
      nav('elegir', { meses: Math.max(...c.plazos) }),
      di({
        texto: `Con ${usd(p.presupuesto)} al mes ninguna alternativa alcanza: la cuota más baja es de ${usd(c.cuotaMasBaja, 2)} a ${Math.max(...c.plazos)} meses.${c.entradaNecesaria > p.entrada ? `\n\nPara llegar a esa cuota necesitarías una entrada de unos ${usd(c.entradaNecesaria)}.` : ''}`,
        botones: [{ id: 'entrada', texto: 'Cambiar la entrada' }, { id: 'plazo', texto: 'Cambiar el plazo' }, { id: 'asesor', texto: 'Hablar con un asesor' }],
      }),
      punto('decidir'),
    ]
  }
  return [
    conDatos(p),
    estado(`El agente revisa las simulaciones y elige la alternativa de ${c.plazo} meses.`),
    nav('elegir', { meses: c.plazo }),
    di({ texto: textoDecision(c), botones: BOTONES.decidir }),
    punto('decidir'),
  ]
}

function preparar(p, previo) {
  const c = calcular(p)
  return [
    ...(previo ? [di({ texto: previo })] : []),
    estado('El agente está preparando la solicitud.'),
    nav('solicitar'),
    nav('completar'),
    estado('La solicitud está lista. El agente espera la confirmación de Andrés.'),
    di({ texto: resumen(p, c), botones: BOTONES.confirmar }),
    punto('confirmar'),
  ]
}

function registrar() {
  return [
    estado('El agente envía la solicitud a la Cooperativa.'),
    nav('enviar'),
    { t: 'registro' },
    nav('comprobante'),
    estado('El agente envía el comprobante a Andrés.'),
    di({ texto: `Listo, Andrés. Tu solicitud quedó registrada con el número ${REF_SOLICITUD}.\n\nUn asesor podrá revisar la información y continuar contigo.` }),
    di({ tipo: 'doc', texto: 'Comprobante de tu solicitud', archivo: `Comprobante ${REF_SOLICITUD}.pdf` }),
    punto('fin'),
  ]
}

/** Decide qué hace el agente con el mensaje del socio. */
function rutas(d, e) {
  const p = { ...d.params }
  const x = leer(e)
  const b = x.boton
  const i = x.intento
  const pt = d.conv.punto
  const n = x.datos

  if (pt === 'fin') return [di({ texto: `Tu solicitud ${REF_SOLICITUD} ya está registrada, Andrés. Un asesor de la Cooperativa continuará contigo.` }), punto('fin')]
  if (pt === 'baja') return [di({ texto: 'Tu número ya no recibe promociones de la Cooperativa. Si necesitas ayuda, puedes escribir a nuestros canales de atención.' }), punto('baja')]
  if (b === 'baja' || i === 'baja') {
    return [estado('El agente registra que Andrés no desea recibir promociones.'), di({ texto: 'Entendido, Andrés. No volverás a recibir promociones de la Cooperativa por este medio. Gracias por avisarnos.' }), punto('baja')]
  }
  if (i === 'sensible') {
    return [di({ texto: 'Por tu seguridad, no compartas claves, códigos ni números de cuenta por este chat. La Cooperativa nunca te los pedirá por WhatsApp.' }), punto(pt)]
  }
  if (b === 'otros' || x.otros) {
    return [
      estado('El agente abre el catálogo de la tienda en línea.'),
      nav('abrir'),
      di({ texto: 'Claro, Andrés. En nuestra tienda en línea encuentras créditos, ahorros, inversiones, seguros y más.\n\n¿Seguimos con el crédito vehicular?', botones: [{ id: 'interes', texto: 'Sí, el crédito vehicular' }] }),
      punto('campana'),
    ]
  }
  const conSim = ['comparar', 'presupuesto', 'decidir', 'entrada', 'plazo'].includes(pt)

  // Datos nuevos del vehículo o de la entrada: se recalcula en el simulador.
  if (n.precio != null || n.entrada != null) {
    const nuevo = { ...p, precio: n.precio ?? p.precio, entrada: n.entrada ?? p.entrada, plazoElegido: null }
    const tieneAmbos = (n.precio != null || pt !== 'campana' && pt !== 'datos' || d.nav.sim.precio > 0) && (n.entrada != null || conSim)
    if (!tieneAmbos) {
      return [conDatos(nuevo), di({ texto: n.precio != null ? `Anotado: vehículo de ${usd(nuevo.precio)}. ¿Con cuánto cuentas de entrada? Si no tienes, escribe 0.` : '¿Cuál es el valor aproximado del vehículo?' }), punto('datos')]
    }
    if (!(nuevo.precio > nuevo.entrada)) {
      return [di({ texto: `La entrada debe ser menor que el valor del vehículo (${usd(nuevo.precio)}). ¿Me confirmas la entrada?` }), punto(pt === 'campana' ? 'datos' : pt)]
    }
    if (conSim && n.presupuesto == null) {
      const c = calcular(nuevo)
      return [...calcularEnTienda(nuevo, false), ...elegir(nuevo).slice(0, -2), di({ texto: `Con ${usd(nuevo.entrada)} de entrada necesitarías financiar ${usd(c.financiado)}.\n\n${c.cabe == null && nuevo.presupuesto != null ? `Ninguna alternativa queda bajo ${usd(nuevo.presupuesto)}: la cuota más baja es de ${usd(c.cuotaMasBaja, 2)} a ${Math.max(...c.plazos)} meses.\n\n¿Quieres iniciar la solicitud?` : textoDecision(c)}`, botones: BOTONES.decidir }), punto('decidir')]
    }
    const pasos = calcularEnTienda(nuevo, !conSim)
    if (n.presupuesto != null) return [...pasos.filter((t) => t.t !== 'agente' && t.t !== 'punto'), ...elegir({ ...nuevo, presupuesto: n.presupuesto })]
    return pasos
  }
  if (n.presupuesto != null && pt !== 'campana' && pt !== 'datos') {
    const nuevo = { ...p, presupuesto: n.presupuesto, plazoElegido: null }
    return pt === 'comparar' ? [...compararEnTienda(nuevo).slice(0, -2), ...elegir(nuevo)] : elegir(nuevo)
  }
  if ((b === 'plazo-valor' || (n.plazo != null && i !== 'plazo')) && conSim) return elegir({ ...p, plazoElegido: n.plazo })

  switch (pt) {
    case 'campana':
      // «Calcular mi cuota»: el agente muestra el cálculo con un ejemplo y sigue solo, sin pedir datos primero.
      if (b === 'interes') return [di({ texto: `¡Claro, Andrés! Te muestro un ejemplo con un vehículo de ${usd(p.precio)} y ${usd(p.entrada)} de entrada. Si tu caso es distinto, escríbeme los valores y lo recalculo.` }), ...calcularEnTienda(p, true)]
      if (['si', 'continuar', 'saludo'].includes(i)) return [di({ texto: '¡Claro, Andrés! Con gusto te ayudo.\n\nCuéntame cuánto cuesta el vehículo y con cuánto cuentas de entrada.', botones: [{ id: 'interes', texto: 'Calcular con un ejemplo' }] }), punto('datos')]
      if (b === 'asesor' || i === 'asesor') return [di({ texto: 'Con gusto. Para que el asesor te atienda mejor, cuéntame cuánto cuesta el vehículo y con cuánto cuentas de entrada.' }), punto('datos')]
      if (i === 'no' || i === 'desinteres') return [di({ texto: 'De acuerdo, Andrés. Gracias por tu tiempo. Si más adelante quieres simular tu cuota, aquí estaremos.', botones: [{ id: 'interes', texto: 'Retomar' }] }), punto('campana')]
      break
    case 'datos':
      if (b === 'interes') return [di({ texto: `Te muestro un ejemplo con un vehículo de ${usd(p.precio)} y ${usd(p.entrada)} de entrada.` }), ...calcularEnTienda(p, true)]
      return [di({ texto: 'Para calcular tu cuota necesito dos datos: el valor aproximado del vehículo y tu entrada. Por ejemplo: «un carro de $20.000 con $5.000 de entrada».' }), punto('datos')]
    case 'comparar':
      if (b === 'si' || ['si', 'continuar'].includes(i)) return compararEnTienda(p)
      if (i === 'no' || i === 'desinteres') return [di({ texto: 'De acuerdo. ¿Cuánto te gustaría pagar al mes, como máximo?' }), punto('presupuesto')]
      break
    case 'presupuesto':
      break
    case 'decidir':
    case 'entrada':
    case 'plazo':
      if (b === 'continuar' || ['si', 'continuar', 'confirmar'].includes(i)) return preparar(p)
      if (b === 'asesor' || i === 'asesor') return preparar(p, 'Con gusto, Andrés. Para que el asesor no tenga que pedirte todo de nuevo, preparo tu solicitud con los datos que ya me diste.')
      if (b === 'entrada' || i === 'entrada') {
        const pasos = [1000, 2000, 3000].map((k) => p.entrada + k).filter((v) => v < p.precio)
        return [di({ texto: 'Claro. ¿Con cuánto cuentas de entrada?', botones: pasos.map((v) => ({ id: `entrada:${v}`, texto: usd(v) })) }), punto('entrada')]
      }
      if (b === 'plazo' || i === 'plazo') return [di({ texto: '¿A qué plazo prefieres pagarlo?', botones: calcular(p).plazos.map((m) => ({ id: `plazo:${m}`, texto: `${m} meses` })) }), punto('plazo')]
      break
    case 'confirmar':
      if (b === 'confirmar' || i === 'confirmar' || i === 'si') return registrar()
      if (b === 'modificar' || i === 'modificar' || i === 'entrada' || i === 'plazo') return [conDatos(p), nav('volverSimulador'), di({ texto: '¿Qué dato deseas cambiar?', botones: [{ id: 'entrada', texto: 'Cambiar la entrada' }, { id: 'plazo', texto: 'Cambiar el plazo' }] }), punto('decidir')]
      if (b === 'cancelar' || i === 'cancelar' || i === 'no' || i === 'desinteres') return [estado('El agente detiene la solicitud: Andrés no la confirmó.'), { t: 'cancelar' }, di({ texto: 'Entendido, Andrés. No envié tu solicitud. Si cambias de opinión, solo escríbeme.', botones: [{ id: 'retomar', texto: 'Retomar solicitud' }] }), punto('cancelado')]
      break
    case 'cancelado':
      if (b === 'retomar' || ['si', 'continuar', 'confirmar'].includes(i)) return [nav('completar'), di({ texto: resumen(p, calcular(p)), botones: BOTONES.confirmar }), punto('confirmar')]
      break
    default:
  }
  const ultimos = [...d.conv.mensajes].reverse().find((m) => m.de === 'agente' && m.botones)?.botones
  return [di({ texto: 'No logré entender tu mensaje y prefiero no darte una respuesta equivocada. ¿Me lo puedes decir de otra forma?', botones: ultimos }), punto(pt)]
}

/**
 * Agrega a la cola la respuesta del socio y todo lo que hará el agente.
 * `auto`: el mensaje del socio se anima en el teléfono (reproducción automática);
 * si no, se publica al instante porque lo escribió el presentador.
 */
export function responder(d, entrada, { auto = false } = {}) {
  const tiempos = [{ t: 'socio', texto: entrada.texto }, { t: 'leer' }, ...rutas(d, entrada)]
  let x = { ...d, conv: { ...d.conv, cola: [...d.conv.cola, ...tiempos] } }
  if (!auto) x = aplicar(x, x.conv.cola[0])
  return x
}

/* ───────── Confirmación de cada tiempo ───────── */
export function navTras(navActual, paso, params, extra = {}) {
  const n = { ...navActual, sim: { ...navActual.sim }, form: { ...navActual.form } }
  const c = calcular(params)
  switch (paso) {
    case 'abrir':
      return { ...n, pagina: 'inicio', q: '', esperando: false }
    case 'buscar':
      return { ...n, pagina: 'inicio', q: 'Crédito vehicular' }
    case 'abrirProducto':
    case 'condiciones':
    case 'simulador':
    case 'volverSimulador':
      return { ...n, pagina: 'producto', esperando: false }
    case 'precio':
      return { ...n, sim: { ...n.sim, precio: params.precio } }
    case 'entrada':
      return { ...n, sim: { ...n.sim, precio: params.precio, entrada: params.entrada } }
    case 'financiado':
      return n
    case 'plazos':
      return { ...n, sim: { ...n.sim, meses: c.plazos[c.plazos.length - 1] } }
    case 'elegir':
      return { ...n, sim: { ...n.sim, meses: extra.meses ?? c.plazo } }
    case 'solicitar':
      return { ...n, pagina: 'solicitud', form: {}, esperando: false, comprobante: false }
    case 'completar':
      return { ...n, pagina: 'solicitud', form: formularioCompleto(params), esperando: true }
    case 'enviar':
      return { ...n, pagina: 'enviada', esperando: false }
    case 'comprobante':
      return { ...n, comprobante: true }
    default:
      return n
  }
}

export const formularioCompleto = (params) => {
  const c = calcular(params)
  return { nombre: `${SOCIO.nombre} ${SOCIO.apellido}`, codigo: SOCIO.codigo, celular: SOCIO.celular, ciudad: SOCIO.ciudad, precio: params.precio, entrada: params.entrada, plazo: c.plazo, origen: 'Campaña de WhatsApp' }
}

export function aplicar(d, tiempo) {
  if (!tiempo) return d
  const cola = d.conv.cola[0] === tiempo ? d.conv.cola.slice(1) : d.conv.cola
  const conv = { ...d.conv, cola, mensajes: d.conv.mensajes }
  const x = { ...d, conv }
  switch (tiempo.t) {
    case 'socio':
      conv.mensajes = [...conv.mensajes, { de: 'socio', tipo: 'texto', texto: tiempo.texto, hora: horaDe(conv.mensajes.length), leido: false }]
      break
    case 'leer':
      conv.mensajes = conv.mensajes.map((m) => (m.de === 'socio' && !m.leido ? { ...m, leido: true } : m))
      conv.estado = 'El agente lee el mensaje de Andrés.'
      break
    case 'estado':
      conv.estado = tiempo.texto
      break
    case 'params':
      x.params = { ...tiempo.params }
      break
    case 'nav':
      x.nav = navTras(d.nav, tiempo.paso, x.params, tiempo)
      break
    case 'agente':
      conv.mensajes = [...conv.mensajes, { ...tiempo.m, hora: horaDe(conv.mensajes.length) }]
      break
    case 'punto':
      conv.punto = tiempo.punto
      conv.estado = tiempo.punto === 'fin' ? 'Solicitud registrada. Un asesor la revisará.' : tiempo.punto === 'baja' ? 'Andrés no recibirá más promociones.' : tiempo.punto === 'confirmar' ? 'Solicitud lista. El agente espera la confirmación de Andrés.' : ESPERA
      break
    case 'registro': {
      // Una sola oportunidad por socio y campaña: repetir la confirmación actualiza el mismo registro.
      const previo = d.solicitud
      x.solicitud = registroSolicitud(x.params, { hora: horaDe(conv.mensajes.length), asesor: previo?.asesor ?? null, estado: previo?.asesor ? `Asignada a ${previo.asesor}` : 'Pendiente de revisión' })
      break
    }
    case 'cancelar':
      x.nav = { ...d.nav, esperando: false }
      break
    default:
  }
  return x
}

/** Aplica de golpe todo lo pendiente (para pruebas y para «Ver resultado final»). */
export function completar(d) {
  let x = d
  while (x.conv.cola.length) x = aplicar(x, x.conv.cola[0])
  return x
}

/** Recorre el guion completo sin animaciones: útil en pruebas y para abrir pestañas posteriores. */
export function guionCompleto(params = PARAMS_INICIALES) {
  let d = { ...demoInicial(params), campana: { enviada: true } }
  for (let i = 0; i < 12 && esperaSocio(d); i++) {
    const r = respuestaGuion(d)
    if (!r) break
    d = completar(responder(d, r))
  }
  return d
}
