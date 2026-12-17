export const NOTA_CITA = 'Fragmento ilustrativo del prototipo; validar contra el documento vigente.'

export const ETAPAS = ['Monitoreo', 'Fraccionamiento', 'Perfil socio', 'Borrador ROII']
export const IMPACTO = { hoy: '2 días de revisión manual por alerta', agentes: '1 minuto, con evidencia lista para firma' }

export const ALERTA = {
  id: 'ALR-2026-0312',
  socio: 'Rosa Amelia Guamán',
  cuenta: 'Ahorros a la vista ••4471',
  perfilMensual: 1400,
  total: 11100,
}

const dep = (id, dia, hora, v) => ({ id, dia, hora, detalle: 'Depósito en efectivo', canal: `Matriz · Ventanilla ${v}`, v, monto: 1850, sospechoso: true })

export const MOVIMIENTOS = [
  { id: 'm1', dia: '08 dic', hora: '10:14', detalle: 'Transferencia recibida', canal: 'Banca Móvil', monto: 320 },
  { id: 'm2', dia: '09 dic', hora: '17:02', detalle: 'Pago planilla de luz', canal: 'Banca Móvil', monto: -38.2 },
  dep('m3', '10 dic', '09:12', 2),
  dep('m4', '10 dic', '11:47', 4),
  { id: 'm5', dia: '10 dic', hora: '13:20', detalle: 'Retiro en cajero', canal: 'ATM Matriz', monto: -100 },
  dep('m6', '10 dic', '15:30', 1),
  dep('m7', '11 dic', '09:05', 3),
  dep('m8', '11 dic', '12:22', 2),
  dep('m9', '11 dic', '16:40', 4),
  { id: 'm10', dia: '11 dic', hora: '17:31', detalle: 'Compra con tarjeta', canal: 'POS', monto: -64.85 },
]

export const ROII = {
  campos: [
    { k: 'Sujeto reportado', v: 'Rosa Amelia Guamán' },
    { k: 'Cuenta', v: 'Ahorros ••4471' },
    { k: 'Periodo', v: '10/12/2026 09:12 – 11/12/2026 16:40' },
    { k: 'Operaciones', v: '6 depósitos en efectivo' },
    { k: 'Monto total', v: 'USD 11,100.00' },
    { k: 'Tipología', v: 'Fraccionamiento' },
  ],
  resumen:
    'En menos de dos días la socia realizó seis depósitos en efectivo de USD 1,850.00 cada uno, en cuatro ventanillas distintas de la Matriz. El total de USD 11,100.00 equivale a 7.9 veces su movimiento mensual promedio (USD 1,400.00) y supera en conjunto el umbral de USD 10,000.00. No consta actividad económica, crédito ni venta de activos que justifique el origen de los fondos.',
  senales: ['Montos idénticos bajo el umbral de reporte', 'Rotación entre 4 ventanillas', 'Sin coincidencias en listas de control', 'No se contactó a la socia para no alertarla'],
}

/** Reporte interno para la Oficial de Cumplimiento (valores simulados). */
export const REPORTE_OFICIAL = {
  numero: 'RC-2026-12-02',
  para: 'Oficial de Cumplimiento',
  periodo: '07 al 11 de diciembre de 2026',
  cifras: [
    { k: 'Operaciones monitoreadas', v: '48,216' },
    { k: 'Operaciones inusuales', v: '9' },
    { k: 'Casos para su revisión', v: '3' },
    { k: 'Monto observado', v: 'USD 27,940' },
  ],
  casos: [
    { id: 'ALR-2026-0312', socio: 'Rosa Amelia Guamán', canal: 'Ventanilla', tipologia: 'Fraccionamiento', monto: 11100, estado: 'Borrador ROII listo', tone: 'red' },
    { id: 'ALR-2026-0309', socio: 'Kléber Zambrano', canal: 'Depósitos en efectivo', tipologia: 'Efectivo sobre su perfil', monto: 9840, estado: 'Pedir justificación', tone: 'amber' },
    { id: 'ALR-2026-0305', socio: 'Fernando Quezada', canal: 'Transferencias SPI', tipologia: 'Transferencias recurrentes a terceros', monto: 7000, estado: 'Seguimiento 30 días', tone: 'neutral' },
  ],
  acciones: [
    'Revisar y firmar el borrador ROII del caso ALR-2026-0312; el término de 4 días vence el 16/12/2026.',
    'Solicitar al oficial de cuenta la justificación del origen de fondos del caso ALR-2026-0309.',
    'Mantener el monitoreo reforzado del caso ALR-2026-0305 y reevaluarlo en 30 días.',
  ],
}

export const PREGUNTAS = [
  {
    id: 'limite',
    pregunta: '¿Límite de aprobación de microcrédito en comité?',
    respuesta:
      'El Comité de Crédito resuelve microcréditos de $10,001 a $40,000. Hasta $3,000 aprueba el asesor con visto bueno de la Jefatura de Crédito, y de $3,001 a $10,000 la Jefatura de Crédito. Sobre $40,000, o si el solicitante es vinculado, la decisión sube al Consejo de Administración.',
    citas: [
      { id: 'c1', etiqueta: 'Normativa SEPS Seg. 2 Art. 18', doc: 'Norma de gestión de riesgo de crédito · Segmento 2', fragmento: 'Art. 18.- Las entidades definirán en su manual los niveles de aprobación de las operaciones de crédito, con límites por monto y por tipo de sujeto, aprobados por el Consejo de Administración.', marca: 'niveles de aprobación de las operaciones de crédito' },
      { id: 'c2', etiqueta: 'Manual de Crédito Sec. 3.4', doc: 'Manual de Crédito COAC Politécnica', fragmento: '3.4 Niveles de aprobación. Asesor: hasta USD 3,000. Jefatura de Crédito: hasta USD 10,000. Comité de Crédito: hasta USD 40,000. Consejo de Administración: montos superiores y operaciones con vinculados.', marca: 'Comité de Crédito: hasta USD 40,000' },
    ],
  },
  {
    id: 'dda',
    pregunta: '¿Cuándo aplicar debida diligencia ampliada?',
    respuesta:
      'Cuando el socio o la operación es de mayor riesgo: personas expuestas políticamente y sus allegados, operaciones que no guardan relación con el perfil, socios con actividad intensiva en efectivo, o vínculos con jurisdicciones de riesgo. Exige verificar el origen de los fondos, aprobación de un nivel superior y monitoreo reforzado.',
    citas: [
      { id: 'c3', etiqueta: 'Manual de Prevención LA/FT Sec. 4.2', doc: 'Manual de Prevención de LA/FT COAC Politécnica', fragmento: '4.2 Debida diligencia ampliada. Se aplicará a PEP, a socios calificados de riesgo alto en la matriz y a toda operación que no corresponda al perfil económico. Requiere documentación de origen de fondos y aprobación de Gerencia.', marca: 'toda operación que no corresponda al perfil económico' },
      { id: 'c4', etiqueta: 'Normativa SEPS Seg. 2 Art. 31', doc: 'Norma de prevención de lavado de activos · Segmento 2', fragmento: 'Art. 31.- Las entidades aplicarán procedimientos reforzados de debida diligencia cuando el nivel de riesgo del socio, producto, canal o jurisdicción así lo determine.', marca: 'procedimientos reforzados de debida diligencia' },
    ],
  },
  {
    id: 'plazo',
    pregunta: '¿Plazo de reporte de operaciones inusuales a la UAFE?',
    respuesta:
      'El ROII se remite a la UAFE dentro del término de 4 días contados desde que el Comité de Cumplimiento conoce la operación. Las operaciones individuales o múltiples que igualen o superen $10,000 se informan además en el reporte mensual de umbral (RESU).',
    citas: [
      { id: 'c5', etiqueta: 'Manual de Prevención LA/FT Sec. 7.1', doc: 'Manual de Prevención de LA/FT COAC Politécnica', fragmento: '7.1 Reporte de operaciones inusuales e injustificadas. El Oficial de Cumplimiento remitirá el ROII a la UAFE en el término de cuatro (4) días desde que el Comité de Cumplimiento tenga conocimiento de la operación.', marca: 'en el término de cuatro (4) días' },
      { id: 'c6', etiqueta: 'Instructivo UAFE · Reportes', doc: 'Instructivo de reportes para sujetos obligados', fragmento: 'Las operaciones y transacciones individuales cuya cuantía sea igual o superior a USD 10,000, así como las múltiples que en conjunto alcancen ese valor en 30 días, se reportarán en el RESU.', marca: 'igual o superior a USD 10,000' },
    ],
  },
]
