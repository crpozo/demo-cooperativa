export const VISTAS = [
  { id: 'visita', label: 'Visita de campo' },
  { id: 'indicadores', label: 'Indicadores financieros' },
]

export const VISITA = {
  etapas: ['Nota de voz', 'Fotos del negocio', 'Ficha en el Core', 'Flujo de caja'],
  impacto: { hoy: '2 horas digitando la visita al volver a la oficina', agentes: 'Ficha lista antes de salir del local' },
  voz: 'Visité la papelería en La Floresta, local propio, inventario visible de unos $6,500, atiende 2 empleados, ventas diarias promedio $140',
  ficha: [
    { id: 'negocio', label: 'Negocio', valor: 'Papelería El Politécnico', fuente: 'Foto · rótulo', ancho: 2 },
    { id: 'ubicacion', label: 'Ubicación y tenencia', valor: 'La Floresta · local propio', fuente: 'Voz + GPS', ancho: 2 },
    { id: 'inventario', label: 'Inventario', valor: '$6,500', fuente: 'Voz + foto', mono: true },
    { id: 'empleados', label: 'Empleados', valor: '2', fuente: 'Voz', mono: true },
    { id: 'ventas', label: 'Ventas diarias', valor: '$140', fuente: 'Voz', mono: true },
  ],
  flujo: [
    { k: 'Ventas mensuales (26 días)', v: '$3,640' },
    { k: 'Costo de mercadería (45%)', v: '−$1,638' },
    { k: 'Sueldos y gastos', v: '−$917' },
    { k: 'Flujo neto estimado', v: '$1,085', total: true },
  ],
}

/** Indicadores financieros (valores simulados). `serie`: últimos 6 meses, el último es el valor actual. */
export const INDICADORES = {
  corte: '30 nov 2026',
  meses: ['Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov'],
  colocacion: { monto: 1284500, meta: 1400000, operaciones: 312, serie: [1050000, 1120000, 1095000, 1210000, 1245000, 1284500] },
  lista: [
    { id: 'mora', label: 'Mora', detalle: 'Cartera en riesgo sobre cartera total', valor: 4.62, serie: [5.1, 4.98, 4.91, 4.8, 4.71, 4.62], ref: 'Límite interno 5.00%', menorEsMejor: true, limite: 5 },
    { id: 'retencion', label: 'Retención', detalle: 'Socios activos que se mantienen en 12 meses', valor: 93.4, d: 1, serie: [92.1, 92.4, 92.6, 93.0, 93.1, 93.4], ref: 'Meta 92.0%', limite: 92 },
    { id: 'solvencia', label: 'Suficiencia patrimonial', detalle: 'Solvencia: patrimonio técnico sobre activos ponderados por riesgo', valor: 17.85, serie: [17.2, 17.35, 17.4, 17.6, 17.7, 17.85], ref: 'Mínimo 9.00%', limite: 9 },
    { id: 'liquidez', label: 'Liquidez', detalle: 'Fondos disponibles sobre depósitos de corto plazo', valor: 24.3, serie: [22.8, 23.1, 23.9, 23.6, 24.0, 24.3], ref: 'Meta 20.00%', limite: 20 },
    { id: 'cobertura', label: 'Cobertura de provisiones', detalle: 'Provisiones sobre cartera improductiva', valor: 128.6, d: 1, serie: [118.2, 120.5, 122.0, 124.8, 126.9, 128.6], ref: 'Mínimo 100.0%', limite: 100 },
    { id: 'rentabilidad', label: 'Rentabilidad', detalle: 'ROE: resultado del ejercicio sobre patrimonio promedio', valor: 6.84, serie: [6.1, 6.25, 6.4, 6.55, 6.7, 6.84], ref: 'Meta 6.00%', limite: 6 },
  ],
}
