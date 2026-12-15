export const VISTAS = [
  { id: 'preventiva', label: 'Cobranza preventiva' },
  { id: 'voz', label: 'Atención por nota de voz' },
]

export const COBRANZA = {
  etapas: ['Día 8 de mora', 'WhatsApp', 'Historial y política', 'Acuerdo de pago'],
  impacto: { hoy: 'Llamada fría al día 30 y provisión SEPS', agentes: 'Acuerdo amigable al día 8 en 40 segundos' },
  socio: 'Jorge Luis Paredes',
  operacion: 'MC-2025-0931',
  cuota: '$292.52',
  resumen: [
    { k: 'Operación', v: 'MC-2025-0931' },
    { k: 'Cuota 12 de 18', v: '$292.52' },
    { k: 'Venció', v: '03/12/2026' },
    { k: 'Días de mora', v: '8', alerta: true },
  ],
  saludo: 'Hola, Jorge Luis. Le saludamos de la Cooperativa Politécnica. Su cuota de $292.52 venció el 3 de diciembre. ¿Tuvo algún inconveniente? Queremos ayudarle a ponerse al día.',
  voz: 'Tuve un atraso con un cliente, el viernes cobro y pago todo',
  politica: 'Socios con 10 o más cuotas puntuales pueden acordar hasta 7 días adicionales sin recargo moratorio.',
  acuerdo: [
    { id: 'fecha', label: 'Fecha de pago', valor: 'Viernes 18/12/2026' },
    { id: 'monto', label: 'Monto', valor: '$292.52', mono: true },
    { id: 'recargo', label: 'Recargo moratorio', valor: '$0.00 · exonerado', mono: true },
  ],
  confirmacion: 'Listo, Jorge Luis. Registramos su compromiso de pago para el viernes 18 de diciembre por $292.52, sin recargo por mora. Gracias por avisarnos.',
}

export const VOZ = {
  etapas: ['Nota de voz', 'Código de verificación', 'Consulta en el sistema', 'Certificado'],
  impacto: { hoy: 'Ir a la agencia y hacer fila por un certificado', agentes: 'Certificado en su WhatsApp en 30 segundos' },
  socia: 'Carmen Rosario Almeida',
  voz: 'Buenas tardes, necesito mi certificado bancario al día y saber cuánto me falta del crédito vehicular',
  pideOtp: 'Con gusto, Sra. Carmen. Para proteger su información, escriba el código que enviamos por SMS a su celular terminado en 47.',
  otp: '482913',
  posicion: [
    { k: 'Ahorros a la vista ••3318', v: '$2,340.18', nota: 'Cuenta activa desde 2011' },
    { k: 'Crédito vehicular CV-2025-0207', v: '$6,412.37', nota: 'Saldo pendiente · 21 de 48 cuotas pagadas' },
    { k: 'Estado de obligaciones', v: 'Al día', nota: 'Sin cuotas vencidas' },
  ],
  certificado:
    'Certificamos que la Sra. Carmen Rosario Almeida, con cédula 170•••••82, mantiene en esta institución una cuenta de ahorros a la vista activa desde el año 2011 y se encuentra al día en todas sus obligaciones a la fecha de emisión.',
  respuesta: 'Aquí tiene su certificado, Sra. Carmen. De su crédito vehicular le faltan $6,412.37 (27 cuotas). ¿Necesita algo más?',
}
