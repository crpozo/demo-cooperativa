export const LOTE = { fecha: '11 dic 2026', total: 1248, cuadrados: 1246 }

export const REGISTROS = [
  { id: 'BM-88412', origen: 'Banca Móvil', detalle: 'Transferencia entre cuentas', monto: 120, core: 'Asiento 44-1201' },
  { id: 'BM-88413', origen: 'Banca Móvil', detalle: 'Pago de servicio básico', monto: 46.3, core: 'Asiento 44-1202' },
  { id: 'SPI-20311', origen: 'SPI', detalle: 'Transferencia enviada · otro banco', monto: 850, core: 'Asiento 44-1203' },
  { id: 'SPI-20312', origen: 'SPI', detalle: 'Transferencia recibida · otro banco', monto: 1240, core: 'Asiento 44-1204' },
  {
    id: 'SPI-L03',
    origen: 'SPI',
    detalle: 'Comisión interbancaria · lote 03',
    monto: 42.5,
    core: 'Sin asiento',
    excepcion: {
      titulo: 'Comisión interbancaria no contabilizada',
      texto: 'El SPI debitó $42.50 por 17 transferencias enviadas. El core no registra el asiento en Gastos de operación.',
      propuesta: 'Asiento propuesto: Debe 4.5 Gastos de operación $42.50 · Haber 1.1 Fondos disponibles BCE $42.50',
      accion: 'Aplicar asiento',
      hecho: 'Asiento aplicado en el core',
    },
  },
  { id: 'BM-88414', origen: 'Banca Móvil', detalle: 'Recarga electrónica', monto: 10, core: 'Asiento 44-1205' },
  { id: 'PG-1186', origen: 'Pagaré', detalle: 'Microcrédito MC-2026-1186 · 2 de 2 firmas', monto: 3500, core: 'Desembolso 77-0412' },
  {
    id: 'PG-1187',
    origen: 'Pagaré',
    detalle: 'Microcrédito MC-2026-1187 · 1 de 2 firmas',
    monto: 6000,
    core: 'Desembolso 77-0413',
    excepcion: {
      titulo: 'Pagaré sin firma de garante',
      texto: 'El pagaré digitalizado tiene la firma del deudor, pero el recuadro del garante solidario está en blanco. El crédito ya fue desembolsado.',
      propuesta: 'Notificación propuesta: pedir a la agencia que regularice la firma del garante en 48 horas.',
      accion: 'Notificar agencia',
      hecho: 'Agencia Matriz notificada',
    },
  },
  { id: 'SPI-20313', origen: 'SPI', detalle: 'Transferencia recibida · otro banco', monto: 415.75, core: 'Asiento 44-1206' },
  { id: 'BM-88415', origen: 'Banca Móvil', detalle: 'Pago de tarjeta de crédito', monto: 210, core: 'Asiento 44-1207' },
]

const semanas = ['15 jun', '22 jun', '29 jun', '6 jul', '13 jul', '20 jul', '27 jul', '3 ago', '10 ago', '17 ago', '24 ago', '31 ago', '7 sep', '14 sep', '21 sep', '28 sep', '5 oct', '12 oct', '19 oct', '26 oct', '2 nov', '9 nov', '16 nov', '23 nov', '30 nov', '7 dic']
const mora = [3.8, 3.8, 3.9, 3.9, 3.9, 4.0, 4.0, 3.9, 4.0, 4.0, 4.1, 4.0, 4.1, 4.1, 4.1, 4.2, 4.2, 4.4, 4.5, 4.6, 4.7, 4.9, 5.0, 5.1, 5.2, 5.3]

export const PERIODOS = ['1M', '3M', '6M']
export const AGENCIAS = 'Todas las agencias'

export const METRICAS = [
  {
    id: 'mora',
    nombre: 'Mora >30 días',
    pregunta: 'Evolución de mora >30 días en microcrédito (último trimestre)',
    periodo: '3M',
    producto: 'Microcrédito',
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
    ],
    resumen:
      'La mora mayor a 30 días en microcrédito subió de 4.1% a 5.3% en el trimestre y superó el límite interno de 5.0% a mediados de noviembre. Gestionar esta semana las 86 operaciones con 15 a 30 días de atraso ($164,300) evitaría cerrar diciembre cerca de 5.9%.',
  },
  {
    id: 'dpf',
    nombre: 'Captaciones a plazo fijo',
    pregunta: 'Captaciones en depósitos a plazo fijo vs. meta mensual',
    periodo: '6M',
    producto: 'Plazo fijo',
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
    ],
    resumen:
      'Las captaciones a plazo fijo superaron la meta de $850K en octubre y noviembre; diciembre lleva $310K al día 11, por debajo del ritmo necesario. En 30 días vencen 140 certificados por $1.2 M: una campaña de renovación anticipada cerraría el mes sobre la meta sin subir la tasa.',
  },
  {
    id: 'colocacion',
    nombre: 'Colocación por producto',
    pregunta: 'Distribución de colocación: Micro acumulación, Micro ecológico y Vehicular',
    periodo: null,
    producto: '3 productos',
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
    ],
    resumen:
      'Micro acumulación simple concentra el 58% de la cartera colocada ($6.84 M). Micro ecológico crece 22% trimestral con mora de 1.9%: trasladarle $400,000 del cupo del próximo trimestre mejora la calidad de cartera y baja la concentración a cerca de 55%.',
  },
]
