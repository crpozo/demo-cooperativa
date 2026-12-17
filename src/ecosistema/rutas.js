import { useCallback, useSyncExternalStore } from 'react'

/**
 * Enrutador hash del Ecosistema Digital Politécnica. GitHub Pages no reescribe rutas, así que
 * `#/…` permite recargar, abrir enlaces directos y usar atrás/adelante bajo /demo-cooperativa/.
 */
export const INICIO = '/portal'

export const ESPACIOS = [
  { id: 'portal', nombre: 'Portal financiero', corto: 'Portal', ruta: '/portal', publico: 'Socios y público' },
  { id: 'marketplace', nombre: 'Marketplace', corto: 'Marketplace', ruta: '/marketplace', publico: 'Socios' },
  { id: 'gestion', nombre: 'Gestión interna', corto: 'Gestión', ruta: '/gestion', publico: 'Personal de la Cooperativa' },
  { id: 'gerencia', nombre: 'Gerencia', corto: 'Gerencia', ruta: '/gerencia', publico: 'Equipo ejecutivo' },
]

/**
 * Demostraciones de agentes y la ruta donde viven ahora. `tab`/`sub` son los ids originales
 * de `data/nav.js`, que siguen identificando a cada agente.
 */
export const AGENTES = [
  { tab: 'credito', ruta: '/gestion/solicitudes/analisis' },
  { tab: 'agencias', ruta: '/gestion/socios/agencias' },
  { tab: 'cobranza', sub: 'voz', ruta: '/gestion/conversaciones/nota-de-voz' },
  { tab: 'llamada', ruta: '/gestion/conversaciones/llamada' },
  { tab: 'comercial', ruta: '/gestion/campanas/venta-cruzada' },
  { tab: 'cobranza', sub: 'preventiva', ruta: '/gestion/automatizaciones/cobranza' },
  { tab: 'escudo', ruta: '/gestion/automatizaciones/estafas' },
  { tab: 'cumplimiento', ruta: '/gestion/automatizaciones/cumplimiento' },
  { tab: 'operacion', sub: 'conciliacion', ruta: '/gestion/automatizaciones/conciliacion' },
  { tab: 'centro', ruta: '/gestion/automatizaciones/centro' },
  { tab: 'campo', sub: 'visita', ruta: '/gestion/automatizaciones/campo' },
  { tab: 'campo', sub: 'indicadores', ruta: '/gestion/automatizaciones/campo-indicadores' },
  { tab: 'operacion', sub: 'tablero', ruta: '/gerencia/asistente' },
  { tab: 'impacto', ruta: '/gerencia/impacto' },
]

/** Secciones de la Tienda (estado `s.ui.seccion`) y su ruta en el ecosistema. */
export const SOCIO_DEMO = 'S-00001'
export const TIENDA = {
  catalogo: '/portal',
  campanas: '/gestion/campanas',
  conversaciones: '/gestion/conversaciones',
  oportunidades: `/gestion/socios/${SOCIO_DEMO}`,
  resultados: '/gestion/resultados',
}

export function leer(hash = window.location.hash) {
  const crudo = hash.replace(/^#/, '')
  const [camino = '', consulta = ''] = crudo.split('?')
  const partes = camino.split('/').filter(Boolean)
  const espacio = ESPACIOS.find((e) => e.id === partes[0])
  if (!espacio) return leer(`#${INICIO}`)
  const ruta = `/${partes.join('/')}`
  return {
    ruta,
    espacio: espacio.id,
    seccion: partes[1] ?? null,
    vista: partes[2] ?? null,
    params: Object.fromEntries(new URLSearchParams(consulta)),
    agente: AGENTES.find((a) => a.ruta === ruta) ?? null,
    tienda: Object.keys(TIENDA).find((k) => TIENDA[k] === ruta) ?? null,
  }
}

export const rutaDeAgente = (tab, sub) => (AGENTES.find((a) => a.tab === tab && (!sub || !a.sub || a.sub === sub)) ?? AGENTES[0]).ruta

/** Construye `#/ruta?clave=valor` sin incluir parámetros vacíos. */
export function href(ruta, params) {
  const q = params ? new URLSearchParams(Object.entries(params).filter(([, v]) => v != null && v !== '')).toString() : ''
  return `#${ruta}${q ? `?${q}` : ''}`
}

export function ir(ruta, params, { reemplazar = false } = {}) {
  const destino = href(ruta, params)
  if (destino === window.location.hash) return
  if (reemplazar) window.history.replaceState(null, '', destino)
  else window.location.hash = destino
  if (reemplazar) window.dispatchEvent(new HashChangeEvent('hashchange'))
}

const suscribir = (fn) => {
  window.addEventListener('hashchange', fn)
  return () => window.removeEventListener('hashchange', fn)
}
const instantanea = () => window.location.hash

/** Ruta actual. Se recalcula con cada cambio de hash (enlaces, atrás/adelante, recarga). */
export function useRuta() {
  const hash = useSyncExternalStore(suscribir, instantanea)
  // useMemo innecesario: leer() es barato y devuelve datos planos.
  return leer(hash)
}

export const useIr = () => useCallback((ruta, params, op) => ir(ruta, params, op), [])
