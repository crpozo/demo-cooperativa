// Resumen ejecutivo en PDF de la estimación de impacto. Usa los mismos resultados de la pantalla.

import { aviso, barras, cabecera, crearPdf, indicadores, MARCA, MARGEN, pies, seccion, tabla } from '../lib/pdf.js'
import { FORMULAS, SUPUESTOS, f } from './calculo.js'

export const NOMBRE_RESUMEN = 'estimacion-impacto-operativo.pdf'

export function resumenImpacto({ valores: v, r, escenario, comparacion }) {
  const doc = crearPdf({ titulo: 'Estimación de impacto operativo' })
  const ancho = doc.ancho - MARGEN * 2
  let y = cabecera(doc, { titulo: 'Estimación de impacto operativo', subtitulo: `Escenario ${escenario.label.toLowerCase()} · generado el ${new Date().toLocaleDateString('es-EC', { day: 'numeric', month: 'long', year: 'numeric' })}` })
  y = aviso(doc, y, 'Estimación hipotética con valores ingresados por el usuario. No es una oferta ni un resultado garantizado: la cobertura y los tiempos deben validarse con un proyecto piloto.').valueOf()

  y = seccion(doc, y, 'Resumen')
  const frase =
    r.horasMes <= 0
      ? `Con estos supuestos no se libera tiempo: el flujo asistido no es más rápido que el manual o no cubre solicitudes.`
      : `Con ${f.n(v.solicitudes)} solicitudes al mes, de las cuales el ${f.n(v.cobertura)}% pasaría por el flujo asistido, se liberarían unas ${f.horas(r.horasMes)} al mes (${f.horas(r.horasAnio)} al año), equivalentes a ${f.n(r.jornadas, 1)} jornadas completas. Valorado al costo por hora, ese tiempo representa ${f.usd(r.beneficioAnual)} al año. ${r.netoPrimerAnio < 0 ? `El primer año cerraría en ${f.usd(r.netoPrimerAnio)} después del costo de la tecnología` : `El primer año dejaría ${f.usd(r.netoPrimerAnio)} después del costo de la tecnología`}${r.recuperacion === null ? ', y el costo inicial no se recupera.' : r.recuperacion === 0 ? '.' : `, y el costo inicial se recuperaría en ${f.meses(r.recuperacion)}.`}`
  y = doc.parrafo(frase, MARGEN, y, ancho, { size: 10.5 }) + 6
  y = doc.parrafo('El tiempo liberado es capacidad disponible para otras tareas. No es ahorro en efectivo y no supone reducir personal.', MARGEN, y, ancho, { size: 10.5, bold: true }) + 14

  y = seccion(doc, y, 'Resultados estimados')
  y = indicadores(doc, y, [
    { label: 'Horas liberadas al mes', value: f.horas(r.horasMes), note: `${f.horas(r.horasAnio)} al año` },
    { label: 'Capacidad equivalente', value: `${f.n(r.jornadas, 1)} jornadas`, note: 'Al mes' },
    { label: 'Beneficio operativo anual', value: f.usd(r.beneficioAnual), note: 'Valor del tiempo liberado' },
    { label: 'Neto del primer año', value: f.usd(r.netoPrimerAnio), note: `Recuperación: ${f.meses(r.recuperacion).toLowerCase()}`, tone: r.netoPrimerAnio < 0 ? 'red' : 'green' },
  ])

  y = seccion(doc, y, 'Datos de partida')
  y = tabla(doc, y, ['Dato', 'Valor'], [
    ['Solicitudes al mes', f.n(v.solicitudes)],
    ['Tiempo manual por solicitud', `${f.n(v.minManual, 1)} min`],
    ['Tiempo asistido por solicitud', `${f.n(v.minAsistido, 1)} min`],
    ['Cobertura del flujo asistido', `${f.n(v.cobertura)}%`],
    ['Costo por hora del personal', f.usd2(v.costoHora)],
    ['Costo mensual de la tecnología', f.usd(v.costoMensual)],
    ['Costo inicial de implementación', f.usd(v.costoInicial)],
  ], [ancho * 0.62, ancho * 0.38])

  y = seccion(doc, y, 'Carga de trabajo al mes (horas)')
  y = barras(doc, y, [{ x: 'Hoy, todo manual', y: r.horasHoy }, { x: 'Con el flujo asistido', y: r.horasDespues }], f.horas, { color: MARCA.azul })

  doc.nueva()
  y = 60
  y = seccion(doc, y, 'Comparación de escenarios')
  y = tabla(doc, y, ['Escenario', 'Cobertura', 'Min. asistido', 'Horas al mes', 'Neto primer año', 'Recuperación'], comparacion.map((e) => (e.r ? [e.label, `${e.cobertura}%`, e.minAsistido, f.horas(e.r.horasMes), f.usd(e.r.netoPrimerAnio), f.meses(e.r.recuperacion)] : [e.label, '—', '—', '—', '—', 'Valores por corregir'])), [92, 62, 76, 80, 96, 93.28])
  y = seccion(doc, y, 'Fórmulas')
  for (const [k, t] of FORMULAS) {
    doc.texto(k, MARGEN, y, { size: 9.5, bold: true })
    y = doc.parrafo(t, MARGEN, y + 12, ancho, { size: 9.5, color: MARCA.gris }) + 5
  }
  y = seccion(doc, y + 8, 'Supuestos')
  for (const s of SUPUESTOS) {
    doc.circulo(MARGEN + 3, y - 3.5, 1.8, MARCA.azul)
    y = doc.parrafo(s, MARGEN + 14, y, ancho - 14, { size: 9.5 }) + 4
  }
  pies(doc, 'Estimación hipotética · requiere validación con un piloto · no es un resultado garantizado')
  return { bytes: doc.bytes(), paginas: doc.paginas }
}
