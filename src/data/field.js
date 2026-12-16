export const VISTAS = [
  { id: 'visita', label: 'Visita de campo' },
  { id: 'indicadores', label: 'Indicadores financieros' },
]

export const VISITA = {
  etapas: ['Nota de voz', 'Fotos del negocio', 'Ficha en el sistema', 'Cuentas del negocio'],
  impacto: { hoy: '2 horas digitando la visita al volver a la oficina', agentes: 'Ficha lista antes de salir del local' },
  voz: 'Visité la papelería en La Floresta, local propio, inventario visible de unos $6,500, tiene 2 empleados, ventas diarias promedio $140',
  /**
   * Fotos del oficial. `src` es relativo a `public/`; `caja` es la zona de la foto
   * que el agente resalta (en % de la imagen: ajustar si se cambia la fotografía).
   */
  fotos: [
    {
      id: 'rotulo',
      src: 'campo/fachada.jpg',
      alt: 'Fachada de la papelería',
      titulo: 'Foto 1 · Fachada del negocio',
      hora: '11/12/2026 10:10',
      mirando: 'Mirando la foto de la fachada: ¿existe el negocio y cómo se llama?',
      etiqueta: 'Rótulo leído',
      caja: { left: '19.5%', top: '10%', width: '72%', height: '15.5%' },
      hallazgos: ['El rótulo dice «Papelería», como dictó el oficial', 'El local está abierto y atendiendo'],
    },
    {
      id: 'inventario',
      src: 'campo/interior.jpg',
      alt: 'Interior de la papelería con estantes llenos de mercadería',
      titulo: 'Foto 2 · Interior e inventario',
      hora: '11/12/2026 10:11',
      mirando: 'Mirando la foto del interior: ¿hay mercadería como dijo el oficial?',
      etiqueta: 'Mercadería en estantes',
      caja: { left: '3%', top: '11%', width: '94%', height: '57%' },
      hallazgos: ['Estantes llenos de útiles y papelería', 'Coincide con los $6,500 de inventario que dictó el oficial'],
    },
  ],
  ficha: [
    { id: 'negocio', label: 'Negocio', valor: 'Papelería', fuente: 'Sale de la voz y la foto del rótulo', ancho: 2 },
    { id: 'ubicacion', label: 'Ubicación y tenencia', valor: 'La Floresta · local propio', fuente: 'Sale de la nota de voz y del GPS', ancho: 2 },
    { id: 'inventario', label: 'Inventario', valor: '$6,500', fuente: 'Sale de la voz y la foto', mono: true },
    { id: 'empleados', label: 'Empleados', valor: '2', fuente: 'Sale de la nota de voz', mono: true },
    { id: 'ventas', label: 'Ventas diarias', valor: '$140', fuente: 'Sale de la nota de voz', mono: true },
  ],
  flujo: [
    { k: 'Ventas del mes (26 días)', v: '$3,640', nota: 'Ventas del mes: $140 diarios por 26 días de atención son $3,640.' },
    { k: 'Costo de la mercadería (45%)', v: '−$1,638', nota: 'Resta lo que cuesta reponer la mercadería vendida: $1,638.' },
    { k: 'Sueldos y gastos', v: '−$917', nota: 'Resta los sueldos de los 2 empleados y los gastos del local: $917.' },
    { k: 'Margen estimado del mes', v: '$1,085', valor: 1085, total: true, nota: 'Al negocio le quedarían unos $1,085 al mes. Es una estimación de la visita, no un ingreso verificado.' },
  ],
}

/** Indicadores financieros (valores simulados). `serie`: últimos 6 meses, el último es el valor actual. */
export const INDICADORES = {
  corte: '30 nov 2026',
  meses: ['Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov'],
  colocacion: { monto: 1284500, meta: 1400000, operaciones: 312, serie: [1050000, 1120000, 1095000, 1210000, 1245000, 1284500] },
  lista: [
    { id: 'mora', label: 'Mora', detalle: 'Cartera vencida sobre cartera total', valor: 4.33, serie: [3.91, 4.0, 4.08, 4.16, 4.25, 4.33], ref: 'Límite interno 5.00%', menorEsMejor: true, limite: 5 },
    { id: 'retencion', label: 'Retención', detalle: 'Socios activos que se mantienen en 12 meses', valor: 93.4, d: 1, serie: [92.1, 92.4, 92.6, 93.0, 93.1, 93.4], ref: 'Meta 92.0%', limite: 92 },
    { id: 'solvencia', label: 'Suficiencia patrimonial', detalle: 'Solvencia: patrimonio técnico sobre activos ponderados por riesgo', valor: 17.85, serie: [17.2, 17.35, 17.4, 17.6, 17.7, 17.85], ref: 'Mínimo 9.00%', limite: 9 },
    { id: 'liquidez', label: 'Liquidez', detalle: 'Fondos disponibles sobre depósitos de corto plazo', valor: 24.3, serie: [22.8, 23.1, 23.9, 23.6, 24.0, 24.3], ref: 'Meta 20.00%', limite: 20 },
    { id: 'cobertura', label: 'Cobertura de provisiones', detalle: 'Provisiones sobre cartera improductiva', valor: 128.6, d: 1, serie: [118.2, 120.5, 122.0, 124.8, 126.9, 128.6], ref: 'Mínimo 100.0%', limite: 100 },
    { id: 'rentabilidad', label: 'Rentabilidad', detalle: 'ROE: resultado del ejercicio sobre patrimonio promedio', valor: 6.84, serie: [6.1, 6.25, 6.4, 6.55, 6.7, 6.84], ref: 'Meta 6.00%', limite: 6 },
  ],
}
