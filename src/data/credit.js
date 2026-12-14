export const SOLICITUD = {
  id: 'SOL-2026-004817',
  socio: 'Carlos Andrés Mendoza',
  perfil: 'Microempresario · Papelería y copiadora «El Politécnico», La Floresta, Quito',
  monto: 4500,
  plazo: 18,
}

export const PRODUCTOS = [
  { id: 'simple', nombre: 'Micro acumulación simple', tasa: 20.5, nota: 'Producto solicitado', destino: 'Capital de trabajo' },
  { id: 'eco', nombre: 'Micro ecológico', tasa: 18.0, nota: 'Requiere destino verde verificable', destino: 'Equipos eficientes' },
  { id: 'vehicular', nombre: 'Crédito vehicular', tasa: 11.5, nota: 'Solo para compra de vehículo', destino: 'Referencia comparativa' },
]

export const ARCHIVOS = [
  { id: 'cedula', nombre: 'Cedula_1718...pdf', tipo: 'Cédula de identidad', peso: '412 KB', paso: 2, resumen: '9 campos extraídos' },
  { id: 'planilla', nombre: 'Planilla_Luz_Quito.pdf', tipo: 'Planilla de servicio básico', peso: '188 KB', paso: 3, resumen: 'Titular y dirección extraídos' },
  { id: 'estado', nombre: 'Estado_Cuenta_6m.pdf', tipo: 'Estado de cuenta · 6 meses', peso: '1.3 MB', paso: 4, resumen: '184 movimientos estructurados' },
]

export const FICHA = [
  { campo: 'Nombres completos', valor: 'Carlos Andrés Mendoza Chiluisa', fuente: 'Cédula', conf: 99.4 },
  { campo: 'Cédula', valor: '1718•••••4', fuente: 'Cédula', conf: 99.8, mono: true },
  { campo: 'Fecha de nacimiento', valor: '14/03/1988 · 38 años', fuente: 'Cédula', conf: 99.6, mono: true },
  { campo: 'Actividad económica', valor: 'Papelería y servicios de copiado', fuente: 'Solicitud', conf: 98.9 },
  { campo: 'Dirección en solicitud', valor: 'Ladrón de Guevara E11-253, La Floresta', fuente: 'Solicitud', conf: 99.1 },
  { campo: 'Dirección en planilla', valor: 'Av. 12 de Octubre N24-359, La Mariscal', fuente: 'Planilla', conf: 97.2, alerta: true },
  { campo: 'Ingreso mensual declarado', valor: '$1,200.00', fuente: 'Solicitud', conf: 99.9, mono: true },
  { campo: 'Promedio depositado (6 m)', valor: '$1,085.00', fuente: 'Estado de cuenta', conf: 99.4, mono: true, alerta: true },
  { campo: 'Saldo promedio (6 m)', valor: '$640.00', fuente: 'Estado de cuenta', conf: 99.4, mono: true },
  { campo: 'Antigüedad como socio', valor: '3 años 2 meses', fuente: 'Core Bancario', conf: 100, mono: true },
]

export const SCORES = {
  min: 300,
  max: 950,
  buro: {
    valor: 585,
    etiqueta: 'Historial limitado',
    factores: ['1 operación previa registrada (tarjeta comercial)', 'Sin créditos en el sistema financiero en 24 meses', 'Sin atrasos reportados'],
  },
  ia: {
    valor: 792,
    etiqueta: 'Bajo riesgo',
    factores: ['Depósitos recurrentes 6 de 6 meses', '18 de 18 pagos de servicios en fecha', 'Sin sobregiros ni devoluciones'],
  },
}

export const COPILOTO = {
  puntos: [
    'Flujo estable: 6 meses consecutivos con depósitos entre $980 y $1,190, sin caídas mayores al 12%.',
    'Capacidad de pago suficiente: la cuota representa el 27% del ingreso verificado; la política admite hasta 40%.',
    'Comportamiento de pago puntual en servicios básicos y proveedores durante todo el periodo analizado.',
    'Socio activo desde hace 3 años, con ahorro a la vista y sin reclamos ni novedades en el core.',
  ],
  inconsistencias: [
    {
      titulo: 'Ingreso declarado mayor al depositado',
      detalle: 'Declara $1,200 mensuales; el promedio depositado en 6 meses es $1,085 (diferencia de $115, 9.6%).',
      sugerencia: 'Calcular capacidad de pago con $1,085 o pedir respaldo de ventas en efectivo.',
    },
    {
      titulo: 'La dirección de la planilla difiere de la solicitud',
      detalle: 'Solicitud: Ladrón de Guevara E11-253. Planilla: Av. 12 de Octubre N24-359, a nombre de un tercero.',
      sugerencia: 'Confirmar si es el local comercial o pedir contrato de arriendo.',
    },
  ],
}

export const SCRIPT_ORIGINACION = {
  agent: 'Agente de Originación',
  title: 'Procesar documentos de SOL-2026-004817',
  hitl: {
    text: 'El agente no aprueba ni rechaza. Entrega la ficha, los puntajes y 2 inconsistencias para que el analista decida.',
    signer: 'Analista de Crédito',
  },
  steps: [
    { label: 'Recibir 3 archivos del socio', tool: 'Canal WhatsApp', ms: 400, result: '3 archivos · 1.9 MB', cite: { source: 'WhatsApp Business · chat verificado', excerpt: '«Buenos días, le envío mi cédula, la planilla de luz y el estado de cuenta para el crédito.» — 09:41, número registrado del socio.' } },
    { label: 'Clasificar tipo de documento y legibilidad', tool: 'OCR Documental', ms: 600, result: '3 de 3 legibles' },
    { label: 'Extraer datos de la cédula', tool: 'OCR Documental', ms: 900, result: '9 campos · 99.4%', cite: { source: 'Cedula_1718...pdf · pág. 1', excerpt: 'APELLIDOS Y NOMBRES: MENDOZA CHILUISA CARLOS ANDRES · FECHA DE NACIMIENTO: 1988-03-14 · NACIONALIDAD: ECUATORIANA' } },
    { label: 'Extraer titular y dirección de la planilla', tool: 'OCR Documental', ms: 800, result: 'Dirección distinta', cite: { source: 'Planilla_Luz_Quito.pdf · pág. 1', excerpt: 'DIRECCIÓN DEL SERVICIO: AV. 12 DE OCTUBRE N24-359 · PARROQUIA: LA MARISCAL · MES DE CONSUMO: NOVIEMBRE 2026' } },
    { label: 'Estructurar movimientos del estado de cuenta', tool: 'OCR Documental', ms: 1300, result: '184 movimientos', cite: { source: 'Estado_Cuenta_6m.pdf · págs. 1–7', excerpt: 'Periodo jun–nov 2026 · Depósitos mensuales: $1,020 · $980 · $1,105 · $1,190 · $1,060 · $1,155 · Promedio: $1,085.00' } },
    { label: 'Consultar historial en buró', tool: 'Buró de Crédito', ms: 700, result: 'Score 585', cite: { source: 'Reporte de buró · consulta autorizada', excerpt: 'Operaciones vigentes: 0 · Operaciones históricas: 1 · Peor calificación 24 m: A1 · Observación: historial limitado.' } },
    { label: 'Calcular scoring transaccional', tool: 'Motor Scoring', ms: 1100, result: 'Score 792', cite: { source: 'Modelo transaccional v2.3 · variables', excerpt: 'recurrencia_depositos=6/6 · pagos_puntuales=18/18 · sobregiros=0 · volatilidad_ingreso=0.07 → probabilidad de mora 12 m: 3.1%' } },
    { label: 'Cruzar solicitud contra documentos y core', tool: 'Core Bancario', ms: 700, result: '2 inconsistencias' },
    { label: 'Verificar política de microcrédito', tool: 'Base Normativa SEPS', ms: 600, result: 'Dentro de política', cite: { source: 'Manual de Crédito · Sec. 3.2 (ilustrativo)', excerpt: 'La relación cuota/ingreso neto verificado del microempresario no superará el 40%. Montos hasta $10,000 se resuelven en el nivel de Jefatura de Crédito.' } },
    { label: 'Redactar resumen para el analista', tool: 'Motor Scoring', ms: 500, result: '4 puntos · 2 alertas' },
  ],
}
