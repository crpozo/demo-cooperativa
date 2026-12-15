export const SOLICITUD = {
  id: 'SOL-2026-004817',
  producto: 'Micro acumulación simple',
  monto: 4500,
  plazo: 18,
  tasa: 20.5,
  socio: 'Carlos Andrés Mendoza',
  numeroSocio: '004817',
}

/**
 * Requisitos para consultar la planilla de servicios básicos. Solo un socio con
 * código dactilar y autorización de tratamiento de datos suscrita los cumple.
 */
export const REQUISITOS = {
  codigoDactilar: 'V4443V4442',
  autorizacionDatos: { vigente: true, fecha: '12/03/2019' },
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
  { id: 'nombre', n: 1, doc: 'cedula', label: 'Nombres completos', valor: 'Carlos Andrés Mendoza Chiluisa', conf: 99.4, ancho: 2 },
  { id: 'cedula', fila3: true, n: 2, doc: 'cedula', label: 'Cédula', valor: '1718492031', conf: 99.8, mono: true },
  { id: 'nacimiento', fila3: true, n: 3, doc: 'cedula', label: 'Nacimiento', valor: '14/03/1988', conf: 99.6, mono: true },
  { id: 'dactilar', fila3: true, n: 4, doc: 'cedula', label: 'Código dactilar', valor: REQUISITOS.codigoDactilar, conf: 99.1, mono: true },
  { id: 'direccion', n: 5, doc: 'cedula', label: 'Domicilio declarado', valor: 'Lérida E14-32 y Pontevedra, La Floresta', conf: 98.7, ancho: 2 },
  { id: 'servicio', n: 6, doc: 'planilla', label: 'Dirección en planilla', valor: 'Av. 12 de Octubre y Veintimilla', conf: 97.2, ancho: 2, alerta: 'No coincide con el domicilio de la cédula.' },
  { id: 'ingresos', fila3: true, n: 7, doc: 'estado', label: 'Depósitos promedio', valor: '$1,085.00', conf: 99.4, mono: true, alerta: 'Declaró $1,200; deposita $1,085.' },
  { id: 'cuota', fila3: true, label: 'Cuota', valor: '$292.52', mono: true, nota: '18 meses' },
  { id: 'relacion', fila3: true, label: 'Cuota/ingreso', valor: '27.0%', mono: true, nota: '≤ 40%' },
]

export const CALCULADOS = ['cuota', 'relacion']

/** Seis meses de movimientos de la cuenta ••2231 (ficticios). El promedio de depósitos es $1,085. */
export const MOVIMIENTOS = [
  { mes: 'Jun', depositos: 1020, retiros: 870 },
  { mes: 'Jul', depositos: 980, retiros: 905 },
  { mes: 'Ago', depositos: 1105, retiros: 940 },
  { mes: 'Sep', depositos: 1190, retiros: 1010 },
  { mes: 'Oct', depositos: 1060, retiros: 930 },
  { mes: 'Nov', depositos: 1155, retiros: 965 },
]
export const SALDO_INICIAL = 310
export const INGRESO_DECLARADO = 1200
export const INGRESO_OBSERVADO = MOVIMIENTOS.reduce((t, m) => t + m.depositos, 0) / MOVIMIENTOS.length // 1,085
export const TOPE_CUOTA = 40 // % de referencia usado solo en esta demostración

/** Indicador ilustrativo: no es un modelo real ni una decisión. */
export const INDICADOR = {
  min: 300,
  max: 950,
  valor: 792,
  buro: 585,
  factores: [
    { signo: '+', texto: 'Depositó en la cuenta los seis meses revisados' },
    { signo: '+', texto: 'Sus depósitos varían poco: entre $980 y $1,190' },
    { signo: '+', texto: 'El saldo de la cuenta creció de $310 a $1,200' },
    { signo: '−', texto: 'Historial de crédito corto en el buró (585, dato simulado)' },
    { signo: '−', texto: 'Domicilio e ingreso declarado aún sin verificar' },
  ],
}

/** Lo que el agente de atención anota al leer la conversación. */
export const DATOS_SOLICITUD = [
  { id: 'solicitante', label: 'Solicitante', valor: 'Carlos Andrés Mendoza', nota: 'Socio N.º 004817 desde 2019' },
  { id: 'monto', label: 'Monto solicitado', valor: '$4,500' },
  { id: 'plazo', label: 'Plazo', valor: '18 meses' },
  { id: 'destino', label: 'Destino', valor: 'Mercadería para su papelería', nota: 'Negocio propio en La Floresta' },
  { id: 'documentos', label: 'Documentos recibidos', valor: 'Cédula y estado de cuenta', nota: 'La planilla de luz se consulta con su autorización de datos' },
]

export const CHAT = {
  inicial: [{ id: 'c1', from: 'out', text: 'Buenos días. Tengo una papelería en La Floresta y necesito financiamiento para surtirla de mercadería.', time: '09:38' }],
  dialogo: [
    { id: 'c2', from: 'in', text: '¡Hola, Carlos! Con gusto le ayudamos. ¿Qué monto necesita y en cuánto tiempo quisiera pagarlo?', time: '09:38' },
    { id: 'c3', from: 'out', text: 'Unos $4,500 a 18 meses. La papelería me deja alrededor de $1,200 al mes.', time: '09:39' },
    { id: 'c4', from: 'in', text: 'Perfecto. Envíeme por favor una foto de su cédula y su estado de cuenta de los últimos seis meses.', time: '09:40' },
    { id: 'c5', from: 'out', kind: 'image', label: 'Cédula', time: '09:41' },
    { id: 'c6', from: 'out', kind: 'file', label: 'Estado_Cuenta_6m.pdf', time: '09:42' },
    { id: 'c7', from: 'in', text: 'Recibidos, gracias. Como tiene vigente su autorización de datos, consultaremos también su planilla de luz. Su solicitud SOL-2026-004817 ya está en preparación.', time: '09:42' },
  ],
  aclaracion: [
    { id: 'a1', from: 'in', text: 'Carlos, al revisar sus documentos vimos dos diferencias. Su cédula indica la calle Lérida, en La Floresta, y la planilla de luz está en la Av. 12 de Octubre. Además nos comentó ingresos de $1,200 y sus depósitos promedian $1,085. ¿Nos ayuda a aclararlo?', time: '09:46' },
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
    a: { fuente: 'Cédula', doc: 'cedula', campo: 'direccion', valor: 'Lérida E14-32 y Pontevedra, La Floresta' },
    b: { fuente: 'Planilla de luz', doc: 'planilla', campo: 'servicio', valor: 'Av. 12 de Octubre y Veintimilla' },
    explicacion: 'Carlos explica que se mudó hace dos meses y aún no actualiza la cédula.',
    pendiente: { whatsapp: 'Respaldo del nuevo domicilio: contrato de arriendo o planilla a su nombre', asesor: 'Verificar con el socio cuál es su domicilio actual' },
  },
  {
    id: 'ingresos',
    titulo: 'El ingreso declarado es mayor que los depósitos',
    buscando: 'Comparando el ingreso que declaró Carlos con los depósitos de su cuenta…',
    a: { fuente: 'Conversación de WhatsApp', cita: 'La papelería me deja alrededor de $1,200 al mes.', valor: '$1,200 al mes' },
    b: { fuente: 'Estado de cuenta', doc: 'estado', campo: 'ingresos', valor: '$1,085 al mes en promedio' },
    explicacion: 'Carlos explica que parte de sus ventas son en efectivo y no siempre las deposita.',
    pendiente: { whatsapp: 'Sustento de las ventas en efectivo que no pasan por la cuenta', asesor: 'Verificar el ingreso declarado ($1,200) frente a los depósitos ($1,085)' },
  },
]

/** Sistema de la Cooperativa (simulado): registros que ya existen del socio y campos de la solicitud. */
export const CORE = {
  registros: [
    { id: 'r1', tipo: 'Cuenta de ahorros ••2231', detalle: 'Activa desde 12/03/2019', estado: 'Vigente' },
    { id: 'r2', tipo: 'Certificados de aportación', detalle: '$240.00', estado: 'Al día' },
    { id: 'r3', tipo: 'Microcrédito de $1,500', detalle: 'Cancelado en agosto de 2024', estado: 'Sin atrasos' },
  ],
  campos: [
    { id: 'producto', label: 'Producto', valor: 'Micro acumulación simple', ancho: 2 },
    { id: 'monto', label: 'Monto solicitado', valor: '4,500.00' },
    { id: 'plazo', label: 'Plazo (meses)', valor: '18' },
    { id: 'destino', label: 'Destino del crédito', valor: 'Capital de trabajo: mercadería', ancho: 2 },
    { id: 'ingreso', label: 'Ingreso para análisis', valor: '1,085.00' },
    { id: 'cuota', label: 'Cuota estimada', valor: '292.52' },
  ],
  adjuntos: ['Cedula_Mendoza.jpg', 'Planilla_luz_nov2026.pdf', 'Estado_Cuenta_6m.pdf'],
  observaciones: {
    whatsapp: 'Domicilio de cédula (La Floresta) no coincide con planilla (Av. 12 de Octubre). Socio indica mudanza hace dos meses; PENDIENTE respaldo del nuevo domicilio. Declara ingresos de $1,200; depósitos promedian $1,085. Indica ventas en efectivo; PENDIENTE sustento. Análisis con $1,085.',
    asesor: 'Domicilio de cédula (La Floresta) no coincide con planilla (Av. 12 de Octubre). Declara ingresos de $1,200; depósitos promedian $1,085. Sin aclaración del socio: PENDIENTE verificación del asesor. Análisis con $1,085.',
  },
}
