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

export const ETAPAS = ['WhatsApp', 'Lectura de documentos', 'Calificación', 'Registro en el sistema']
export const IMPACTO = { hoy: '3 días hábiles, digitación y revisión manual', agentes: '45 segundos y trazabilidad del 100%' }

export const DOCUMENTOS = [
  { id: 'cedula', nombre: 'Cédula', campos: ['nombre', 'cedula', 'nacimiento', 'dactilar', 'direccion'] },
  { id: 'planilla', nombre: 'Planilla', campos: ['servicio'] }, // solo se consulta si `planillaDisponible(REQUISITOS)`
  { id: 'estado', nombre: 'Estado de cuenta', campos: ['ingresos'] },
]

/** `n` es el número de la caja delimitadora que el OCR dibuja sobre el documento origen. */
export const CAMPOS = [
  { id: 'nombre', n: 1, doc: 'cedula', label: 'Nombres completos', valor: 'Carlos Andrés Mendoza Chiluisa', conf: 99.4, ancho: 2 },
  { id: 'cedula', fila3: true, n: 2, doc: 'cedula', label: 'Cédula', valor: '1718492031', conf: 99.8, mono: true },
  { id: 'nacimiento', fila3: true, n: 3, doc: 'cedula', label: 'Nacimiento', valor: '14/03/1988', conf: 99.6, mono: true },
  { id: 'dactilar', fila3: true, n: 4, doc: 'cedula', label: 'Código dactilar', valor: REQUISITOS.codigoDactilar, conf: 99.1, mono: true },
  { id: 'direccion', n: 5, doc: 'cedula', label: 'Domicilio declarado', valor: 'Ladrón de Guevara E11-253, La Floresta', conf: 98.7, ancho: 2 },
  { id: 'servicio', n: 6, doc: 'planilla', label: 'Dirección en planilla', valor: 'Av. 12 de Octubre y Veintimilla', conf: 97.2, ancho: 2, alerta: 'No coincide con el domicilio de la cédula.' },
  { id: 'ingresos', fila3: true, n: 7, doc: 'estado', label: 'Ingresos', valor: '$1,085.00', conf: 99.4, mono: true, alerta: 'Declaró $1,200; deposita $1,085.' },
  { id: 'cuota', fila3: true, label: 'Cuota', valor: '$292.52', mono: true, nota: '18 meses' },
  { id: 'relacion', fila3: true, label: 'Cuota/ingreso', valor: '27.0%', mono: true, nota: '≤ 40%' },
]

export const CALCULADOS = ['cuota', 'relacion']

export const DEPOSITOS = [
  { mes: 'Jun 2026', monto: 1020 },
  { mes: 'Jul 2026', monto: 980 },
  { mes: 'Ago 2026', monto: 1105 },
  { mes: 'Sep 2026', monto: 1190 },
  { mes: 'Oct 2026', monto: 1060 },
  { mes: 'Nov 2026', monto: 1155 },
]

export const SCORES = {
  min: 300,
  max: 950,
  buro: { label: 'Buró', valor: 585, nota: 'Historial limitado' },
  ia: { label: 'Scoring IA', valor: 792, nota: 'Bajo riesgo' },
}

export const CHAT = {
  inicial: [{ id: 'c1', from: 'out', text: 'Buenos días. Quiero solicitar el microcrédito de $4,500 a 18 meses para mi papelería.', time: '09:40' }],
  adjuntos: [
    { id: 'c2', from: 'out', kind: 'image', label: 'Cédula', time: '09:41' },
    { id: 'c4', from: 'out', kind: 'file', label: 'Estado_Cuenta_6m.pdf', time: '09:42' },
  ],
  recibido: { id: 'c5', from: 'in', text: '¡Hola, Carlos! Recibimos tus 2 documentos. Como socio con autorización de datos vigente, consultamos tu planilla de luz con tu código dactilar. Tu solicitud SOL-2026-004817 ya está en revisión.', time: '09:42' },
  aprobado: { id: 'c6', from: 'in', text: 'Buenas noticias: tu microcrédito fue preaprobado. Solo necesitamos confirmar tu dirección. Un asesor te escribirá hoy.', time: '09:43' },
}
