export const NOTA_CITA = 'Fragmento ilustrativo del prototipo; validar contra el documento vigente.'

export const ALERTA = {
  id: 'ALR-2026-0312',
  socio: 'Rosa Amelia Guamán',
  cuenta: 'Ahorros a la vista ••4471',
  perfilMensual: 1400,
  total: 11100,
}

const dep = (id, fecha, hora, ventanilla) => ({ id, fecha, hora, detalle: 'Depósito en efectivo', canal: `Matriz · Ventanilla ${ventanilla}`, monto: 1850, sospechoso: true })

export const MOVIMIENTOS = [
  { id: 'm1', fecha: '08 dic', hora: '10:14', detalle: 'Transferencia recibida', canal: 'Banca Móvil', monto: 320 },
  { id: 'm2', fecha: '09 dic', hora: '17:02', detalle: 'Pago planilla de luz', canal: 'Banca Móvil', monto: -38.2 },
  dep('m3', '10 dic', '09:12', 2),
  dep('m4', '10 dic', '11:47', 4),
  { id: 'm5', fecha: '10 dic', hora: '13:20', detalle: 'Retiro en cajero automático', canal: 'ATM Matriz', monto: -100 },
  dep('m6', '10 dic', '15:30', 1),
  dep('m7', '11 dic', '09:05', 3),
  dep('m8', '11 dic', '12:22', 2),
  dep('m9', '11 dic', '16:40', 4),
  { id: 'm10', fecha: '12 dic', hora: '10:31', detalle: 'Compra con tarjeta de débito', canal: 'POS', monto: -64.85 },
]

export const ROII_BORRADOR = `REPORTE DE OPERACIÓN INUSUAL E INJUSTIFICADA (ROII) — BORRADOR
Entidad reportante: Cooperativa de Ahorro y Crédito Politécnica Ltda. · Segmento 2 SEPS
Referencia interna: ALR-2026-0312 · Fecha de detección: 14/12/2026

1. SUJETO REPORTADO
Rosa Amelia Guamán, socia desde 2021. Actividad declarada: comerciante minorista.
Cuenta de ahorros a la vista terminada en 4471.

2. DESCRIPCIÓN DE LA OPERACIÓN
Entre el 10/12/2026 09:12 y el 11/12/2026 16:40 se registraron seis (6) depósitos en efectivo de USD 1,850.00 cada uno, por un total de USD 11,100.00, realizados en cuatro ventanillas distintas de la oficina Matriz.

3. ANÁLISIS DE INUSUALIDAD
a) El monto acumulado equivale a 7.9 veces el movimiento mensual promedio de la cuenta (USD 1,400.00).
b) Los montos son idénticos e individualmente inferiores a USD 10,000.00, patrón compatible con fraccionamiento para evitar el umbral de reporte.
c) Los depósitos se distribuyeron entre distintos cajeros en un lapso de 48 horas.
d) No consta en el expediente actividad económica, crédito ni venta de activos que justifique el origen de los fondos.

4. GESTIONES REALIZADAS
Se revisó el perfil transaccional de 12 meses, el formulario de licitud de fondos y las listas de control (sin coincidencias). No se ha contactado a la socia para evitar alertarla.

5. CONCLUSIÓN
La operación se considera inusual e injustificada frente al perfil de la socia. Se somete a revisión del Oficial de Cumplimiento para su firma y remisión a la UAFE.`

export const PREGUNTAS = [
  {
    id: 'limite',
    pregunta: '¿Límite de aprobación de microcrédito en comité?',
    respuesta:
      'El Comité de Crédito resuelve microcréditos de $10,001 a $40,000. Hasta $3,000 aprueba el asesor con visto bueno del jefe de agencia, y de $3,001 a $10,000 la Jefatura de Crédito. Sobre $40,000, o si el solicitante es vinculado, la decisión sube al Consejo de Administración.',
    citas: [
      { id: 'c1', etiqueta: 'Normativa SEPS Seg. 2 Art. 18', doc: 'Norma de gestión de riesgo de crédito · Segmento 2', fragmento: 'Art. 18.- Las entidades definirán en su manual los niveles de aprobación de las operaciones de crédito, con límites por monto y por tipo de sujeto, aprobados por el Consejo de Administración.' },
      { id: 'c2', etiqueta: 'Manual de Crédito Sec. 3.4', doc: 'Manual de Crédito COAC Politécnica', fragmento: '3.4 Niveles de aprobación. Asesor: hasta USD 3,000. Jefatura de Crédito: hasta USD 10,000. Comité de Crédito: hasta USD 40,000. Consejo de Administración: montos superiores y operaciones con vinculados.' },
    ],
  },
  {
    id: 'dda',
    pregunta: '¿Cuándo aplicar debida diligencia ampliada?',
    respuesta:
      'Cuando el socio o la operación es de mayor riesgo: personas expuestas políticamente y sus allegados, operaciones que no guardan relación con el perfil, socios con actividad intensiva en efectivo, o vínculos con jurisdicciones de riesgo. Exige verificar el origen de los fondos, aprobación de un nivel superior y monitoreo reforzado.',
    citas: [
      { id: 'c3', etiqueta: 'Manual de Prevención LA/FT Sec. 4.2', doc: 'Manual de Prevención de LA/FT COAC Politécnica', fragmento: '4.2 Debida diligencia ampliada. Se aplicará a PEP, a socios calificados de riesgo alto en la matriz y a toda operación que no corresponda al perfil económico. Requiere documentación de origen de fondos y aprobación de Gerencia.' },
      { id: 'c4', etiqueta: 'Normativa SEPS Seg. 2 Art. 31', doc: 'Norma de prevención de lavado de activos · Segmento 2', fragmento: 'Art. 31.- Las entidades aplicarán procedimientos reforzados de debida diligencia cuando el nivel de riesgo del socio, producto, canal o jurisdicción así lo determine.' },
    ],
  },
  {
    id: 'plazo',
    pregunta: '¿Plazo de reporte de operaciones inusuales a la UAFE?',
    respuesta:
      'El ROII se remite a la UAFE dentro del término de 4 días contados desde que el Comité de Cumplimiento conoce la operación. Las operaciones individuales o múltiples que igualen o superen $10,000 se informan además en el reporte mensual de umbral (RESU).',
    citas: [
      { id: 'c5', etiqueta: 'Manual de Prevención LA/FT Sec. 7.1', doc: 'Manual de Prevención de LA/FT COAC Politécnica', fragmento: '7.1 Reporte de operaciones inusuales e injustificadas. El Oficial de Cumplimiento remitirá el ROII a la UAFE en el término de cuatro (4) días desde que el Comité de Cumplimiento tenga conocimiento de la operación.' },
      { id: 'c6', etiqueta: 'Instructivo UAFE · Reportes', doc: 'Instructivo de reportes para sujetos obligados', fragmento: 'Las operaciones y transacciones individuales cuya cuantía sea igual o superior a USD 10,000, así como las múltiples que en conjunto alcancen ese valor en 30 días, se reportarán en el RESU.' },
    ],
  },
]
