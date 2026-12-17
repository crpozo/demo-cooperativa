import { ChartColumn, FileStack, Handshake, House, Megaphone, MessagesSquare, Package, Users, Workflow } from 'lucide-react'
import { SOCIO_DEMO } from '../rutas.js'

/**
 * Menú de Gestión interna. Cada sección puede tener vistas (pestañas en la barra superior);
 * `vista: null` es la vista principal. Las vistas marcadas `agente` las dibuja AgentesHost.
 */
export const SECCIONES = [
  { id: 'inicio', nombre: 'Inicio', icono: House, vistas: [{ id: null, nombre: 'Resumen operativo' }] },
  {
    id: 'socios',
    grupo: 'Atención y ventas',
    nombre: 'Socios',
    icono: Users,
    vistas: [
      { id: null, nombre: 'Cartera de socios' },
      { id: SOCIO_DEMO, nombre: 'Perfil del socio' },
      { id: 'agencias', nombre: 'Directorio', agente: true },
    ],
  },
  {
    id: 'solicitudes',
    grupo: 'Atención y ventas',
    nombre: 'Solicitudes',
    icono: FileStack,
    vistas: [
      { id: null, nombre: 'Bandeja' },
      { id: 'analisis', nombre: 'Análisis documental', agente: true },
    ],
  },
  {
    id: 'conversaciones',
    grupo: 'Atención y ventas',
    nombre: 'Conversaciones',
    icono: MessagesSquare,
    vistas: [
      { id: null, nombre: 'WhatsApp comercial' },
      { id: 'nota-de-voz', nombre: 'Notas de voz', agente: true },
      { id: 'llamada', nombre: 'Llamada en vivo', agente: true },
    ],
  },
  {
    id: 'campanas',
    grupo: 'Atención y ventas',
    nombre: 'Campañas',
    icono: Megaphone,
    vistas: [
      { id: null, nombre: 'Campañas' },
      { id: 'venta-cruzada', nombre: 'Venta cruzada', agente: true },
    ],
  },
  { id: 'portafolio', grupo: 'Productos', nombre: 'Portafolio', icono: Package, vistas: [{ id: null, nombre: 'Productos propios' }] },
  { id: 'convenios', grupo: 'Productos', nombre: 'Convenios', icono: Handshake, vistas: [{ id: null, nombre: 'Aliados del Marketplace' }] },
  { id: 'automatizaciones', grupo: 'Operación', nombre: 'Automatizaciones', icono: Workflow, vistas: [{ id: null, nombre: 'Por proceso' }] },
  { id: 'resultados', grupo: 'Operación', nombre: 'Resultados', icono: ChartColumn, vistas: [{ id: null, nombre: 'Resultados comerciales' }] },
]

export const seccion = (id) => SECCIONES.find((x) => x.id === (id ?? 'inicio')) ?? SECCIONES[0]
export const rutaSeccion = (id, vista) => (id === 'inicio' ? '/gestion' : `/gestion/${id}${vista ? `/${vista}` : ''}`)

/**
 * Automatizaciones por proceso. Todas las demostraciones de agentes siguen accesibles: las que se
 * integraron en otra sección se listan con su ubicación.
 */
export const PROCESOS = [
  {
    id: 'credito',
    nombre: 'Crédito y solicitudes',
    items: [{ nombre: 'Análisis documental de una solicitud', texto: 'Lee la cédula y los documentos, detecta inconsistencias y prepara el expediente.', ruta: '/gestion/solicitudes/analisis', donde: 'Solicitudes', preview: 'credito' }],
  },
  {
    id: 'atencion',
    nombre: 'Atención al socio',
    items: [
      { nombre: 'Respuesta a notas de voz', texto: 'Escucha el audio del socio y responde con su información en segundos.', ruta: '/gestion/conversaciones/nota-de-voz', donde: 'Conversaciones', preview: 'atencion' },
      { nombre: 'Llamada en vivo', texto: 'Llamada de voz con verificación de identidad y acuerdo de pago.', ruta: '/gestion/conversaciones/llamada', donde: 'Conversaciones', preview: 'llamada' },
      { nombre: 'Conversación comercial por WhatsApp', texto: 'Del mensaje de campaña a la simulación y la solicitud confirmada.', ruta: '/gestion/conversaciones', donde: 'Conversaciones' },
    ],
  },
  {
    id: 'cobranza',
    nombre: 'Cobranza',
    items: [{ nombre: 'Cobranza preventiva', texto: 'Contacta antes del vencimiento y registra el compromiso de pago.', ruta: '/gestion/automatizaciones/cobranza', preview: 'cobranza' }],
  },
  {
    id: 'comercial',
    nombre: 'Gestión comercial',
    items: [
      { nombre: 'Campañas segmentadas', texto: 'Redacta, segmenta y envía campañas a socios autorizados.', ruta: '/gestion/campanas', donde: 'Campañas' },
      { nombre: 'Venta cruzada', texto: 'Califica socios y propone el producto adecuado con aprobación del asesor.', ruta: '/gestion/campanas/venta-cruzada', donde: 'Campañas' },
      { nombre: 'Búsqueda en el directorio de socios', texto: 'Localiza socios por cédula, nombre o número en Matriz Quito.', ruta: '/gestion/socios/agencias', donde: 'Socios' },
    ],
  },
  {
    id: 'riesgo',
    nombre: 'Seguridad y cumplimiento',
    items: [
      { nombre: 'Prevención de estafas', texto: 'Detiene una transferencia sospechosa y confirma con el socio.', ruta: '/gestion/automatizaciones/estafas', preview: 'estafas' },
      { nombre: 'Cumplimiento UAFE', texto: 'Analiza operaciones inusuales y prepara el reporte para revisión.', ruta: '/gestion/automatizaciones/cumplimiento' },
    ],
  },
  {
    id: 'operaciones',
    nombre: 'Operaciones',
    items: [
      { nombre: 'Conciliación diaria', texto: 'Cuadra movimientos y señala las diferencias para el responsable.', ruta: '/gestion/automatizaciones/conciliacion' },
      { nombre: 'Centro de operaciones', texto: 'Varios agentes atienden casos en paralelo, con intervención humana.', ruta: '/gestion/automatizaciones/centro' },
      { nombre: 'Visita de campo', texto: 'Registra la visita a un microempresario desde el celular del oficial.', ruta: '/gestion/automatizaciones/campo' },
      { nombre: 'Indicadores de campo', texto: 'Colocación y cartera del oficial en campo.', ruta: '/gestion/automatizaciones/campo-indicadores' },
    ],
  },
  {
    id: 'gerencia',
    nombre: 'Análisis ejecutivo',
    items: [
      { nombre: 'Asistente de análisis', texto: 'Responde preguntas de gerencia con gráficos e informe en PDF.', ruta: '/gerencia/asistente', donde: 'Gerencia', preview: 'gerencial' },
      { nombre: 'Impacto estimado', texto: 'Estima la capacidad liberada y el valor de automatizar.', ruta: '/gerencia/impacto', donde: 'Gerencia' },
    ],
  },
]

/** Nombre de una demostración de Automatizaciones a partir de su vista. */
export const nombreAutomatizacion = (vista) => PROCESOS.flatMap((p) => p.items).find((i) => i.ruta === `/gestion/automatizaciones/${vista}`)?.nombre ?? null
