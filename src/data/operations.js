export const LOTE = { fecha: '11 dic 2026', total: 1248, cuadrados: 1246 }

export const ETAPAS_CONC = ['Banca Móvil', 'SPI · BCE', 'Pagarés', 'Excepciones']
export const IMPACTO_CONC = { hoy: '4 horas diarias cruzando reportes en Excel', agentes: '30 segundos y solo 2 casos por decidir' }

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
    accion: 'Notificar a crédito',
    hecho: 'Jefatura de Crédito notificada · plazo 48 h',
  },
}
