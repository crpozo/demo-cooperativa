import { CARLOS, INGRESOS_CARLOS } from './socios.js'

// Todo lo del socio sale de `socios.js`; aquí solo se arma lo que muestra el caso de crédito.
const usd = (v, c = 0) => `$${v.toLocaleString('en-US', { minimumFractionDigits: c, maximumFractionDigits: c })}`
const DOM = CARLOS.domicilioCedula
const DOMICILIO = `${DOM.calle} ${DOM.numero}, ${DOM.barrio}`
const DECLARADO = usd(INGRESOS_CARLOS.declarado.valor)
const OBSERVADO = usd(INGRESOS_CARLOS.observado.valor)
const CUOTA_ESTIMADA = INGRESOS_CARLOS.capacidad.cuota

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
    { signo: '−', texto: 'Historial de crédito corto en el buró (585, dato simulado)' },
    { signo: '−', texto: 'Domicilio e ingreso declarado aún sin verificar' },
  ],
}

/** Lo que el agente de atención anota al leer la conversación. */
export const DATOS_SOLICITUD = [
  { id: 'solicitante', label: 'Solicitante', valor: CARLOS.nombreCorto, nota: `Socio N.º ${CARLOS.numeroSocio} desde ${CARLOS.socioDesde.slice(-4)}` },
  { id: 'monto', label: 'Monto solicitado', valor: usd(CARLOS.solicitud.monto) },
  { id: 'plazo', label: 'Plazo', valor: `${CARLOS.solicitud.plazo} meses` },
  { id: 'destino', label: 'Destino', valor: 'Mercadería para su papelería', nota: 'Negocio propio en La Floresta' },
  { id: 'documentos', label: 'Documentos recibidos', valor: 'Cédula y estado de cuenta', nota: 'La planilla de luz se consulta con su autorización de datos' },
]

export const CHAT = {
  inicial: [{ id: 'c1', from: 'out', text: 'Buenos días. Tengo una papelería en La Floresta y necesito financiamiento para surtirla de mercadería.', time: '09:38' }],
  dialogo: [
    { id: 'c2', from: 'in', text: '¡Hola, Carlos! Con gusto le ayudamos. ¿Qué monto necesita y en cuánto tiempo quisiera pagarlo?', time: '09:38' },
    { id: 'c3', from: 'out', text: `Unos ${usd(CARLOS.solicitud.monto)} a ${CARLOS.solicitud.plazo} meses. La papelería me deja alrededor de ${DECLARADO} al mes.`, time: '09:39' },
    { id: 'c4', from: 'in', text: 'Perfecto. Envíeme por favor una foto de su cédula y su estado de cuenta de los últimos seis meses.', time: '09:40' },
    { id: 'c5', from: 'out', kind: 'image', label: 'Cédula', time: '09:41' },
    { id: 'c6', from: 'out', kind: 'file', label: 'Estado_Cuenta_6m.pdf', time: '09:42' },
    { id: 'c7', from: 'in', text: `Recibidos, gracias. Como tiene vigente su autorización de datos, consultaremos también su planilla de luz. Su solicitud ${CARLOS.solicitud.id} ya está en preparación.`, time: '09:42' },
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
    { id: 'monto', label: 'Monto solicitado', valor: usd(CARLOS.solicitud.monto, 2).slice(1) },
    { id: 'plazo', label: 'Plazo (meses)', valor: String(CARLOS.solicitud.plazo) },
    { id: 'destino', label: 'Destino del crédito', valor: 'Capital de trabajo: mercadería', ancho: 2 },
    { id: 'ingreso', label: 'Depósitos observados', valor: usd(INGRESOS_CARLOS.observado.valor, 2).slice(1) },
    { id: 'cuota', label: 'Cuota estimada', valor: CUOTA_ESTIMADA.toFixed(2) },
  ],
  adjuntos: ['Cedula_Mendoza.jpg', 'Planilla_luz_nov2026.pdf', 'Estado_Cuenta_6m.pdf'],
  observaciones: {
    whatsapp: `${OBS_DOMICILIO} Socio indica mudanza hace dos meses; PENDIENTE respaldo del nuevo domicilio. Declara ingresos de ${DECLARADO}; depósitos observados promedian ${OBSERVADO}. Indica ventas en efectivo; PENDIENTE sustento. ${OBS_INGRESO}`,
    asesor: `${OBS_DOMICILIO} Declara ingresos de ${DECLARADO}; depósitos observados promedian ${OBSERVADO}. Sin aclaración del socio: PENDIENTE verificación del asesor. ${OBS_INGRESO}`,
  },
}
