/**
 * Las seis experiencias principales de la demostración, en el orden de la presentación guiada.
 * `tab`/`sub` indican el módulo que abren; `demo` es el id del agente que la barra de presentación controla.
 */
export const EXPERIENCIAS = [
  { id: 'credito', tab: 'credito', demo: 'credito', titulo: 'Solicitud de crédito', problema: 'Preparar una solicitud exige leer documentos, comparar datos y digitar el expediente a mano.', duracion: '3 a 4 min', accion: 'Ver la solicitud' },
  { id: 'atencion', tab: 'cobranza', sub: 'voz', demo: 'cobranza-voz', titulo: 'Atención al socio', problema: 'El socio envía una nota de voz y hoy espera horas a que alguien la escuche y responda.', duracion: '1 min', accion: 'Ver la atención' },
  { id: 'llamada', tab: 'llamada', demo: null, titulo: 'Llamada en vivo', problema: 'Las llamadas de cobranza dependen de la disponibilidad y el tono de cada gestor.', duracion: '2 min', accion: 'Hacer la llamada' },
  { id: 'estafas', tab: 'escudo', demo: 'escudo', titulo: 'Prevención de estafas', problema: 'El socio reclama al día siguiente, cuando el dinero ya salió de su cuenta.', duracion: '1 min', accion: 'Ver el caso' },
  { id: 'gerencial', tab: 'operacion', sub: 'tablero', demo: 'operacion-tablero', titulo: 'Inteligencia gerencial', problema: 'La gerencia espera días por un reporte que alguien arma en Excel.', duracion: '1 min', accion: 'Hacer una pregunta' },
  { id: 'cobranza', tab: 'cobranza', sub: 'preventiva', demo: 'cobranza-preventiva', titulo: 'Cobranza y seguimiento', problema: 'La primera llamada llega al día 30, cuando la deuda ya es difícil de recuperar.', duracion: '1 min', accion: 'Ver el acuerdo' },
]

/** Módulos adicionales, accesibles desde la navegación secundaria. */
export const OTROS = [
  { tab: 'centro', label: 'Centro de operaciones' },
  { tab: 'impacto', label: 'Impacto en la cooperativa' },
  { tab: 'agencias', label: 'Directorio de socios' },
  { tab: 'cumplimiento', label: 'Cumplimiento' },
  { tab: 'operacion', sub: 'conciliacion', label: 'Conciliación diaria' },
  { tab: 'comercial', label: 'Comercial' },
  { tab: 'campo', sub: 'visita', label: 'Visita de campo' },
  { tab: 'campo', sub: 'indicadores', label: 'Indicadores financieros' },
]
