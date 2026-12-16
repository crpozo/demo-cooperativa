import { CARLOS, INGRESOS_CARLOS } from './socios.js'

// Todo lo del socio sale de `socios.js`; aquí solo se arma lo que muestra el caso de crédito.
const usd = (v, c = 0) => `$${v.toLocaleString('en-US', { minimumFractionDigits: c, maximumFractionDigits: c })}`
const DOM = CARLOS.domicilioCedula
const DOMICILIO = `${DOM.calle} ${DOM.numero}, ${DOM.barrio}`
const DECLARADO = usd(INGRESOS_CARLOS.declarado.valor)
const OBSERVADO = usd(INGRESOS_CARLOS.observado.valor)
const CUOTA_ESTIMADA = INGRESOS_CARLOS.capacidad.cuota
const VEH = CARLOS.solicitud.vehiculo
const TRABAJO = CARLOS.trabajo

export const SOLICITUD = { ...CARLOS.solicitud, socio: CARLOS.nombreCorto, numeroSocio: CARLOS.numeroSocio }

/**
 * Requisitos para consultar la planilla de servicios básicos. Solo un socio con
 * código dactilar y autorización de tratamiento de datos suscrita los cumple.
 */
export const REQUISITOS = {
  codigoDactilar: CARLOS.codigoDactilar,
  autorizacionDatos: { vigente: true, fecha: CARLOS.socioDesde },
}
export const planillaDisponible = (r) => Boolean(r.codigoDactilar && r.autorizacionDatos?.vigente)

export const ETAPAS = ['La solicitud', 'Revisión documental', 'Inconsistencias', 'Análisis financiero', 'Expediente', 'Resultado']

export const DOCUMENTOS = [
  { id: 'cedula', nombre: 'Cédula', origen: 'la cédula', campos: ['nombre', 'cedula', 'nacimiento', 'dactilar', 'direccion'] },
  { id: 'planilla', nombre: 'Planilla', origen: 'la planilla de luz', campos: ['servicio'] }, // solo se consulta si `planillaDisponible(REQUISITOS)`
  { id: 'estado', nombre: 'Estado de cuenta', origen: 'el estado de cuenta', campos: ['ingresos'] },
  { id: 'ruc', nombre: 'RUC', origen: 'el RUC', campos: ['actividad', 'inicio'] },
  { id: 'contrato', nombre: 'Contrato', origen: 'el contrato de provisión', campos: ['contratante', 'mensual', 'vigencia'] },
  { id: 'proforma', nombre: 'Proforma', origen: 'la proforma del vehículo', campos: ['vehiculo', 'precio', 'entrada'] },
]

/** `n` es el número de la caja delimitadora que el OCR dibuja sobre el documento origen. */
export const CAMPOS = [
  { id: 'nombre', n: 1, doc: 'cedula', label: 'Nombres completos', valor: CARLOS.nombre, conf: 99.4, ancho: 2 },
  { id: 'cedula', fila3: true, n: 2, doc: 'cedula', label: 'Cédula', valor: CARLOS.cedula, conf: 99.8, mono: true },
  { id: 'nacimiento', fila3: true, n: 3, doc: 'cedula', label: 'Nacimiento', valor: CARLOS.nacimiento, conf: 99.6, mono: true },
  { id: 'dactilar', fila3: true, n: 4, doc: 'cedula', label: 'Código dactilar', valor: REQUISITOS.codigoDactilar, conf: 99.1, mono: true },
  { id: 'direccion', n: 5, doc: 'cedula', label: 'Domicilio en la cédula', valor: DOMICILIO, conf: 98.7, ancho: 2 },
  { id: 'servicio', n: 6, doc: 'planilla', label: 'Dirección en planilla', valor: CARLOS.domicilioPlanilla, conf: 97.2, ancho: 2, alerta: 'No coincide con el domicilio de la cédula.' },
  { id: 'ingresos', fila3: true, n: 7, doc: 'estado', label: 'Depósitos promedio', valor: usd(INGRESOS_CARLOS.observado.valor, 2), conf: 99.4, mono: true, alerta: `Declaró ${DECLARADO}; deposita ${OBSERVADO}.` },
  { id: 'actividad', n: 8, doc: 'ruc', label: 'Actividad económica', valor: TRABAJO.actividad, conf: 98.9, ancho: 2 },
  { id: 'inicio', fila3: true, n: 9, doc: 'ruc', label: 'Inicio de actividades', valor: TRABAJO.inicio, conf: 99.3, mono: true },
  { id: 'contratante', fila3: true, n: 10, doc: 'contrato', label: 'Contratante', valor: TRABAJO.contrato.contratante, conf: 98.4 },
  { id: 'mensual', fila3: true, n: 11, doc: 'contrato', label: 'Valor mensual del contrato', valor: usd(TRABAJO.contrato.mensual, 2), conf: 99.0, mono: true },
  { id: 'vigencia', fila3: true, n: 12, doc: 'contrato', label: 'Vigente hasta', valor: TRABAJO.contrato.vigencia, conf: 99.2, mono: true },
  { id: 'vehiculo', n: 13, doc: 'proforma', label: 'Vehículo', valor: VEH.descripcion, conf: 98.6, ancho: 2 },
  { id: 'precio', fila3: true, n: 14, doc: 'proforma', label: 'Precio del vehículo', valor: usd(VEH.precio, 2), conf: 99.5, mono: true },
  { id: 'entrada', fila3: true, n: 15, doc: 'proforma', label: 'Entrada', valor: usd(VEH.entrada, 2), conf: 99.5, mono: true },
  { id: 'cuota', fila3: true, label: 'Cuota estimada', valor: usd(CUOTA_ESTIMADA, 2), mono: true, nota: `${CARLOS.solicitud.plazo} meses` },
  { id: 'relacion', fila3: true, label: 'Cuota/depósitos', valor: `${INGRESOS_CARLOS.capacidad.relacion.toFixed(1)}%`, mono: true, nota: 'Ilustrativo · ≤ 40%' },
]

export const CALCULADOS = ['cuota', 'relacion']

/** Seis meses de movimientos de la cuenta (ficticios). Los depósitos son los del estado de cuenta. */
export const MOVIMIENTOS = CARLOS.movimientos
export const SALDO_INICIAL = CARLOS.saldoInicial
export const SALDO_FINAL = SALDO_INICIAL + MOVIMIENTOS.reduce((t, m) => t + m.depositos - m.retiros, 0)
export const INGRESO_DECLARADO = INGRESOS_CARLOS.declarado.valor // lo que dijo el socio: no está comprobado
export const INGRESO_OBSERVADO = INGRESOS_CARLOS.observado.valor // promedio de depósitos del estado de cuenta
export const INGRESOS = INGRESOS_CARLOS
export const TOPE_CUOTA = 40 // % de referencia usado solo en esta demostración

const DEPOSITOS = MOVIMIENTOS.map((m) => m.depositos)

/** Indicador ilustrativo: no es un modelo real ni una decisión. */
export const INDICADOR = {
  min: 300,
  max: 950,
  valor: 792,
  buro: 585,
  factores: [
    { signo: '+', texto: 'Depositó en la cuenta los seis meses revisados' },
    { signo: '+', texto: `Sus depósitos varían poco: entre ${usd(Math.min(...DEPOSITOS))} y ${usd(Math.max(...DEPOSITOS))}` },
    { signo: '+', texto: `El saldo de la cuenta creció de ${usd(SALDO_INICIAL)} a ${usd(SALDO_FINAL)}` },
    { signo: '+', texto: `Contrato de provisión vigente hasta el ${TRABAJO.contrato.vigencia}` },
    { signo: '−', texto: 'Historial de crédito corto en el buró (585, dato simulado)' },
    { signo: '−', texto: 'Domicilio e ingreso declarado aún sin verificar' },
  ],
}

/** Lo que el agente de atención anota al leer la conversación. */
export const DATOS_SOLICITUD = [
  { id: 'solicitante', label: 'Solicitante', valor: CARLOS.nombreCorto, nota: `Socio N.º ${CARLOS.numeroSocio} desde ${CARLOS.socioDesde.slice(-4)}` },
  { id: 'vehiculo', label: 'Vehículo', valor: VEH.descripcion, nota: `Para: ${VEH.uso.toLowerCase()}` },
  { id: 'precio', label: 'Precio y entrada', valor: `${usd(VEH.precio)} · entrada de ${usd(VEH.entrada)}`, nota: `Proforma ${VEH.proforma}` },
  { id: 'monto', label: 'Monto a financiar', valor: usd(CARLOS.solicitud.monto), nota: 'Precio del vehículo menos la entrada' },
  { id: 'plazo', label: 'Plazo', valor: `${CARLOS.solicitud.plazo} meses` },
  { id: 'trabajo', label: 'Trabajo e ingresos', valor: 'Negocio propio: papelería', nota: 'Con RUC y un contrato de provisión vigente' },
  { id: 'documentos', label: 'Documentos recibidos', valor: 'Cédula, estado de cuenta, RUC, contrato y proforma', nota: 'La planilla de luz se consulta con su autorización de datos' },
]

export const CHAT = {
  inicial: [{ id: 'c1', from: 'out', text: 'Buenos días. Tengo una papelería en La Floresta y quiero financiar una furgoneta usada para repartir los pedidos.', time: '09:38' }],
  dialogo: [
    { id: 'c2', from: 'in', text: '¡Hola, Carlos! Con gusto le ayudamos. ¿Cuánto cuesta el vehículo, cuánto daría de entrada y en qué plazo quisiera pagarlo?', time: '09:38' },
    { id: 'c3', from: 'out', text: `Cuesta ${usd(VEH.precio)} y tengo ${usd(VEH.entrada)} de entrada: necesito ${usd(CARLOS.solicitud.monto)} a ${CARLOS.solicitud.plazo} meses. La papelería me deja alrededor de ${DECLARADO} al mes.`, time: '09:39' },
    { id: 'c4', from: 'in', text: 'Perfecto. Para el crédito vehicular envíeme por favor: su cédula, el estado de cuenta de los últimos seis meses, su RUC, un contrato que respalde sus ingresos y la proforma del vehículo.', time: '09:40' },
    { id: 'c5', from: 'out', kind: 'image', label: 'Cédula', time: '09:41' },
    { id: 'c6', from: 'out', kind: 'file', label: 'Estado_Cuenta_6m.pdf', time: '09:42' },
    { id: 'c6b', from: 'out', kind: 'file', label: 'RUC_Mendoza.pdf', time: '09:42' },
    { id: 'c6c', from: 'out', kind: 'file', label: 'Contrato_provision.pdf', time: '09:43' },
    { id: 'c6d', from: 'out', kind: 'file', label: `Proforma_${VEH.proforma}.pdf`, time: '09:43' },
    { id: 'c7', from: 'in', text: `Recibidos, gracias. Como tiene vigente su autorización de datos, consultaremos también su planilla de luz. Su solicitud ${CARLOS.solicitud.id} ya está en preparación.`, time: '09:43' },
  ],
  aclaracion: [
    { id: 'a1', from: 'in', text: `Carlos, al revisar sus documentos vimos dos diferencias. Su cédula indica la calle ${DOM.calle}, en ${DOM.barrio}, y la planilla de luz está en la Av. 12 de Octubre. Además nos comentó ingresos de ${DECLARADO} y sus depósitos promedian ${OBSERVADO}. ¿Nos ayuda a aclararlo?`, time: '09:46' },
    { id: 'a2', from: 'out', text: 'Claro. Me cambié hace dos meses a un departamento en la 12 de Octubre y todavía no actualizo la cédula. Lo de los ingresos es porque parte de las ventas son en efectivo y no siempre las deposito.', time: '09:48' },
    { id: 'a3', from: 'in', text: 'Gracias, Carlos. Dejamos registrada su explicación. Para completar el expediente necesitaremos un respaldo del nuevo domicilio, como el contrato de arriendo. Un asesor se lo confirmará.', time: '09:48' },
  ],
  masInformacion: { id: 'o1', from: 'in', text: 'Carlos, le escribe la Cooperativa. Para continuar con su solicitud necesitamos los documentos pendientes. Un asesor le indicará cómo enviarlos.', time: '10:05' },
}

/**
 * Diferencias entre fuentes. La explicación del socio queda registrada, pero
 * el requisito documental sigue pendiente hasta que una persona lo verifique.
 */
export const HALLAZGOS = [
  {
    id: 'domicilio',
    titulo: 'El domicilio no coincide',
    buscando: 'Comparando la dirección de la cédula con la de la planilla de luz…',
    a: { fuente: 'Cédula', doc: 'cedula', campo: 'direccion', valor: DOMICILIO },
    b: { fuente: 'Planilla de luz', doc: 'planilla', campo: 'servicio', valor: CARLOS.domicilioPlanilla },
    explicacion: 'Carlos explica que se mudó hace dos meses y aún no actualiza la cédula.',
    pendiente: { whatsapp: 'Respaldo del nuevo domicilio: contrato de arriendo o planilla a su nombre', asesor: 'Verificar con el socio cuál es su domicilio actual' },
  },
  {
    id: 'ingresos',
    titulo: 'El ingreso declarado es mayor que los depósitos',
    buscando: 'Comparando el ingreso que declaró Carlos con los depósitos de su cuenta…',
    a: { fuente: 'Conversación de WhatsApp', cita: `La papelería me deja alrededor de ${DECLARADO} al mes.`, valor: `${DECLARADO} al mes (declarado)` },
    b: { fuente: 'Estado de cuenta', doc: 'estado', campo: 'ingresos', valor: `${OBSERVADO} al mes en promedio (depósitos)` },
    explicacion: 'Carlos explica que parte de sus ventas son en efectivo y no siempre las deposita.',
    pendiente: { whatsapp: 'Sustento de las ventas en efectivo que no pasan por la cuenta', asesor: `Verificar el ingreso declarado (${DECLARADO}) frente a los depósitos (${OBSERVADO})` },
  },
]

const OBS_DOMICILIO = `Domicilio de cédula (${DOM.calle}, ${DOM.barrio}) no coincide con planilla (Av. 12 de Octubre).`
const OBS_INGRESO = `Ingreso sin verificar: el cálculo ilustrativo usa los depósitos (${OBSERVADO}).`

/** Sistema de la Cooperativa (simulado): registros que ya existen del socio y campos de la solicitud. */
export const CORE = {
  registros: [
    { id: 'r1', tipo: `Cuenta de ahorros ${CARLOS.cuenta}`, detalle: `Activa desde ${CARLOS.socioDesde}`, estado: 'Vigente' },
    { id: 'r2', tipo: 'Certificados de aportación', detalle: '$240.00', estado: 'Al día' },
    { id: 'r3', tipo: 'Microcrédito de $1,500', detalle: 'Cancelado en agosto de 2024', estado: 'Sin atrasos' },
  ],
  campos: [
    { id: 'producto', label: 'Producto', valor: CARLOS.solicitud.producto, ancho: 2 },
    { id: 'vehiculo', label: 'Vehículo (garantía prendaria)', valor: VEH.descripcion, ancho: 2 },
    { id: 'precio', label: 'Precio del vehículo', valor: usd(VEH.precio, 2).slice(1) },
    { id: 'entrada', label: 'Entrada', valor: usd(VEH.entrada, 2).slice(1) },
    { id: 'monto', label: 'Monto a financiar', valor: usd(CARLOS.solicitud.monto, 2).slice(1) },
    { id: 'plazo', label: 'Plazo (meses)', valor: String(CARLOS.solicitud.plazo) },
    { id: 'destino', label: 'Destino del crédito', valor: 'Vehículo de trabajo: reparto de pedidos', ancho: 2 },
    { id: 'ingreso', label: 'Depósitos observados', valor: usd(INGRESOS_CARLOS.observado.valor, 2).slice(1) },
    { id: 'cuota', label: 'Cuota estimada', valor: CUOTA_ESTIMADA.toFixed(2) },
  ],
  adjuntos: ['Cedula_Mendoza.jpg', 'Planilla_luz_nov2026.pdf', 'Estado_Cuenta_6m.pdf', 'RUC_Mendoza.pdf', 'Contrato_provision.pdf', `Proforma_${VEH.proforma}.pdf`],
  observaciones: {
    whatsapp: `${OBS_DOMICILIO} Socio indica mudanza hace dos meses; PENDIENTE respaldo del nuevo domicilio. Declara ingresos de ${DECLARADO}; depósitos observados promedian ${OBSERVADO}. Indica ventas en efectivo; PENDIENTE sustento. ${OBS_INGRESO}`,
    asesor: `${OBS_DOMICILIO} Declara ingresos de ${DECLARADO}; depósitos observados promedian ${OBSERVADO}. Sin aclaración del socio: PENDIENTE verificación del asesor. ${OBS_INGRESO}`,
  },
}

/**
 * Detalle de la deuda: lo que Carlos pagaría si el crédito se aprueba con estas condiciones.
 * Sale de la misma fórmula de cuota fija; la última cuota absorbe el redondeo.
 */
function planDePagos({ monto, tasa, plazo }, cuota) {
  const r = tasa / 1200
  let saldo = monto
  return Array.from({ length: plazo }, (_, i) => {
    const interes = Math.round(saldo * r * 100) / 100
    const ultima = i === plazo - 1
    const capital = ultima ? saldo : Math.round((cuota - interes) * 100) / 100
    saldo = Math.round((saldo - capital) * 100) / 100
    return { n: i + 1, cuota: Math.round((capital + interes) * 100) / 100, interes, capital, saldo }
  })
}
const TABLA = planDePagos(CARLOS.solicitud, CUOTA_ESTIMADA)
const TOTAL = Math.round(TABLA.reduce((t, f) => t + f.cuota, 0) * 100) / 100
export const DEUDA = {
  vehiculo: VEH.descripcion,
  precio: VEH.precio,
  entrada: VEH.entrada,
  monto: CARLOS.solicitud.monto,
  tasa: CARLOS.solicitud.tasa,
  plazo: CARLOS.solicitud.plazo,
  cuota: CUOTA_ESTIMADA,
  intereses: Math.round((TOTAL - CARLOS.solicitud.monto) * 100) / 100,
  totalPagar: TOTAL,
  costoTotal: Math.round((TOTAL + VEH.entrada) * 100) / 100,
  tabla: TABLA,
}

/** Lo que el agente de atención le envía a Carlos: una simulación, no una aprobación. */
CHAT.detalle = {
  id: 'd1',
  from: 'in',
  text: `Carlos, le comparto la simulación referencial de su crédito vehicular. Vehículo: ${usd(DEUDA.precio)}, con ${usd(DEUDA.entrada)} de entrada. Monto a financiar: ${usd(DEUDA.monto)} a ${DEUDA.plazo} meses, con tasa de referencia del ${DEUDA.tasa}% anual. Cuota fija: ${usd(DEUDA.cuota, 2)} al mes. Intereses en todo el plazo: ${usd(DEUDA.intereses, 2)}. Total a pagar: ${usd(DEUDA.totalPagar, 2)}. No incluye seguros. Es una simulación: la aprobación la decide un asesor.`,
  time: '09:52',
}
