// Documentos descargables de la Tienda financiera. Siempre con aviso de datos simulados.
import { MARGEN, aviso, barras, cabecera, crearPdf, descargar, indicadores as cajas, pies, seccion, tabla } from '../lib/pdf.js'
import { SUPUESTOS, pct, usd, miles } from './calc/finanzas.js'
import { producto } from './datos/catalogo.js'
import { nombreAudiencia } from './datos/socios.js'
import { VIGENCIA } from './datos/tasas.js'
import { archivoCotizacion, detalleCotizacion } from './motor/cotizacion.js'
import { nombreEtapa } from './motor/oportunidades.js'

export const hoy = () => new Date().toLocaleDateString('es-EC', { day: 'numeric', month: 'long', year: 'numeric' })

/** Filas de una simulación, iguales en el chat, el CRM y el PDF. */
export function filasSimulacion(sim) {
  if (!sim) return []
  if (sim.tipo === 'credito') {
    return [
      ...(sim.precio != null ? [['Precio del bien', usd(sim.precio)], ['Entrada', usd(sim.entrada)]] : []),
      ['Monto a financiar', usd(sim.financiado ?? sim.monto)],
      ['Plazo', `${sim.meses ?? sim.plazo} meses`],
      ['Tasa nominal anual referencial', pct(sim.tasa)],
      ['Cuota mensual estimada', usd(sim.cuota, 2)],
      ...(sim.interesTotal != null ? [['Interés total estimado', usd(sim.interesTotal, 2)], ['Total a pagar estimado', usd(sim.totalPagar, 2)]] : []),
    ]
  }
  if (sim.tipo === 'ahorro') {
    return [
      ...(sim.inicial != null ? [['Aporte inicial', usd(sim.inicial, 2)]] : []),
      ['Aporte mensual', usd(sim.aporte, 2)],
      ['Plazo', `${sim.meses} meses`],
      ['Tasa referencial', sim.tasa != null ? `${pct(sim.tasa)} anual` : 'Según el saldo'],
      ...(sim.aportado != null ? [['Total aportado', usd(sim.aportado, 2)], ['Interés estimado', usd(sim.interes, 2)]] : []),
      ['Saldo final estimado', usd(sim.saldoFinal ?? sim.saldo, 2)],
    ]
  }
  if (sim.tipo === 'inversion') {
    return [
      ['Monto a invertir', usd(sim.monto, 2)],
      ['Plazo', `${sim.dias} días`],
      ['Tasa referencial', `${pct(sim.tasa)} anual`],
      ['Interés bruto estimado', usd(sim.interes, 2)],
      ...(sim.total != null ? [['Monto estimado al vencimiento', usd(sim.total, 2)]] : []),
    ]
  }
  return [['Solicitud', 'Cotización con el proveedor aliado']]
}

export function descargarSimulacion(sim, p = producto(sim.productoId), socio) {
  const doc = crearPdf({ titulo: `Simulación ${p.nombre}` })
  const ancho = doc.ancho - MARGEN * 2
  let y = cabecera(doc, { titulo: `Simulación ilustrativa · ${p.nombre}`, subtitulo: `${socio ? `Preparada para ${socio} · ` : ''}${hoy()}` })
  y = aviso(doc, y, 'Simulación ilustrativa de una demostración. No es una oferta, no constituye una aprobación y no genera ningún compromiso.')
  y = seccion(doc, y, 'Resultado')
  y = tabla(doc, y, ['Concepto', 'Valor'], filasSimulacion(sim), [ancho * 0.6, ancho * 0.4])
  y = seccion(doc, y, 'Supuestos del cálculo')
  y = doc.parrafo(SUPUESTOS[sim.tipo] ?? '', MARGEN, y, ancho, { size: 10 }) + 8
  doc.parrafo(`Tasas referenciales del ${VIGENCIA.documento.toLowerCase()}, vigente desde ${VIGENCIA.periodo}. Pueden cambiar sin previo aviso.`, MARGEN, y, ancho, { size: 10 })
  pies(doc, 'Simulación ilustrativa · datos de demostración')
  descargar(doc.bytes(), `simulacion-${p.id}.pdf`)
}

/** Textos de la cotización, iguales en la vista previa y en el PDF. */
export const AVISO_COTIZACION = 'Cotización referencial de una demostración, con valores ficticios. No es una oferta ni una póliza y no genera ningún compromiso.'
export const condicionesCotizacion = (d) => `Válida por 15 días. ${d.proveedor ? `${d.proveedor} gestiona el seguro; la` : 'La'} Cooperativa no lo emite. La aseguradora confirma la prima y las coberturas después de revisar la información.`

export function descargarCotizacion(c) {
  const d = detalleCotizacion(c)
  const doc = crearPdf({ titulo: `Cotización ${d.ref}` })
  const ancho = doc.ancho - MARGEN * 2
  let y = cabecera(doc, { titulo: `Cotización · ${d.titulo}`, subtitulo: `${d.ref} · Preparada para ${d.cliente} · ${hoy()}` })
  y = aviso(doc, y, AVISO_COTIZACION)
  y = seccion(doc, y + 6, 'Datos de la cotización')
  y = tabla(doc, y, ['Concepto', 'Valor'], d.datos, [ancho * 0.5, ancho * 0.5])
  y = seccion(doc, y + 10, 'Opciones')
  y = tabla(doc, y, ['Opción', 'Detalle', 'Prima anual', '12 cuotas de'], d.opciones.map((o) => [o.nombre, o.detalle, usd(o.anual), usd(o.mensual, 2)]), [ancho * 0.26, ancho * 0.4, ancho * 0.17, ancho * 0.17])
  y = seccion(doc, y + 10, 'Qué incluye')
  for (const x of d.incluye) y = doc.parrafo(`• ${x}`, MARGEN, y, ancho, { size: 10 }) + 2
  y = seccion(doc, y + 12, 'Condiciones')
  doc.parrafo(condicionesCotizacion(d), MARGEN, y, ancho, { size: 10 })
  pies(doc, 'Cotización de demostración · datos ficticios')
  descargar(doc.bytes(), archivoCotizacion(c))
}

export function descargarOportunidad(o) {
  const p = producto(o.productoId)
  const doc = crearPdf({ titulo: `Oportunidad ${o.ref ?? ''}` })
  const ancho = doc.ancho - MARGEN * 2
  let y = cabecera(doc, { titulo: `Resumen de oportunidad${o.ref ? ` ${o.ref}` : ''}`, subtitulo: `${o.nombre} · ${p?.nombre ?? 'Consulta general'} · ${hoy()}` })
  y = aviso(doc, y, 'Socio y datos ficticios. Esta oportunidad no es una solicitud real ni una aprobación de crédito.')
  y = seccion(doc, y, 'Datos comerciales')
  y = tabla(doc, y, ['Campo', 'Valor'], [
    ['Socio', o.nombre],
    ['Producto', p?.nombre ?? '—'],
    ['Campaña de origen', o.campana],
    ['Etapa', nombreEtapa(o.etapa)],
    ['Autorización de contacto', o.autorizado ? 'Otorgada por el socio' : 'No otorgada'],
    ['Asesor asignado', o.asesor ?? 'Sin asignar'],
    ['Próxima acción', o.proxima],
  ], [ancho * 0.36, ancho * 0.64])
  if (o.sim) {
    y = seccion(doc, y, 'Simulación')
    y = tabla(doc, y, ['Concepto', 'Valor'], filasSimulacion(o.sim), [ancho * 0.6, ancho * 0.4])
  }
  if (o.notas?.length) {
    y = seccion(doc, y, 'Notas internas')
    for (const n of o.notas) y = doc.parrafo(`· ${n}`, MARGEN, y, ancho, { size: 10 }) + 4
  }
  pies(doc, 'Resumen de oportunidad · datos de demostración')
  descargar(doc.bytes(), `oportunidad-${(o.ref ?? o.id).replace(/[^A-Za-z0-9-]/g, '-')}.pdf`)
}

export function descargarInforme(ind) {
  const t = ind.total
  const doc = crearPdf({ titulo: 'Informe comercial' })
  const ancho = doc.ancho - MARGEN * 2
  let y = cabecera(doc, { titulo: 'Informe ejecutivo de campañas', subtitulo: `Tienda financiera · ${hoy()}` })
  y = aviso(doc, y, 'Campañas simuladas con socios ficticios. No se envió ningún mensaje real. Los montos son financiamiento o inversión de interés declarado por los socios: no son ingresos, desembolsos ni créditos aprobados.')
  y = seccion(doc, y, 'Resultado general')
  y = cajas(doc, y, [
    { label: 'Mensajes enviados', value: miles(t.enviado), note: `${miles(t.entregado)} entregados` },
    { label: 'Respuestas', value: miles(t.respondio), note: `${miles(t.leido)} leídos` },
    { label: 'Simulaciones', value: miles(t.simulo), note: `${miles(t.asesor)} derivaciones` },
    { label: 'Oportunidades', value: miles(t.oportunidades), note: 'Con autorización de contacto' },
  ])
  y = seccion(doc, y, 'Embudo comercial')
  y = barras(doc, y, [['Enviados', t.enviado], ['Entregados', t.entregado], ['Leídos', t.leido], ['Respuestas', t.respondio], ['Simulaciones', t.simulo], ['Autorizaciones', t.autorizo], ['Derivaciones a asesor', t.asesor]].map(([x, v]) => ({ x, y: v })), miles)
  y = seccion(doc, y, 'Campañas')
  y = tabla(doc, y, ['Campaña', 'Audiencia', 'Leídos', 'Respuestas', 'Simul.', 'Oport.'], ind.porCampana.map(({ c, r }) => [c.nombre.slice(0, 34), miles(r.audiencia), miles(r.leido), miles(r.respondio), miles(r.simulo), miles(r.oportunidades)]), [ancho * 0.36, ancho * 0.14, ancho * 0.12, ancho * 0.14, ancho * 0.12, ancho * 0.12])
  y = seccion(doc, y, 'Interés declarado por los socios')
  y = tabla(doc, y, ['Concepto', 'Simulado', 'Con contacto autorizado'], [
    ['Financiamiento de interés (créditos)', usd(t.volCredito), usd(t.volCreditoAut)],
    ['Montos de inversión de interés (plazo fijo)', usd(t.volInversion), usd(t.volInversionAut)],
  ], [ancho * 0.5, ancho * 0.22, ancho * 0.28])
  y = seccion(doc, y, 'Audiencias')
  for (const { c } of ind.porCampana) y = doc.parrafo(`· ${c.nombre}: ${nombreAudiencia(c.audiencia)}. Solo socios que autorizaron recibir promociones.`, MARGEN, y, ancho, { size: 10 }) + 3
  pies(doc, 'Informe de campañas simuladas · datos ficticios de demostración')
  descargar(doc.bytes(), 'informe-campanas-tienda-financiera.pdf')
}
