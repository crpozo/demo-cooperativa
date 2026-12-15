// Informe al consejo de administración en PDF. Todas las cifras y gráficos salen de
// las mismas funciones de cálculo que usa la pantalla (`consultas.js`).

import { aviso, barras, cabecera, crearPdf, indicadores, lineaSerie, MARCA, MARGEN, pies, seccion, tabla } from '../lib/pdf.js'
import { fmt, responder } from './consultas.js'
import { CORTE } from './datos.js'

const FORMATO = { pct: (v) => fmt.pct(v), M: (v) => fmt.M(v), var: (v) => fmt.var(v), n: (v) => fmt.n(v) }
export const NOMBRE_INFORME = 'informe-consejo-diciembre-2026.pdf'

export function informeConsejo() {
  const general = responder('informe', {})
  const mora = responder('mora', { meses: 12 })
  const agencias = responder('agencias', {})
  const captaciones = responder('captaciones', { meses: 12 })
  const productos = responder('productos', { meses: 12 })
  const solicitudes = responder('solicitudes', {})
  const doc = crearPdf({ titulo: 'Informe al consejo de administración' })
  const ancho = doc.ancho - MARGEN * 2

  // Página 1 · resumen e indicadores
  let y = cabecera(doc, { titulo: 'Informe al consejo de administración', subtitulo: `Periodo: ${general.periodo}` })
  y = aviso(doc, y, 'Este informe se generó en una demostración. Todas las cifras, agencias y resultados son ficticios y no corresponden a la situación real de la Cooperativa.')
  y = seccion(doc, y, 'Resumen ejecutivo')
  y = doc.parrafo(general.resumen, MARGEN, y, ancho, { size: 10.5 }) + 14
  y = seccion(doc, y, 'Indicadores principales')
  y = indicadores(doc, y, general.kpis)
  y = indicadores(doc, y, [mora.kpis[2], captaciones.kpis[3], solicitudes.kpis[2], agencias.kpis[1]])
  y = seccion(doc, y, 'Morosidad de la cartera, últimos 12 meses')
  y = lineaSerie(doc, y, mora.chart.datos, FORMATO.pct)
  doc.parrafo(mora.resumen, MARGEN, y, ancho, { size: 9.5, color: MARCA.gris })

  // Página 2 · agencias y captaciones
  doc.nueva()
  y = 60
  y = seccion(doc, y, `Resultados por agencia, corte al ${CORTE}`)
  y = tabla(doc, y, agencias.tabla.cols, agencias.tabla.filas, [130, 62, 78, 82, 72, 75.28])
  y = seccion(doc, y, 'Cartera por agencia')
  y = barras(doc, y, agencias.chart.datos, FORMATO.M)
  y = seccion(doc, y, 'Captaciones, últimos 12 meses')
  y = lineaSerie(doc, y, captaciones.chart.datos, FORMATO.M)
  doc.parrafo(captaciones.resumen, MARGEN, y, ancho, { size: 9.5, color: MARCA.gris })

  // Página 3 · productos, solicitudes, observaciones y fuentes
  doc.nueva()
  y = 60
  y = seccion(doc, y, 'Crecimiento por producto en 12 meses')
  y = barras(doc, y, productos.chart.datos, FORMATO.var)
  y = seccion(doc, y, 'Solicitudes de crédito pendientes por estado')
  y = barras(doc, y, solicitudes.chart.datos, FORMATO.n)
  y = doc.parrafo(solicitudes.resumen, MARGEN, y - 4, ancho, { size: 9.5, color: MARCA.gris }) + 14
  y = seccion(doc, y, 'Observaciones')
  const observaciones = [...new Set([...general.observaciones, ...captaciones.observaciones, ...productos.observaciones])]
  for (const o of observaciones) {
    doc.circulo(MARGEN + 3, y - 3.5, 1.8, MARCA.azul)
    y = doc.parrafo(o, MARGEN + 14, y, ancho - 14, { size: 10 }) + 4
  }
  y = seccion(doc, y + 10, 'Fuentes de datos')
  for (const f of general.fuentes) y = doc.parrafo(`• ${f}`, MARGEN, y, ancho, { size: 9.5, color: MARCA.gris }) + 1
  y = doc.parrafo('Las cifras se calculan en el momento de generar el informe a partir del conjunto de datos ficticio de la demostración. Ningún sistema real fue consultado.', MARGEN, y + 8, ancho, { size: 9.5, color: MARCA.gris })

  pies(doc, 'Datos simulados con fines de demostración · no es un informe oficial de la Cooperativa')
  return { bytes: doc.bytes(), paginas: doc.paginas, secciones: ['Resumen ejecutivo', 'Indicadores principales', 'Morosidad de la cartera', 'Resultados por agencia', 'Captaciones', 'Crecimiento por producto', 'Solicitudes de crédito', 'Observaciones', 'Fuentes de datos'] }
}
