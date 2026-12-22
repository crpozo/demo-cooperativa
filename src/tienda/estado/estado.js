import { usd } from '../calc/finanzas.js'
import { producto } from '../datos/catalogo.js'
import { socio } from '../datos/socios.js'
import { campanaInicial, nuevaCampana, redactar } from '../motor/campana.js'
import { ESCENARIOS, avanzar, diaSiguiente, iniciar } from '../motor/conversacion.js'
import { demoInicial } from '../demo/guion.js'

/**
 * Estado de la Tienda financiera y sus transiciones puras. La interfaz (y el recorrido guiado)
 * solo combinan estas funciones, de modo que catálogo, campañas, WhatsApp, CRM y resultados
 * comparten siempre los mismos datos.
 */
export const INSTRUCCION_EJEMPLO = 'Crea una campaña para promocionar nuestro crédito vehicular e invita a los socios a calcular su cuota mensual.'

export function inicial() {
  return {
    v: 6,
    // vista 'coop': las herramientas avanzadas (gestor de campañas y CRM completo) se abren con todas sus funciones.
    ui: { seccion: 'catalogo', vista: 'coop', productoId: null, asistente: null, envioId: null, convId: null, perspectiva: 'agente', oppId: null, crmVista: 'embudo', consulta: null },
    campanas: [campanaInicial()],
    convs: {},
    crm: {},
    dia: 0,
    // Demostración comercial: una campaña, Andrés Torres y su solicitud. Ver demo/guion.js.
    demo: demoInicial(),
    // Ecosistema: base del recorrido portal → marketplace → solicitud → gestión → gerencia (fase 2).
    eco: ecoInicial(),
  }
}

/**
 * Estado compartido entre espacios. Los ids son los del catálogo (`cred-vehicular`), del
 * marketplace (`MK-VEH-001`), de socios (`S-00001`) y de oficiales (`OF-01`).
 * - favoritos / seleccion: lo que el socio marca en PoliMarket.
 * - solicitudes: solicitudes originadas en convenios; la bandeja de Gestión interna las leerá.
 */
export const ecoInicial = () => ({ favoritos: [], seleccion: null, solicitudes: [] })
export const alternarFavorito = (s, ofertaId) => {
  const fav = s.eco.favoritos.includes(ofertaId) ? s.eco.favoritos.filter((x) => x !== ofertaId) : [...s.eco.favoritos, ofertaId]
  return { ...s, eco: { ...s.eco, favoritos: fav } }
}
export const seleccionarOferta = (s, ofertaId) => ({ ...s, eco: { ...s.eco, seleccion: ofertaId } })

export const conDemo = (s, fn) => ({ ...s, demo: fn(s.demo) })

export const ir = (s, seccion, extra = {}) => ({ ...s, ui: { ...s.ui, seccion, productoId: null, ...extra } })

/* ───────── Campañas ───────── */
export function abrirAsistente(s, productoId = null) {
  const p = productoId ? producto(productoId) : null
  return ir({ ...s, ui: { ...s.ui, vista: 'coop' } }, 'campanas', { envioId: null, asistente: { paso: p ? 2 : 1, productoId, audiencia: { tipo: 'todos' }, instruccion: '', borrador: null, variante: 0, vistaPrevia: 0 } })
}
export const asistente = (s, cambios) => ({ ...s, ui: { ...s.ui, asistente: { ...s.ui.asistente, ...cambios } } })
export function generarBorrador(s, variante = 0) {
  const a = s.ui.asistente
  return asistente(s, { borrador: redactar(producto(a.productoId), a.instruccion, variante), variante })
}
/** Guarda la campaña del asistente como borrador, programada o en envío. */
export function guardarCampana(s, estado, extra = {}) {
  const a = s.ui.asistente
  const c = { ...nuevaCampana({ productoId: a.productoId, audiencia: a.audiencia, borrador: a.borrador, estado, id: extra.id }), ...extra }
  return { ...s, campanas: [...s.campanas.filter((x) => x.id !== c.id), c], ui: { ...s.ui, asistente: null, envioId: estado === 'enviando' ? c.id : null } }
}
export const campana = (s, id) => s.campanas.find((c) => c.id === id)
export function relojCampana(s, id, reloj) {
  return { ...s, campanas: s.campanas.map((c) => (c.id === id ? { ...c, reloj: Math.min(100, reloj), estado: reloj >= 100 ? 'enviada' : 'enviando' } : c)) }
}

/* ───────── Conversaciones ───────── */
export const idConvCampana = (campanaId, n = 0) => `c-${campanaId}-${n}`
/** Abre (o retoma) la conversación de un socio que recibió una campaña. */
export function abrirConvCampana(s, campanaId, n = 0) {
  const id = idConvCampana(campanaId, n)
  const c = campana(s, campanaId)
  const convs = s.convs[id] ? s.convs : { ...s.convs, [id]: iniciar({ id, socio: socio(n), productoId: c.productoId, campana: c }) }
  return ir({ ...s, convs }, 'conversaciones', { convId: id })
}
/** «Consultar por WhatsApp» desde el catálogo: el producto ya va cargado en la conversación. */
export function consultarProducto(s, productoId) {
  const id = `p-${productoId}`
  const p = producto(productoId)
  let conv = s.convs[id]
  if (!conv) conv = avanzar(iniciar({ id, socio: { n: -1, nombre: 'Visitante', apellido: 'de la tienda', intereses: [] } }), { boton: `prod:${productoId}`, texto: `Hola, quiero información sobre ${p.nombre}.` })
  return ir({ ...s, convs: { ...s.convs, [id]: conv } }, 'conversaciones', { convId: id })
}
/** Consulta por WhatsApp desde una ficha del catálogo: se abre en un teléfono sobre la tienda. */
export function abrirConsulta(s, productoId, entrada) {
  const id = `p-${productoId}`
  const p = producto(productoId)
  let conv = s.convs[id] ?? avanzar(iniciar({ id, socio: { n: -1, nombre: 'Visitante', apellido: 'de la tienda', intereses: [] } }), { boton: `prod:${productoId}`, texto: `Hola, quiero información sobre ${p.nombre}.` })
  if (entrada) conv = avanzar(conv, entrada)
  return { ...s, convs: { ...s.convs, [id]: conv }, ui: { ...s.ui, consulta: id } }
}
/** «Solicitar cotización» en PoliMarket: abre el asistente con la cotización del vehículo elegido. */
export function abrirCotizacion(s, vehiculo, socio) {
  const id = `p-seg-vehicular-${socio.n}`
  const base = s.convs[id] ?? iniciar({ id, socio, productoId: 'seg-vehicular' })
  const texto = `Quiero la cotización del seguro para mi ${vehiculo.marca ?? 'vehículo'} ${vehiculo.anio} de ${usd(vehiculo.valor)}, uso ${vehiculo.uso === 'trabajo' ? 'de trabajo' : 'particular'}.`
  return { ...s, convs: { ...s.convs, [id]: avanzar(base, { boton: 'cotizar', texto, vehiculo }) }, ui: { ...s.ui, consulta: id } }
}
/**
 * Asistente general del portal y de PoliMarket: conversación sin producto que empieza con el menú.
 * `entrada` permite abrirla ya con una petición (por ejemplo, hablar con un asesor).
 */
export function abrirAsistenteGeneral(s, entrada, socio = { n: -1, nombre: 'Visitante', apellido: 'del portal', intereses: [] }) {
  // El socio identificado (PoliMarket) y el visitante del portal tienen conversaciones distintas.
  const id = socio.n >= 0 ? `p-general-${socio.n}` : 'p-general'
  let conv = s.convs[id] ?? avanzar(iniciar({ id, socio }), { texto: 'Hola' })
  if (entrada) conv = avanzar(conv, entrada)
  return { ...s, convs: { ...s.convs, [id]: conv }, ui: { ...s.ui, consulta: id } }
}
export function abrirEscenario(s, escId) {
  const esc = ESCENARIOS.find((e) => e.id === escId)
  const id = `e-${escId}`
  const convs = s.convs[id] ? s.convs : { ...s.convs, [id]: iniciar({ id, socio: socio(esc.socio), productoId: esc.productoId ?? null, sugerencia: esc.sugerencia }) }
  return ir({ ...s, convs }, 'conversaciones', { convId: id })
}
export const enviar = (s, convId, entrada) => ({ ...s, convs: { ...s.convs, [convId]: avanzar(s.convs[convId], entrada) } })
export const simularDiaSiguiente = (s) => ({ ...s, dia: s.dia + 1, convs: Object.fromEntries(Object.entries(s.convs).map(([k, v]) => [k, diaSiguiente(v)])) })

/* ───────── CRM ───────── */
export const editarOportunidad = (s, id, cambios) => ({ ...s, crm: { ...s.crm, [id]: { ...s.crm[id], ...cambios } } })
export const anotar = (s, id, nota) => editarOportunidad(s, id, { notas: [...(s.crm[id]?.notas ?? []), nota] })
