// Socios ficticios de la demostración: una sola fuente para todos los módulos.
// Los datos de Carlos coinciden con lo que se ve impreso en los documentos de `public/credito/`
// (cédula, planilla de luz y estado de cuenta). Si se cambia una fotografía, se cambia aquí.

/** Cuota fija mensual (sistema francés), redondeada a centavos. */
export function cuotaFija(monto, tasaAnual, meses) {
  const r = tasaAnual / 100 / 12
  return Math.round(((monto * r) / (1 - (1 + r) ** -meses)) * 100) / 100
}

const UNIDADES = ['', 'uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez', 'once', 'doce', 'trece', 'catorce', 'quince', 'dieciséis', 'diecisiete', 'dieciocho', 'diecinueve', 'veinte', 'veintiuno', 'veintidós', 'veintitrés', 'veinticuatro', 'veinticinco', 'veintiséis', 'veintisiete', 'veintiocho', 'veintinueve']
const DECENAS = ['', '', '', 'treinta', 'cuarenta', 'cincuenta', 'sesenta', 'setenta', 'ochenta', 'noventa']
const CENTENAS = ['', 'ciento', 'doscientos', 'trescientos', 'cuatrocientos', 'quinientos', 'seiscientos', 'setecientos', 'ochocientos', 'novecientos']

/** Entero de 0 a 9 999 en palabras, listo para anteponer a un sustantivo ("veintiún dólares"). */
function enPalabras(n) {
  if (n === 0) return 'cero'
  const miles = Math.floor(n / 1000)
  const resto = n % 1000
  const c = Math.floor(resto / 100)
  const du = resto % 100
  const partes = []
  if (miles) partes.push(miles === 1 ? 'mil' : `${UNIDADES[miles]} mil`)
  if (resto === 100) partes.push('cien')
  else if (c) partes.push(CENTENAS[c])
  if (du) partes.push(du < 30 ? UNIDADES[du] : DECENAS[Math.floor(du / 10)] + (du % 10 ? ` y ${UNIDADES[du % 10]}` : ''))
  return partes
    .join(' ')
    .replace(/veintiuno$/, 'veintiún')
    .replace(/uno$/, 'un')
}

/** "$195.01" → "ciento noventa y cinco dólares con un centavo": para que la voz lo diga natural. */
export function dolaresEnPalabras(valor) {
  const centavos = Math.round(valor * 100)
  const d = Math.floor(centavos / 100)
  const c = centavos % 100
  const dolares = `${enPalabras(d)} ${d === 1 ? 'dólar' : 'dólares'}`
  return c ? `${dolares} con ${enPalabras(c)} ${c === 1 ? 'centavo' : 'centavos'}` : dolares
}

const usd = (v) => `$${v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

/** Carlos: solicita un crédito vehicular para su negocio (caso de crédito, visita de campo y consulta por agencia). */
export const CARLOS = {
  nombre: 'Carlos Andrés Mendoza Chiluisa',
  nombreCorto: 'Carlos Andrés Mendoza',
  trato: 'Carlos',
  cedula: '1718492031',
  nacimiento: '14/03/1988',
  codigoDactilar: 'V4443V4442',
  numeroSocio: '004817',
  socioDesde: '12/03/2019',
  negocio: 'Papelería en La Floresta',
  // Tal como se lee en la cédula ficticia: es la fuente de verdad del domicilio declarado.
  domicilioCedula: { calle: 'Ladrón de Guevara', numero: 'E11-253', barrio: 'La Floresta', ciudad: 'Quito' },
  // Tal como se lee en la planilla de luz. La diferencia con la cédula es intencional: es el hallazgo del caso.
  domicilioPlanilla: 'Av. 12 de Octubre y Veintimilla',
  cuenta: '••2231',
  // Estado de cuenta, junio a noviembre de 2026. Los depósitos son los impresos en el documento.
  movimientos: [
    { mes: 'Jun', depositos: 1020, retiros: 870 },
    { mes: 'Jul', depositos: 980, retiros: 905 },
    { mes: 'Ago', depositos: 1105, retiros: 940 },
    { mes: 'Sep', depositos: 1190, retiros: 1010 },
    { mes: 'Oct', depositos: 1060, retiros: 930 },
    { mes: 'Nov', depositos: 1155, retiros: 915 },
  ],
  saldoInicial: 310,
  // Lo que Carlos dijo por WhatsApp. No es un ingreso comprobado.
  ingresoDeclarado: 1200,
  // Su actividad económica y el contrato que respalda parte de sus ingresos (documentos ficticios).
  trabajo: {
    ruc: '1718492031001',
    actividad: 'Venta al por menor de artículos de papelería',
    inicio: '15/02/2019',
    contrato: { contratante: 'Unidad Educativa Los Andes', objeto: 'Provisión mensual de útiles escolares y de oficina', mensual: 380, vigencia: '31/08/2027' },
  },
  // Crédito vehicular: financia el precio del vehículo menos la entrada.
  solicitud: {
    id: 'SOL-2026-004817',
    producto: 'Crédito vehicular',
    monto: 10000,
    plazo: 48,
    tasa: 11.5,
    vehiculo: { descripcion: 'Furgoneta de carga usada, año 2021', uso: 'Reparto de pedidos de la papelería', precio: 14500, entrada: 4500, vendedor: 'AutoAndes Seminuevos', proforma: 'PF-2026-1187' },
  },
}
CARLOS.domicilioCedula.completo = `${CARLOS.domicilioCedula.calle} ${CARLOS.domicilioCedula.numero}, ${CARLOS.domicilioCedula.barrio}, ${CARLOS.domicilioCedula.ciudad}`

/**
 * Las cuatro cifras de ingreso del caso de Carlos. No son intercambiables:
 * cada una tiene su fuente y solo una persona puede dar un ingreso por verificado.
 */
const depositos = CARLOS.movimientos.map((m) => m.depositos)
const observado = depositos.reduce((t, d) => t + d, 0) / depositos.length
const cuotaCarlos = cuotaFija(CARLOS.solicitud.monto, CARLOS.solicitud.tasa, CARLOS.solicitud.plazo)
export const INGRESOS_CARLOS = {
  declarado: { valor: CARLOS.ingresoDeclarado, etiqueta: 'Ingreso declarado por el socio', fuente: 'Lo dijo en la conversación de WhatsApp' },
  observado: { valor: observado, etiqueta: 'Depósitos observados en la cuenta', fuente: 'Promedio de seis meses del estado de cuenta' },
  verificado: { valor: null, etiqueta: 'Ingreso verificado', fuente: 'Pendiente: lo confirma un asesor con los respaldos' },
  capacidad: { cuota: cuotaCarlos, relacion: (cuotaCarlos / observado) * 100, etiqueta: 'Capacidad de pago ilustrativa', fuente: 'Cuota estimada frente a los depósitos observados' },
}

/** Jorge: tiene una cuota vencida (cobranza por WhatsApp y llamada en vivo). */
const prestamoJorge = { operacion: 'MC-2025-0931', monto: 3000, plazo: 18, tasa: 20.5 }
const cuotaJorge = cuotaFija(prestamoJorge.monto, prestamoJorge.tasa, prestamoJorge.plazo)
export const JORGE = {
  nombre: 'Jorge Luis Paredes',
  trato: 'Jorge Luis',
  // Dato de la verificación de identidad simulada: no es una credencial ni un dato bancario.
  anioNacimiento: '1985',
  anioTexto: 'mil novecientos ochenta y cinco',
  ...prestamoJorge,
  cuota: cuotaJorge,
  cuotaUsd: usd(cuotaJorge),
  cuotaTexto: dolaresEnPalabras(cuotaJorge),
  cuotasPagadas: 11,
  numeroCuota: '12 de 18',
  diasMora: 8,
  diasTolerancia: 7,
  politica: 'Socios con 10 o más cuotas puntuales pueden acordar hasta 7 días adicionales sin recargo por mora.',
}
