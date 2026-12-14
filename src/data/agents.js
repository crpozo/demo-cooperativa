/** Contexto de cada pestaña: agente responsable y herramientas a las que tiene acceso. */
export const TABS = [
  {
    id: 'credito',
    num: '01',
    label: 'Crédito',
    agent: 'Agente de Originación',
    role: 'Lee los documentos del socio, estructura la ficha y prepara el análisis para el analista de crédito.',
    tools: ['Canal WhatsApp', 'OCR Documental', 'Buró de Crédito', 'Motor Scoring', 'Core Bancario', 'Base Normativa SEPS'],
  },
  {
    id: 'cumplimiento',
    num: '02',
    label: 'Cumplimiento',
    agent: 'Agente de Cumplimiento',
    role: 'Investiga alertas transaccionales, redacta borradores de reporte y responde consultas normativas con citas.',
    tools: ['Monitor Transaccional', 'Core Bancario', 'Listas de Control', 'Base Normativa SEPS', 'Redactor ROII'],
  },
  {
    id: 'operacion',
    num: '03',
    label: 'Operación y Gerencia',
    agent: 'Agente de Operaciones',
    role: 'Concilia canales contra el core contable y responde preguntas de gerencia sobre los datos de la cooperativa.',
    tools: ['Core Bancario', 'Switch Banca Móvil', 'SPI · BCE', 'Gestor Documental', 'Data Warehouse'],
  },
  {
    id: 'comercial',
    num: '04',
    label: 'Comercial',
    agent: 'Agente Comercial',
    role: 'Detecta señales de fuga y oportunidad en el comportamiento del socio y redacta la gestión para el asesor.',
    tools: ['Core Bancario', 'Motor de Señales', 'Tarifario Vigente', 'Redactor Comercial'],
  },
]

export const DEMO_NOTE = 'Fragmento ilustrativo del prototipo; validar contra el documento vigente.'
