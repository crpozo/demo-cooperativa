// Resumen para el consejo de administración en PDF. Todas las cifras salen de las mismas funciones
// del asistente y del tablero de Gerencia (`consultas.js` → `ecosistema/datos`).

import { aviso, barras, cabecera, crearPdf, indicadores, lineaSerie, MARCA, MARGEN, pies, seccion, tabla } from '../lib/pdf.js'
import { CORTE } from '../ecosistema/datos/institucion.js'
import { fmt, responder } from './consultas.js'

const FORMATO = { pct: (v) => fmt.pct(v, 2), M: (v) => fmt.M(v), var: (v) => fmt.var(v), n: (v) => fmt.n(v) }
export const NOMBRE_INFORME = 'informe-consejo-diciembre-2026.pdf'

export function informeConsejo(periodo = 'quincena') {
  const general = responder('informe', { periodo })
  const mora = responder('mora', { periodo: 'anio', por: 'producto' })
  const metaOf = responder('meta', { periodo, por: 'oficial' })
  const productos = responder('productos', { periodo: 'anio' })
  const pendientes = responder('oficiales', {})
  const pm = responder('polimarket', { periodo })
  const doc = crearPdf({ titulo: 'Informe al consejo de administración' })
  const ancho = doc.ancho - MARGEN * 2

  // Página 1 · resumen, indicadores y morosidad
  let y = cabecera(doc, { titulo: 'Informe al consejo de administración', subtitulo: `Periodo: ${general.periodo} · corte al ${CORTE.texto}` })
  y = aviso(doc, y, 'Este informe se generó en una demostración. Todas las cifras son simuladas y no corresponden a la situación real de la Cooperativa.')
  y = seccion(doc, y, 'Resumen ejecutivo')
  y = doc.parrafo(general.resumen, MARGEN, y, ancho, { size: 10.5 }) + 14
  y = seccion(doc, y, 'Indicadores principales')
  y = indicadores(doc, y, general.kpis)
  y = seccion(doc, y, 'Morosidad por quincena, últimos 12 meses')
  y = lineaSerie(doc, y, general.chart.datos, FORMATO.pct)
  y = seccion(doc, y, 'Morosidad por producto al corte')
  y = barras(doc, y, mora.chart.datos, FORMATO.pct)

  // Página 2 · gestión comercial y PoliMarket
  doc.nueva()
  y = 60
  y = seccion(doc, y, 'Cumplimiento de la meta por oficial de cuenta')
  y = tabla(doc, y, metaOf.tabla.cols, metaOf.tabla.filas, [170, 110, 110, ancho - 390])
  y = seccion(doc, y, 'Crecimiento de la cartera por producto en 12 meses')
  y = barras(doc, y, productos.chart.datos, FORMATO.var)
  y = seccion(doc, y, 'Solicitudes en trámite por oficial')
  y = tabla(doc, y, pendientes.tabla.cols, pendientes.tabla.filas, [200, 150, ancho - 350])
  y = seccion(doc, y, 'PoliMarket')
  y = doc.parrafo(pm.resumen, MARGEN, y, ancho, { size: 10 }) + 10
  y = seccion(doc, y, 'Observaciones')
  for (const o of [...new Set([...general.observaciones, ...pm.observaciones])]) {
    doc.circulo(MARGEN + 3, y - 3.5, 1.8, MARCA.azul)
    y = doc.parrafo(o, MARGEN + 14, y, ancho - 14, { size: 10 }) + 4
  }
  y = seccion(doc, y + 8, 'Fuentes de datos')
  for (const f of general.fuentes) y = doc.parrafo(`• ${f}`, MARGEN, y, ancho, { size: 9.5, color: MARCA.gris }) + 1

  pies(doc, 'Datos simulados con fines de demostración · no es un informe oficial de la Cooperativa')
  return { bytes: doc.bytes(), paginas: doc.paginas, secciones: ['Resumen ejecutivo', 'Indicadores principales', 'Morosidad', 'Cumplimiento por oficial', 'Crecimiento por producto', 'Solicitudes en trámite', 'PoliMarket', 'Observaciones', 'Fuentes de datos'] }
}
