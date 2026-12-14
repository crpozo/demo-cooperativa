export const LOTE = { fecha: '11 dic 2026', total: 1248, cuadrados: 1246 }

export const ETAPAS_CONC = ['Banca Móvil', 'SPI · BCE', 'Pagarés', 'Excepciones']
export const IMPACTO_CONC = { hoy: '4 horas diarias cruzando reportes en Excel', agentes: '30 segundos y solo 2 casos por decidir' }
export const ETAPAS_TAB = ['Pregunta', 'Filtros', 'Consulta al Core', 'Resumen']
export const IMPACTO_TAB = { hoy: 'Pedir el reporte a Sistemas y esperar 2 días', agentes: 'Respuesta en 10 segundos, con la fuente' }

/** Pestañas internas del Core; `cuadran` es lo que aporta cada una al total del lote. */
export const FUENTES = [
  { id: 'bm', label: 'Banca Móvil', registros: 812, cuadran: 812 },
  { id: 'spi', label: 'SPI · BCE', registros: 371, cuadran: 370 },
  { id: 'pg', label: 'Pagarés', registros: 65, cuadran: 64 },
]

export const REGISTROS = [
  { id: 'BM-88412', tab: 'bm', detalle: 'Transferencia entre cuentas', monto: 120, core: 'Asiento 44-1201' },
  { id: 'BM-88413', tab: 'bm', detalle: 'Pago de servicio básico', monto: 46.3, core: 'Asiento 44-1202' },
  { id: 'BM-88414', tab: 'bm', detalle: 'Recarga electrónica', monto: 10, core: 'Asiento 44-1205' },
  { id: 'BM-88415', tab: 'bm', detalle: 'Pago de tarjeta de crédito', monto: 210, core: 'Asiento 44-1207' },
  { id: 'BM-88416', tab: 'bm', detalle: 'Transferencia entre cuentas', monto: 75.5, core: 'Asiento 44-1208' },
  { id: 'SPI-20311', tab: 'spi', detalle: 'Transferencia enviada · otro banco', monto: 850, core: 'Asiento 44-1203' },
  { id: 'SPI-20312', tab: 'spi', detalle: 'Transferencia recibida · otro banco', monto: 1240, core: 'Asiento 44-1204' },
  { id: 'SPI-L03', tab: 'spi', detalle: 'Comisión interbancaria · lote 03', monto: 42.5, core: 'Sin asiento', excepcion: true },
  { id: 'SPI-20313', tab: 'spi', detalle: 'Transferencia recibida · otro banco', monto: 415.75, core: 'Asiento 44-1206' },
  { id: 'PG-1185', tab: 'pg', detalle: 'MC-2026-1185 · 2 de 2 firmas', monto: 2800, core: 'Desembolso 77-0411' },
  { id: 'PG-1186', tab: 'pg', detalle: 'MC-2026-1186 · 2 de 2 firmas', monto: 3500, core: 'Desembolso 77-0412' },
  { id: 'PG-1187', tab: 'pg', detalle: 'MC-2026-1187 · 1 de 2 firmas', monto: 6000, core: 'Desembolso 77-0413', excepcion: true },
]

export const EXCEPCIONES = {
  'SPI-L03': {
    titulo: 'Comisión interbancaria no contabilizada',
    texto: 'El SPI debitó $42.50 por 17 transferencias enviadas. El core no tiene el asiento.',
    accion: 'Aplicar asiento',
    hecho: 'Asiento aplicado en el core',
  },
  'PG-1187': {
    titulo: 'Pagaré sin firma de garante',
    texto: 'Crédito de $6,000 ya desembolsado. Falta la firma del garante solidario.',
    accion: 'Notificar agencia',
    hecho: 'Agencia Matriz notificada · plazo 48 h',
  },
}

const semanas = ['15 jun', '22 jun', '29 jun', '6 jul', '13 jul', '20 jul', '27 jul', '3 ago', '10 ago', '17 ago', '24 ago', '31 ago', '7 sep', '14 sep', '21 sep', '28 sep', '5 oct', '12 oct', '19 oct', '26 oct', '2 nov', '9 nov', '16 nov', '23 nov', '30 nov', '7 dic']
const mora = [3.8, 3.8, 3.9, 3.9, 3.9, 4.0, 4.0, 3.9, 4.0, 4.0, 4.1, 4.0, 4.1, 4.1, 4.1, 4.2, 4.2, 4.4, 4.5, 4.6, 4.7, 4.9, 5.0, 5.1, 5.2, 5.3]

export const PERIODOS = ['1M', '3M', '6M']
export const PRODUCTOS = [
  { id: 'todos', label: 'Todos' },
  { id: 'micro', label: 'Microcrédito' },
  { id: 'dpf', label: 'Plazo Fijo' },
]

export const METRICAS = [
  {
    id: 'mora',
    nombre: 'Mora >30 días',
    pregunta: 'Evolución de mora >30 días en microcrédito (último trimestre)',
    periodo: '3M',
    producto: 'micro',
    puntos: { '1M': 5, '3M': 13, '6M': 26 },
    chart: {
      tipo: 'linea',
      unidad: '%',
      serie: 'Mora >30 días',
      ref: { valor: 5.0, etiqueta: 'Límite interno 5.0%' },
      datos: semanas.map((x, i) => ({ x, y: mora[i] })),
    },
    kpis: [
      { label: 'Mora >30 días actual', value: '5.30%', note: 'Límite interno 5.00%', tone: 'red' },
      { label: 'Variación trimestral', value: '+1.20 pp', note: 'Desde 4.10% en septiembre' },
      { label: 'Cartera en riesgo', value: '$437,800', note: '212 operaciones' },
      { label: 'En atraso 15–30 días', value: '86', note: '$164,300 por gestionar' },
    ],
    resumen:
      'La mora mayor a 30 días en microcrédito subió de 4.1% a 5.3% en el trimestre y superó el límite interno de 5.0% a mediados de noviembre. Gestionar esta semana las 86 operaciones con 15 a 30 días de atraso ($164,300) evitaría cerrar diciembre cerca de 5.9%.',
  },
  {
    id: 'dpf',
    nombre: 'Captaciones a plazo fijo',
    pregunta: 'Captaciones en depósitos a plazo fijo vs. meta mensual',
    periodo: '6M',
    producto: 'dpf',
    puntos: { '1M': 1, '3M': 3, '6M': 6 },
    chart: {
      tipo: 'columnas',
      unidad: 'K',
      serie: 'Captación mensual',
      ref: { valor: 850, etiqueta: 'Meta mensual $850K' },
      datos: [
        { x: 'Jul', y: 720 }, { x: 'Ago', y: 790 }, { x: 'Sep', y: 845 },
        { x: 'Oct', y: 910 }, { x: 'Nov', y: 880 }, { x: 'Dic (al 11)', y: 310 },
      ],
    },
    kpis: [
      { label: 'Captación noviembre', value: '$880,000', note: '103.5% de la meta', tone: 'green' },
      { label: 'Tasa promedio pagada', value: '6.80%', note: 'Tope del tarifario 7.20%' },
      { label: 'Renovación al vencimiento', value: '78.0%', note: 'Últimos 90 días' },
      { label: 'Vencen en 30 días', value: '$1.20 M', note: '140 certificados' },
    ],
    resumen:
      'Las captaciones a plazo fijo superaron la meta de $850K en octubre y noviembre; diciembre lleva $310K al día 11, por debajo del ritmo necesario. En 30 días vencen 140 certificados por $1.2 M: una campaña de renovación anticipada cerraría el mes sobre la meta sin subir la tasa.',
  },
  {
    id: 'colocacion',
    nombre: 'Saldo de cartera',
    pregunta: 'Distribución de colocación: Micro acumulación, Micro ecológico y Vehicular',
    periodo: null,
    producto: 'todos',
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
      { label: 'Mayor concentración', value: '58.0%', note: 'Micro acumulación simple' },
      { label: 'Crecimiento Micro ecológico', value: '+22.0%', note: 'Trimestral · mora 1.90%', tone: 'green' },
      { label: 'Mora >30 días global', value: '4.10%', note: 'Los 3 productos' },
    ],
    resumen:
      'Micro acumulación simple concentra el 58% de la cartera colocada ($6.84 M). Micro ecológico crece 22% trimestral con mora de 1.9%: trasladarle $400,000 del cupo del próximo trimestre mejora la calidad de cartera y baja la concentración a cerca de 55%.',
  },
]
