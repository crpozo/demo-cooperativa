/**
 * Tasas y condiciones de referencia: ÚNICA fuente de cifras de la Tienda financiera.
 * Tomadas del tarifario público de la Cooperativa (vigencia desde noviembre de 2026).
 * Son valores fechados: ninguna pantalla debe presentarlos como garantizados.
 */
export const VIGENCIA = {
  periodo: 'noviembre de 2026',
  documento: 'Tarifario de la Cooperativa Politécnica',
  url: 'https://www.coacpolitecnica.fin.ec/TransparencyAssets/Tarifario.pdf',
  sitio: 'https://www.coacpolitecnica.fin.ec',
}

/** Créditos: tasa nominal y efectiva anual (%), tasa fija. */
export const TASAS_CREDITO = {
  'consumo-general': { nominal: 14.9, efectiva: 16.67 },
  pc: { nominal: 13.8, efectiva: 15.03 },
  emergente: { nominal: 13.8, efectiva: 15.03 },
  quirografario: { nominal: 13.8, efectiva: 15.03 },
  credicoop: { nominal: 13.8, efectiva: 15.03 },
  vehicular: { nominal: 11.5, efectiva: 12.39 },
  inmobiliario: { nominal: 9.65, efectiva: 10.3 },
  'micro-minorista': { nominal: 19.6, efectiva: 21.94 },
  'micro-simple': { nominal: 19.6, efectiva: 21.94 },
  'micro-ampliada': { nominal: 19.6, efectiva: 21.94 },
  ecologico: { nominal: 11.0, efectiva: 11.82 },
  'vehicular-productivo': { nominal: 14.5, efectiva: 15.84 },
}
/** Back to Back: puntos porcentuales sobre la tasa del depósito a plazo fijo que lo respalda. */
export const BACK_TO_BACK_MARGEN = 4

/** Ahorro a la vista: tasa anual según el saldo. */
export const VISTA = [
  { hasta: 1000, tasa: 0.3 },
  { hasta: 5000, tasa: 0.75 },
  { hasta: 10000, tasa: 1.0 },
  { hasta: 20000, tasa: 1.25 },
  { hasta: Infinity, tasa: 1.7 },
]

/** Ahorros programados: tasa anual (%), plazo mínimo en meses, apertura y aporte mínimo mensual (USD). */
export const AHORROS = {
  buhito: { tasa: 3.0, plazo: null, apertura: 5, aporte: null },
  ideal: { tasa: 2.5, plazo: 12, apertura: 1, aporte: 10 },
  navidad: { tasa: 6.0, plazo: 11, apertura: 50, aporte: 10 },
  escolar: { tasa: 6.0, plazo: 11, apertura: 50, aporte: 10 },
  ejecutivo: { tasa: 6.5, plazo: 12, apertura: 50, aporte: 38.33 },
  inteligente: { tasa: 7.0, plazo: 12, apertura: 50, aporte: 100 },
  gold: { tasa: 7.25, plazo: 12, apertura: 250, aporte: 100 },
  jubilacion: { tasa: 7.5, plazo: 24, apertura: 50, aporte: 25 },
}
/** Otras modalidades del tarifario: solo tienen tasa publicada. */
export const TASA_OTROS_AHORROS = 1.0

/** Depósito a plazo fijo: tasa anual (%) por monto y plazo en días (igual o mayor). */
export const DPF = {
  minimo: 100,
  plazoMinimo: 31,
  plazos: [31, 61, 91, 121, 181, 361],
  bandas: [
    { desde: 100, hasta: 1000, tasas: [2.94, 3.19, 3.87, 4.36, 4.69, 5.07] },
    { desde: 1001, hasta: 5000, tasas: [3.07, 3.32, 3.94, 4.48, 4.82, 5.19] },
    { desde: 5001, hasta: 10000, tasas: [3.19, 3.44, 4.07, 4.61, 4.94, 5.44] },
    { desde: 10001, hasta: 15000, tasas: [3.32, 3.57, 4.19, 4.73, 5.07, 5.57] },
    { desde: 15001, hasta: 35000, tasas: [3.44, 3.64, 4.44, 4.86, 5.19, 5.69] },
    { desde: 35001, hasta: 55000, tasas: [3.57, 3.72, 4.57, 4.98, 5.32, 5.82] },
    { desde: 55000.01, hasta: Infinity, tasas: [3.69, 3.79, 4.69, 5.23, 5.44, 6.4] },
  ],
}

/** Servicios complementarios publicados en el tarifario. */
export const AYUDAS = {
  costoMensual: 6,
  condicion: 'Para socios activos que hayan aportado puntualmente durante al menos un año ininterrumpido.',
  montos: { nacimiento: 1000, 'fallecimiento-socio': 2000, 'fallecimiento-conyuge': 1000, 'fallecimiento-padres': 1000 },
}
export const DESGRAVAMEN_POR_MIL = 0.73
export const PLAN_VITAL = { 1: 7000, 2: 12000, 3: 15000 }
export const SEGURO_VIDA = [
  [5000, 3.78],
  [10000, 7.49],
  [12000, 8.96],
  [15000, 8.93],
  [20000, 14.92],
  [30000, 17.49],
  [50000, 28.9],
]

/** Lo que el sitio web publica de forma general para sus créditos (no por modalidad). */
export const CREDITO_GENERAL_WEB = 'El sitio de la Cooperativa publica créditos de hasta $75.000 y plazos de hasta 96 meses; aplican condiciones.'
