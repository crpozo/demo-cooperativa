import { Calculator, CalendarClock, FileSearch, MessagesSquare, ServerCog, ShieldCheck, UserRound, Workflow } from 'lucide-react'

/** Roles de agentes especializados. `persona` es el humano que decide al final. */
export const AGENTES = {
  coordinador: { nombre: 'Agente coordinador', icon: Workflow },
  atencion: { nombre: 'Agente de atención', icon: MessagesSquare },
  documental: { nombre: 'Agente documental', icon: FileSearch },
  financiero: { nombre: 'Agente financiero', icon: Calculator },
  cumplimiento: { nombre: 'Agente de cumplimiento', icon: ShieldCheck },
  operaciones: { nombre: 'Agente de operaciones', icon: ServerCog },
  seguimiento: { nombre: 'Agente de seguimiento', icon: CalendarClock },
  persona: { nombre: 'Persona', icon: UserRound },
}

export const ESTADOS = {
  espera: 'En espera',
  trabajando: 'Trabajando',
  recibido: 'Información recibida',
  completado: 'Completado',
  atencion: 'Requiere atención',
  aprobacion: 'Esperando aprobación',
}

/**
 * Flujo de agentes de cada demo, una entrada por etapa de su coreografía (mismo orden que `stages`).
 *  - agentes: quién trabaja en la etapa; más de uno = trabajan en paralelo. `cursor`: a quién pertenece el cursor.
 *  - recibe / hace / usa / resultado: lo que se explica en la vista ejecutiva.
 *  - alerta: la etapa termina con un hallazgo que requiere atención.
 *  - interviene: la etapa espera a una persona (por ejemplo, la respuesta del socio).
 *  - continuo: el agente sigue trabajando mientras dure el flujo (una llamada).
 *  - herramienta / fuente: llamada simulada y origen de datos de la vista técnica.
 * `persona`: quién aprueba al final; `vivo`: el flujo usa una integración real, no una simulación.
 * Para sumar un módulo nuevo basta añadir aquí su flujo con el id de su `useAgent`.
 */
export const FLUJOS = {
  credito: {
    pide: 'Solicitud de crédito vehicular',
    persona: 'Asesor de crédito',
    etapas: [
      { agentes: ['atencion'], recibe: 'Los mensajes de Carlos por WhatsApp', hace: 'El agente de atención está leyendo la conversación y anotando lo que pide Carlos.', usa: 'WhatsApp', resultado: 'Solicitud identificada: $10,000 a 48 meses para una furgoneta de $14,500, con cinco documentos.', herramienta: 'whatsapp.leer_conversacion', fuente: 'WhatsApp Business' },
      { agentes: ['documental', 'cumplimiento'], recibe: 'Los cinco documentos que envió Carlos', hace: 'El agente documental está leyendo los documentos; el de cumplimiento verifica la autorización de datos.', usa: 'Cédula, planilla de luz, estado de cuenta, RUC, contrato y proforma', resultado: 'Quince datos leídos de seis documentos y copiados al formulario, cada uno con su origen.', herramienta: 'documentos.extraer_datos', fuente: 'Documentos del socio' },
      { agentes: ['cumplimiento'], recibe: 'Los datos leídos y la conversación', hace: 'El agente de cumplimiento está comparando los datos entre documentos.', usa: 'Cédula, planilla, estado de cuenta y conversación', resultado: 'Dos diferencias que requieren confirmación: el domicilio y los ingresos.', alerta: true, herramienta: 'cumplimiento.comparar_fuentes', fuente: 'Documentos y conversación' },
      { agentes: ['financiero'], recibe: 'Los movimientos de la cuenta y las diferencias encontradas', hace: 'El agente financiero está analizando seis meses de movimientos, calculando la cuota y armando el detalle de la deuda.', usa: 'Movimientos de la cuenta ••2231', resultado: 'Cuota estimada de $260.89, el 24% de los depósitos promedio, y detalle de la deuda enviado a Carlos. Análisis ilustrativo, sin decisión.', herramienta: 'analisis.capacidad_de_pago', fuente: 'Movimientos de la cuenta' },
      { agentes: ['operaciones'], recibe: 'Los datos, el análisis y las observaciones', hace: 'El agente de operaciones está preparando el expediente en el sistema de la Cooperativa.', usa: 'Sistema de la Cooperativa', resultado: 'Expediente completo, con documentos adjuntos y observaciones.', herramienta: 'core.preparar_expediente', fuente: 'Sistema de la Cooperativa' },
      { agentes: ['seguimiento'], recibe: 'El expediente y el registro de acciones', hace: 'El agente de seguimiento está resumiendo el caso y sus pendientes para el asesor.', usa: 'Expediente y registro de acciones', resultado: 'Caso listo para la revisión del asesor.', herramienta: 'seguimiento.resumir_caso', fuente: 'Expediente' },
    ],
  },
  cumplimiento: {
    pide: 'Alerta sobre la cuenta de Rosa',
    persona: 'Oficial de Cumplimiento',
    etapas: [
      { agentes: ['operaciones'], recibe: 'La alerta de la cuenta ••4471', hace: 'El agente de operaciones está revisando los movimientos de la cuenta.', usa: 'Movimientos de la cuenta', resultado: 'Movimientos de la cuenta revisados.', herramienta: 'core.listar_movimientos', fuente: 'Sistema de la Cooperativa' },
      { agentes: ['cumplimiento'], recibe: 'Los movimientos de la cuenta', hace: 'El agente de cumplimiento está buscando depósitos partidos en montos pequeños.', usa: 'Reglas de prevención de lavado', resultado: 'Seis depósitos iguales de $1,850 en menos de dos días.', alerta: true, herramienta: 'uafe.detectar_fraccionamiento', fuente: 'Movimientos de la cuenta' },
      { agentes: ['cumplimiento', 'financiero'], recibe: 'Los seis depósitos sospechosos', hace: 'Dos agentes comparan los depósitos con el perfil de la socia y con sus ingresos habituales.', usa: 'Perfil de la socia y agencias', resultado: 'El total equivale a 7.9 veces su movimiento mensual, en cuatro ventanillas.', alerta: true, herramienta: 'socios.comparar_perfil', fuente: 'Ficha de la socia · agencias y horarios' },
      { agentes: ['documental'], recibe: 'El análisis y la evidencia', hace: 'El agente documental está redactando el borrador del reporte.', usa: 'Formato de reporte a la UAFE', resultado: 'Borrador del reporte listo para firma de la Oficial.', herramienta: 'documentos.redactar_reporte', fuente: 'Formato ROII' },
    ],
  },
  'operacion-conciliacion': {
    pide: 'Cierre del día',
    persona: 'Jefe de Operaciones',
    etapas: [
      { agentes: ['operaciones'], recibe: 'Los registros de Banca Móvil del día', hace: 'El agente de operaciones está cruzando Banca Móvil con la contabilidad.', usa: 'Banca Móvil y contabilidad', resultado: 'Banca Móvil cuadrada.', herramienta: 'conciliacion.cruzar', fuente: 'Banca Móvil · core contable' },
      { agentes: ['operaciones'], recibe: 'Las transferencias interbancarias del día', hace: 'El agente de operaciones está cruzando las transferencias interbancarias.', usa: 'Sistema de pagos del Banco Central', resultado: 'Una comisión sin contabilizar.', alerta: true, herramienta: 'conciliacion.cruzar', fuente: 'SPI · BCE · core contable' },
      { agentes: ['documental'], recibe: 'Los pagarés de los créditos desembolsados', hace: 'El agente documental está revisando las firmas de los pagarés.', usa: 'Pagarés digitalizados', resultado: 'Un pagaré sin firma del garante.', alerta: true, herramienta: 'documentos.verificar_firmas', fuente: 'Archivo de pagarés' },
      { agentes: ['financiero'], recibe: 'Las dos excepciones encontradas', hace: 'El agente financiero está preparando la corrección de cada excepción.', usa: 'Plan de cuentas', resultado: 'Dos correcciones listas para autorizar.', herramienta: 'contabilidad.proponer_asiento', fuente: 'Core contable' },
    ],
  },
  'operacion-tablero': {
    pide: 'Pregunta de la gerencia',
    etapas: [
      { agentes: ['atencion'], recibe: 'La pregunta escrita por la gerencia', hace: 'El agente de atención está entendiendo la pregunta.', usa: 'La pregunta en lenguaje natural', resultado: 'Pregunta convertida en una consulta.', herramienta: 'lenguaje.interpretar', fuente: 'Texto de la pregunta' },
      { agentes: ['operaciones'], recibe: 'Qué indicador, periodo y producto se piden', hace: 'El agente de operaciones está abriendo el informe y aplicando los filtros.', usa: 'Informes de la Cooperativa', resultado: 'Informe abierto y filtros aplicados.', herramienta: 'tablero.aplicar_filtros', fuente: 'Informes de la Cooperativa' },
      { agentes: ['financiero'], recibe: 'Los filtros aplicados', hace: 'El agente financiero está consultando las cifras y validando los totales.', usa: 'Sistema de la Cooperativa', resultado: 'Cifras validadas contra el sistema.', herramienta: 'core.consultar_indicador', fuente: 'Sistema de la Cooperativa' },
      { agentes: ['documental'], recibe: 'Las cifras validadas', hace: 'El agente documental está redactando el resumen para la gerencia.', usa: 'Resumen ejecutivo', resultado: 'Resumen listo para la gerencia.', herramienta: 'documentos.redactar_resumen', fuente: 'Cifras del informe' },
    ],
  },
  comercial: {
    pide: 'Socios con oferta hoy',
    persona: 'Asesor comercial',
    etapas: [
      { agentes: ['financiero'], recibe: 'El historial del socio', hace: 'El agente financiero está calculando la calificación del socio.', usa: 'Historial de ahorros y pagos', resultado: 'Calificación calculada de 0 a 100.', herramienta: 'scoring.calificar_socio', fuente: 'Sistema de la Cooperativa' },
      { agentes: ['financiero', 'cumplimiento'], recibe: 'La calificación del socio', hace: 'El agente financiero elige el producto; el de cumplimiento confirma que respeta el tarifario.', usa: 'Tarifario vigente', resultado: 'Producto elegido dentro del tarifario.', herramienta: 'productos.recomendar', fuente: 'Tarifario vigente' },
      { agentes: ['atencion'], recibe: 'El producto elegido', hace: 'El agente de atención está escribiendo el mensaje para el socio.', usa: 'WhatsApp', resultado: 'Borrador del mensaje listo.', herramienta: 'whatsapp.redactar_borrador', fuente: 'WhatsApp Business' },
      { agentes: ['seguimiento'], recibe: 'El borrador del mensaje', hace: 'El agente de seguimiento está preparando el envío al asesor.', usa: 'Bandeja del asesor', resultado: 'Mensaje listo para que el asesor lo despache.', herramienta: 'bandeja.preparar_envio', fuente: 'Bandeja del asesor' },
    ],
  },
  'cobranza-preventiva': {
    pide: 'Cuota vencida de Jorge',
    persona: 'Gestor de cobranza',
    etapas: [
      { agentes: ['seguimiento'], recibe: 'La lista de cuotas vencidas', hace: 'El agente de seguimiento detectó una cuota con ocho días de atraso.', usa: 'Cartera de créditos', resultado: 'Caso de Jorge abierto en el día 8.', herramienta: 'cartera.detectar_mora', fuente: 'Cartera de créditos' },
      { agentes: ['atencion'], recibe: 'El caso de Jorge', hace: 'El agente de atención le está escribiendo a Jorge un mensaje amable.', usa: 'WhatsApp', resultado: 'Jorge respondió con una nota de voz: cobra el viernes.', herramienta: 'whatsapp.enviar_mensaje', fuente: 'WhatsApp Business' },
      { agentes: ['financiero', 'cumplimiento'], recibe: 'La respuesta de Jorge', hace: 'El agente financiero revisa su historial de pagos; el de cumplimiento, la política de tolerancia.', usa: 'Historial de pagos y manual de cobranza', resultado: 'Once de doce cuotas puntuales: cumple la política.', herramienta: 'cobranza.evaluar_tolerancia', fuente: 'Historial de pagos · manual de cobranza' },
      { agentes: ['seguimiento'], recibe: 'El historial y la política', hace: 'El agente de seguimiento está calculando el acuerdo de pago.', usa: 'Sistema de la Cooperativa', resultado: 'Acuerdo propuesto: paga el viernes, sin recargo.', herramienta: 'cobranza.proponer_acuerdo', fuente: 'Sistema de la Cooperativa' },
    ],
  },
  'cobranza-voz': {
    pide: 'Nota de voz de una socia',
    etapas: [
      { agentes: ['atencion'], recibe: 'La nota de voz de la socia', hace: 'El agente de atención está escuchando la nota de voz y pasándola a texto.', usa: 'WhatsApp', resultado: 'Pedido entendido: un certificado bancario.', herramienta: 'voz.transcribir', fuente: 'Nota de voz' },
      { agentes: ['cumplimiento'], recibe: 'El pedido de la socia', hace: 'El agente de cumplimiento está confirmando que es ella con un código.', usa: 'Código enviado a su celular', resultado: 'Identidad confirmada.', herramienta: 'identidad.validar_codigo', fuente: 'Celular registrado' },
      { agentes: ['operaciones'], recibe: 'La identidad confirmada', hace: 'El agente de operaciones está consultando sus productos.', usa: 'Sistema de la Cooperativa', resultado: 'Productos y saldos consultados.', herramienta: 'core.consultar_productos', fuente: 'Sistema de la Cooperativa' },
      { agentes: ['documental'], recibe: 'Los productos de la socia', hace: 'El agente documental está generando el certificado.', usa: 'Plantilla de certificado', resultado: 'Certificado emitido y enviado por WhatsApp (envío simulado).', herramienta: 'documentos.emitir_certificado', fuente: 'Plantilla de certificado' },
    ],
  },
  escudo: {
    pide: 'Transferencia inusual',
    etapas: [
      { agentes: ['operaciones', 'cumplimiento'], cursor: 'cumplimiento', recibe: 'Una transferencia de $3,800 desde otro celular', hace: 'El agente de operaciones vigila los movimientos; el de cumplimiento revisa si son normales.', usa: 'Movimientos y celulares del socio', resultado: 'Cuatro señales de que no es Patricio.', alerta: true, herramienta: 'fraude.evaluar_transferencia', fuente: 'Movimientos en vivo · celulares del socio' },
      { agentes: ['operaciones'], recibe: 'Las cuatro señales de sospecha', hace: 'El agente de operaciones puso el dinero en pausa.', usa: 'Sistema de la Cooperativa', resultado: 'El dinero sigue en la cuenta por dos minutos.', herramienta: 'core.retener_transferencia', fuente: 'Sistema de la Cooperativa' },
      { agentes: ['atencion'], recibe: 'La transferencia en pausa', hace: 'El agente de atención le pregunta a Patricio si fue él.', usa: 'WhatsApp', resultado: 'Patricio respondió.', interviene: 'Esperando la respuesta del socio', herramienta: 'whatsapp.confirmar_con_socio', fuente: 'WhatsApp Business' },
      { agentes: ['operaciones', 'seguimiento'], recibe: 'La respuesta de Patricio: no fue él', hace: 'El agente de operaciones cancela la transferencia; el de seguimiento agenda la llamada de un asesor.', usa: 'Sistema de la Cooperativa', resultado: 'Transferencia cancelada y clave suspendida.', herramienta: 'core.cancelar_y_bloquear', fuente: 'Sistema de la Cooperativa' },
    ],
  },
  'campo-visita': {
    pide: 'Visita al negocio de Carlos',
    persona: 'Oficial de microcrédito',
    etapas: [
      { agentes: ['atencion'], recibe: 'La nota de voz del oficial', hace: 'El agente de atención está pasando a texto lo que dictó el oficial.', usa: 'Nota de voz', resultado: 'Negocio, inventario, empleados y ventas en texto.', herramienta: 'voz.transcribir', fuente: 'Nota de voz del oficial' },
      { agentes: ['documental'], recibe: 'Lo que dictó el oficial y dos fotos', hace: 'El agente documental está revisando las fotos del negocio.', usa: 'Fotos del local', resultado: 'Las fotos confirman lo que dijo el oficial.', herramienta: 'imagenes.verificar', fuente: 'Fotos con fecha y ubicación' },
      { agentes: ['operaciones'], recibe: 'Los datos confirmados', hace: 'El agente de operaciones está llenando la ficha en el sistema.', usa: 'Sistema de la Cooperativa', resultado: 'Ficha de verificación llena.', herramienta: 'core.llenar_ficha', fuente: 'Sistema de la Cooperativa' },
      { agentes: ['financiero'], recibe: 'Las ventas y los gastos del negocio', hace: 'El agente financiero está calculando cuánto le queda al negocio cada mes.', usa: 'Cuentas del negocio', resultado: 'Margen estimado de $1,085 al mes: 3.7 veces la cuota (ilustrativo).', herramienta: 'finanzas.flujo_de_caja', fuente: 'Datos de la ficha' },
    ],
  },
  llamada: {
    pide: 'Cuota vencida de Jorge',
    persona: 'Gestor de cobranza',
    etapas: [
      { agentes: ['atencion'], continuo: true, recibe: 'La voz del socio por teléfono', hace: 'El agente de atención conversa con el socio por voz.', usa: 'Llamada telefónica', resultado: 'Conversación en curso.', herramienta: 'voz.conversar', fuente: 'Micrófono y voz sintetizada' },
      { agentes: ['seguimiento'], recibe: 'El motivo del atraso', hace: 'El agente de seguimiento consultó el historial y la política de tolerancia.', usa: 'Historial de pagos', resultado: 'Sabe hasta qué fecha puede acordar el pago.', herramienta: 'consultar_historial', fuente: 'Datos de la demo' },
      { agentes: ['operaciones'], recibe: 'La fecha de pago acordada', hace: 'El agente de operaciones registró el resultado de la llamada.', usa: 'Sistema de la Cooperativa', resultado: 'Resultado registrado.', herramienta: 'registrar_acuerdo', fuente: 'Datos de la demo' },
    ],
  },
}

const nombres = (ids) => ids.map((a) => AGENTES[a].nombre.replace('Agente ', 'agente ')).join(' y ')

/** Agente al que pertenece el cursor en la etapa `stage` (1..n) de una demo. */
export function agenteDelCursor(demo, stage) {
  const e = FLUJOS[demo]?.etapas[stage - 1]
  return e ? AGENTES[e.cursor ?? e.agentes[0]].nombre : null
}

/** A quién entrega su resultado la etapa `i` (0..n-1). */
export function entregaA(flujo, i) {
  const sig = flujo.etapas[i + 1]
  if (sig) return `Al ${nombres(sig.agentes)}`
  return flujo.persona ? `A una persona: ${flujo.persona}` : 'Al socio, directamente'
}

/**
 * Estado de cada columna del flujo a partir del estado de la simulación.
 * Devuelve { coordinador, etapas: [estado por etapa], persona, enlaces: [estado del enlace que llega a cada columna] }.
 */
export function estadoFlujo(flujo, { phase = 'idle', stage = 0 } = {}, recienRecibido = false) {
  const n = flujo.etapas.length
  const fin = (e) => (e.alerta && phase !== 'done' ? 'atencion' : 'completado')
  const etapas = flujo.etapas.map((e, idx) => {
    const i = idx + 1
    if (phase === 'idle') return 'espera'
    if (phase === 'done') return 'completado'
    if (i < stage) return e.continuo && phase === 'running' ? 'trabajando' : fin(e)
    if (i === stage) {
      if (phase === 'running') return e.interviene ? 'atencion' : recienRecibido ? 'recibido' : 'trabajando'
      return fin(e)
    }
    if (i === stage + 1 && phase === 'paused') return 'recibido'
    return 'espera'
  })
  const coordinador = phase === 'idle' ? 'espera' : phase === 'done' ? 'completado' : phase === 'awaiting' ? 'aprobacion' : 'trabajando'
  const persona = phase === 'awaiting' ? 'aprobacion' : phase === 'done' ? 'completado' : 'espera'
  // Enlace que llega a cada columna: 'activo' mientras viaja la información, 'hecho' cuando ya se entregó.
  const enlaces = etapas.map((s, idx) => (s === 'recibido' ? 'activo' : s === 'espera' ? 'pendiente' : 'hecho'))
  const enlacePersona = phase === 'awaiting' ? 'activo' : phase === 'done' ? 'hecho' : 'pendiente'
  return { coordinador, etapas, persona, enlaces, enlacePersona, n }
}
