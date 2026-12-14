import { DEMO_NOTE } from './agents.js'

export const ALERTA = {
  id: 'ALR-2026-0312',
  tipologia: 'Fraccionamiento inusual',
  socio: 'Rosa Amelia Guamán',
  cuenta: 'Ahorros a la vista ••4471',
  actividad: 'Comerciante minorista · socia desde 2021',
  perfilMensual: 1400,
  total: 11100,
  depositos: [
    { n: 1, fecha: 'Jue 10 dic', hora: '09:12', canal: 'Matriz · Ventanilla 2', monto: 1850 },
    { n: 2, fecha: 'Jue 10 dic', hora: '11:47', canal: 'Matriz · Ventanilla 4', monto: 1850 },
    { n: 3, fecha: 'Jue 10 dic', hora: '15:30', canal: 'Matriz · Ventanilla 1', monto: 1850 },
    { n: 4, fecha: 'Vie 11 dic', hora: '09:05', canal: 'Matriz · Ventanilla 3', monto: 1850 },
    { n: 5, fecha: 'Vie 11 dic', hora: '12:22', canal: 'Matriz · Ventanilla 2', monto: 1850 },
    { n: 6, fecha: 'Vie 11 dic', hora: '16:40', canal: 'Matriz · Ventanilla 4', monto: 1850 },
  ],
}

export const HALLAZGOS = [
  { titulo: 'Supera 7.9 veces su perfil', detalle: 'En 48 horas ingresaron $11,100 a una cuenta que promedia $1,400 al mes durante los últimos 12 meses.' },
  { titulo: 'Montos idénticos bajo el umbral', detalle: 'Seis depósitos de exactamente $1,850; ninguno alcanza $10,000 por separado, pero juntos superan el umbral de reporte.' },
  { titulo: 'Rotación deliberada de ventanillas', detalle: 'Los depósitos se repartieron entre 4 cajeros distintos y nunca dos seguidos en la misma ventanilla.' },
  { titulo: 'Sin respaldo económico conocido', detalle: 'No hay facturación, crédito desembolsado ni venta de activos registrada que explique el efectivo. Formulario de origen de fondos: «ahorros».' },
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

export const SCRIPT_ROII = {
  agent: 'Agente de Cumplimiento',
  title: 'Investigar ALR-2026-0312 y redactar ROII',
  hitl: {
    text: 'El borrador no se envía a la UAFE. El Oficial de Cumplimiento debe revisarlo, editarlo si corresponde y firmarlo.',
    signer: 'Oficial de Cumplimiento',
  },
  steps: [
    { label: 'Recuperar movimientos de la cuenta ••4471', tool: 'Core Bancario', ms: 600, result: '6 depósitos · 48 h', cite: { source: 'Core · tabla movimientos_ahorros', excerpt: '10/12 09:12 DEP EFE 1,850.00 CAJ-02 · 10/12 11:47 DEP EFE 1,850.00 CAJ-04 · 10/12 15:30 DEP EFE 1,850.00 CAJ-01 · 11/12 09:05 · 11/12 12:22 · 11/12 16:40' } },
    { label: 'Comparar contra el perfil transaccional de 12 meses', tool: 'Monitor Transaccional', ms: 900, result: '7.9× el perfil', cite: { source: 'Perfil del socio · dic 2025 – nov 2026', excerpt: 'Promedio mensual de créditos: $1,400 · Máximo histórico en un mes: $2,150 · Depósitos en efectivo > $1,000: 0' } },
    { label: 'Reconstruir línea de tiempo por ventanilla y cajero', tool: 'Monitor Transaccional', ms: 800, result: '4 cajeros distintos' },
    { label: 'Descartar justificantes: créditos, ventas, facturación', tool: 'Core Bancario', ms: 900, result: 'Sin respaldo' },
    { label: 'Verificar listas de control y PEP', tool: 'Listas de Control', ms: 700, result: 'Sin coincidencias' },
    { label: 'Evaluar tipología contra la norma', tool: 'Base Normativa SEPS', ms: 800, result: 'Fraccionamiento', cite: { source: 'Manual de Prevención LA/FT · Sec. 5.3 (ilustrativo)', excerpt: 'Se considera señal de alerta el fraccionamiento de depósitos en efectivo que, individualmente, no alcanzan el umbral de reporte pero en conjunto lo igualan o superan.' } },
    { label: 'Redactar borrador del ROII', tool: 'Redactor ROII', ms: 1200, result: '5 secciones' },
  ],
}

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

export const NOTA_CITA = DEMO_NOTE

export const scriptNormativo = (q) => ({
  agent: 'Agente de Cumplimiento',
  title: `Consulta normativa: ${q.pregunta}`,
  hitl: {
    text: 'La respuesta es orientativa y cita sus fuentes. La interpretación vinculante corresponde al Oficial de Cumplimiento.',
    signer: 'Oficial de Cumplimiento',
  },
  steps: [
    { label: 'Interpretar la consulta', tool: 'Base Normativa SEPS', ms: 400, result: 'Tema identificado' },
    { label: 'Buscar en normativa y manuales internos', tool: 'Base Normativa SEPS', ms: 900, result: `${q.citas.length} fragmentos`, cite: { source: q.citas[0].etiqueta, excerpt: q.citas[0].fragmento } },
    { label: 'Verificar vigencia de los documentos', tool: 'Base Normativa SEPS', ms: 500, result: 'Versiones vigentes' },
    { label: 'Redactar respuesta con citas', tool: 'Base Normativa SEPS', ms: 700, result: `${q.citas.length} citas`, cite: { source: q.citas[1].etiqueta, excerpt: q.citas[1].fragmento } },
  ],
})
