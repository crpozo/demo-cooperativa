export const CONCILIACION = {
  fecha: 'Viernes 11 dic 2026',
  total: 1248,
  cuadrados: 1246,
  fuentes: [
    { nombre: 'Banca Móvil', registros: 812 },
    { nombre: 'SPI · Banco Central', registros: 371 },
    { nombre: 'Desembolsos del día', registros: 65 },
  ],
  // Avance acumulado de registros al terminar cada paso del agente.
  avance: [0, 812, 1183, 1248, 1248, 1248, 1248],
  excepciones: [
    {
      id: 'EXC-01',
      tipo: 'Diferencia contable',
      titulo: 'Comisión interbancaria no contabilizada',
      monto: 42.5,
      detalle: 'El SPI debitó $42.50 por comisiones de 17 transferencias enviadas. El core no registra el asiento en la cuenta 4.5 Gastos de operación.',
      evidencia: 'SPI lote 20261211-03 · sin contrapartida en libro diario',
      accion: 'Aplicar ajuste',
      hecho: 'Asiento propuesto enviado a Contabilidad',
      actor: 'Jefe de Operaciones',
    },
    {
      id: 'EXC-02',
      tipo: 'Revisión documental',
      titulo: 'Pagaré de microcrédito sin firma de garante',
      monto: 6000,
      detalle: 'Operación MC-2026-1187 desembolsada por $6,000. El pagaré digitalizado tiene la firma del deudor, pero el espacio del garante está en blanco.',
      evidencia: 'Gestor Documental · pagaré pág. 2 · campo «Garante solidario» vacío',
      accion: 'Notificar',
      hecho: 'Asesor y Jefatura de Crédito notificados',
      actor: 'Jefe de Operaciones',
    },
  ],
}

export const SCRIPT_CONCILIACION = {
  agent: 'Agente de Operaciones',
  title: 'Conciliación diaria · 11 dic 2026',
  hitl: {
    text: 'El agente aísla las excepciones y propone la corrección. Ningún asiento ni notificación se ejecuta sin autorización.',
    signer: 'Jefe de Operaciones',
  },
  steps: [
    { label: 'Cargar transacciones de Banca Móvil', tool: 'Switch Banca Móvil', ms: 800, result: '812 registros' },
    { label: 'Cargar archivo de compensación SPI', tool: 'SPI · BCE', ms: 700, result: '371 registros', cite: { source: 'SPI · lotes 20261211-01 a 04', excerpt: 'Órdenes enviadas: 203 · Órdenes recibidas: 168 · Comisiones debitadas: USD 42.50 · Posición neta: USD −18,420.15' } },
    { label: 'Cargar desembolsos y sus expedientes', tool: 'Gestor Documental', ms: 600, result: '65 expedientes' },
    { label: 'Cruzar contra el libro diario del core', tool: 'Core Bancario', ms: 1300, result: '1,246 cuadran', cite: { source: 'Core · libro diario 11/12/2026', excerpt: 'Regla de cruce: referencia + monto + fecha valor. Coincidencia exacta: 1,231 · Coincidencia por tolerancia de hora: 15 · Sin coincidencia: 2' } },
    { label: 'Analizar diferencia en cuenta SPI', tool: 'Core Bancario', ms: 700, result: '$42.50 sin asiento' },
    { label: 'Revisar firmas en pagarés desembolsados', tool: 'Gestor Documental', ms: 900, result: '1 firma faltante', cite: { source: 'MC-2026-1187 · pagaré.pdf pág. 2', excerpt: 'DEUDOR: firma detectada (confianza 98.7%) · GARANTE SOLIDARIO: sin trazo detectado en el recuadro de firma.' } },
    { label: 'Preparar acciones correctivas', tool: 'Core Bancario', ms: 500, result: '2 propuestas' },
  ],
}

const fuenteDW = (tablas) => ({ source: 'Data Warehouse · tablas consultadas', excerpt: tablas.join(' · ') })

export const CONSULTAS = [
  {
    id: 'mora',
    pregunta: 'Evolución de mora >30 días en microcrédito (último trimestre)',
    claves: ['mora', 'morosidad', 'vencid'],
    titulo: 'La mora mayor a 30 días en microcrédito superó el límite interno en noviembre',
    subtitulo: 'Cartera en mora >30 días sobre cartera total de microcrédito · semanal, sep–dic 2026',
    tablas: ['cartera_microcredito', 'mora_diaria', 'limites_riesgo'],
    chart: {
      tipo: 'linea',
      unidad: '%',
      serie: 'Mora >30 días',
      ref: { valor: 5.0, etiqueta: 'Límite interno 5.0%' },
      datos: [
        { x: '14 sep', y: 4.1 }, { x: '21 sep', y: 4.1 }, { x: '28 sep', y: 4.2 }, { x: '5 oct', y: 4.2 },
        { x: '12 oct', y: 4.4 }, { x: '19 oct', y: 4.5 }, { x: '26 oct', y: 4.6 }, { x: '2 nov', y: 4.7 },
        { x: '9 nov', y: 4.9 }, { x: '16 nov', y: 5.0 }, { x: '23 nov', y: 5.1 }, { x: '30 nov', y: 5.2 },
        { x: '7 dic', y: 5.3 },
      ],
    },
    kpis: [
      { label: 'Mora >30 días actual', value: '5.30%', note: 'Límite interno: 5.00%', tone: 'crimson' },
      { label: 'Variación trimestral', value: '+1.20 pp', note: 'Desde 4.10% en septiembre', tone: 'amber' },
      { label: 'Cartera en riesgo', value: '$437,800', note: '212 operaciones' },
    ],
    recomendacion: {
      titulo: 'Activar cobranza preventiva en 86 operaciones',
      texto: 'El 61% del deterioro viene de Micro acumulación simple del sector comercio, originado entre enero y marzo. Hay 86 operaciones con 15 a 30 días de atraso por $164,300: gestionarlas esta semana evitaría que la mora llegue a 5.9% al cierre de diciembre.',
    },
  },
  {
    id: 'dpf',
    pregunta: 'Captaciones en depósitos a plazo fijo vs. meta mensual',
    claves: ['captaci', 'plazo', 'dpf', 'meta', 'depósito', 'deposito'],
    titulo: 'Las captaciones a plazo fijo superaron la meta en octubre y noviembre',
    subtitulo: 'Captación mensual en depósitos a plazo fijo · miles de USD, jul–dic 2026 (diciembre al día 11)',
    tablas: ['captaciones_dpf', 'metas_comerciales', 'vencimientos_dpf'],
    chart: {
      tipo: 'columnas',
      unidad: 'K',
      serie: 'Captación DPF',
      ref: { valor: 850, etiqueta: 'Meta mensual $850K' },
      datos: [
        { x: 'Jul', y: 720 }, { x: 'Ago', y: 790 }, { x: 'Sep', y: 845 },
        { x: 'Oct', y: 910 }, { x: 'Nov', y: 880 }, { x: 'Dic*', y: 310 },
      ],
    },
    kpis: [
      { label: 'Captación noviembre', value: '$880,000', note: '103.5% de la meta', tone: 'emerald' },
      { label: 'Tasa promedio pagada', value: '6.80%', note: 'Tope del tarifario: 7.20%' },
      { label: 'Renovación al vencimiento', value: '78.0%', note: 'Últimos 90 días' },
    ],
    recomendacion: {
      titulo: 'Anticipar la renovación de $1.2 M que vencen en 30 días',
      texto: 'Diciembre lleva $310,000 al día 11, por debajo del ritmo necesario. En los próximos 30 días vencen 140 certificados por $1.2 M: una campaña de renovación anticipada a esos socios cerraría el mes sobre la meta sin subir la tasa.',
    },
  },
  {
    id: 'colocacion',
    pregunta: 'Distribución de colocación: Micro acumulación, Micro ecológico y Vehicular',
    claves: ['distribu', 'colocaci', 'ecol', 'vehicular', 'cartera'],
    titulo: 'Micro acumulación simple concentra el 58% de la cartera colocada',
    subtitulo: 'Saldo de cartera por producto · millones de USD, al 11 dic 2026',
    tablas: ['cartera_por_producto', 'desembolsos_2026', 'mora_diaria'],
    chart: {
      tipo: 'barras',
      unidad: 'M',
      serie: 'Saldo de cartera',
      datos: [
        { x: 'Micro acumulación simple', y: 6.84 },
        { x: 'Crédito vehicular', y: 3.54 },
        { x: 'Micro ecológico', y: 1.42 },
      ],
    },
    kpis: [
      { label: 'Cartera en los 3 productos', value: '$11.80 M', note: '2,940 operaciones' },
      { label: 'Mayor concentración', value: '58.0%', note: 'Micro acumulación simple', tone: 'amber' },
      { label: 'Crecimiento Micro ecológico', value: '+22.0%', note: 'Trimestral · mora 1.90%', tone: 'emerald' },
    ],
    recomendacion: {
      titulo: 'Reorientar cupo de colocación hacia Micro ecológico',
      texto: 'Micro ecológico crece 22% trimestral con mora de 1.9%, frente a 5.3% en Micro acumulación simple. Trasladar $400,000 del cupo del primer trimestre mejora la calidad de cartera y reduce la concentración a cerca de 55%.',
    },
  },
]

export const scriptConsulta = (c) => ({
  agent: 'Agente de Analítica Gerencial',
  title: `Consulta: ${c.pregunta}`,
  hitl: {
    text: 'El agente presenta datos y una recomendación. La decisión de negocio y su ejecución corresponden a Gerencia.',
    signer: 'Gerencia General',
  },
  steps: [
    { label: 'Interpretar la pregunta en lenguaje natural', tool: 'Data Warehouse', ms: 500, result: 'Métrica y periodo' },
    { label: 'Identificar tablas y generar consulta', tool: 'Data Warehouse', ms: 700, result: `${c.tablas.length} tablas`, cite: fuenteDW(c.tablas) },
    { label: 'Ejecutar consulta en modo solo lectura', tool: 'Data Warehouse', ms: 1000, result: `${c.chart.datos.length} filas` },
    { label: 'Validar totales contra el balance del core', tool: 'Core Bancario', ms: 600, result: 'Cuadra' },
    { label: 'Elegir visualización y redactar hallazgo', tool: 'Data Warehouse', ms: 600, result: '3 KPI · 1 recomendación' },
  ],
})
