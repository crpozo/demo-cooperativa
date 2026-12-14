export const VISTAS = [
  { id: 'visita', label: 'Visita de campo' },
  { id: 'comite', label: 'Comité y actas SEPS' },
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

export const COMITE = {
  etapas: ['5 solicitudes', 'Garantías', 'Concentración', 'Acta SEPS'],
  impacto: { hoy: 'Acta redactada a mano 2 días después del comité', agentes: 'Borrador listo al cerrar la sesión' },
  sesion: '048-2026',
  solicitudes: [
    { id: 'SOL-4817', socio: 'Carlos Mendoza', sector: 'Comercio', monto: 4500, garantia: 'Garante solidario', propuesta: 'Aprobar' },
    { id: 'SOL-4822', socio: 'Ana Lucía Toapanta', sector: 'Comercio', monto: 12000, garantia: 'Prendaria', propuesta: 'Aprobar' },
    { id: 'SOL-4825', socio: 'Segundo Chicaiza', sector: 'Transporte', monto: 15000, garantia: 'Prendaria', propuesta: 'Aprobar' },
    { id: 'SOL-4829', socio: 'Mariana Cevallos', sector: 'Comercio', monto: 9000, garantia: 'Garante solidario', propuesta: 'Con observación', alerta: true },
    { id: 'SOL-4831', socio: 'Diego Yánez', sector: 'Servicios', monto: 8000, garantia: 'Garante solidario', propuesta: 'Aprobar' },
  ],
  garantias: [
    { tipo: 'Garante solidario', n: 3, monto: 21500 },
    { tipo: 'Prendaria', n: 2, monto: 27000 },
  ],
  concentracion: { sector: 'Comercio', pct: 52.6, limite: 50, monto: 25500 },
  observacion:
    'El sector comercio concentra el 52.6% del monto de la sesión (USD 25,500), sobre el límite interno de 50%. Se propone aprobar SOL-4829 con la observación de registrar la excepción y dar seguimiento trimestral.',
  citas: ['Normativa SEPS Seg. 2 Art. 18', 'Manual de Crédito Sec. 3.4', 'Política de concentración Sec. 2.3'],
}
