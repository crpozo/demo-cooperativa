import { MARGEN, aviso, cabecera, crearPdf, descargar, pies, seccion, tabla } from '../../lib/pdf.js'
import { SUPUESTOS, pct, usd } from '../calc/finanzas.js'
import { VIGENCIA } from '../datos/tasas.js'
import { responsable } from '../../ecosistema/datos/entidades.js'

/**
 * Filas de la solicitud: iguales en la tienda, el perfil del socio y el comprobante.
 * Toda solicitud de crédito lleva su oficial de cuenta responsable y su agencia.
 */
export function filasSolicitud(r) {
  const of = responsable({ asesor: r.asesor, n: 0 })
  return [
    ['Referencia', r.ref],
    ['Socio', `${r.socio} (${r.codigo})`],
    ['Producto', r.producto],
    ['Valor del vehículo', usd(r.precio)],
    ['Entrada', usd(r.entrada)],
    ['Monto a financiar', usd(r.monto)],
    ['Plazo', `${r.plazo} meses`],
    ['Tasa nominal anual referencial', pct(r.tasa)],
    ['Cuota mensual estimada', usd(r.cuota, 2)],
    ['Origen', `${r.origen} · ${r.campana}`],
    ['Estado', r.estado],
    ['Oficial de cuenta', r.asesor ? of.nombre : `${of.nombre} (por cartera)`],
    ['Oficina', of.agenciaNombre],
  ]
}

/** Comprobante de demostración de la solicitud de Andrés. No es una aprobación de crédito. */
export function descargarComprobante(r) {
  const doc = crearPdf({ titulo: `Comprobante ${r.ref}` })
  const ancho = doc.ancho - MARGEN * 2
  let y = cabecera(doc, { titulo: `Comprobante de solicitud ${r.ref}`, subtitulo: `${r.socio} · ${r.producto} · registrada a las ${r.hora}` })
  y = aviso(doc, y, 'Documento de demostración con datos ficticios. Registra una solicitud de contacto: no es una aprobación ni un desembolso de crédito.')
  y = seccion(doc, y, 'Datos de la solicitud')
  y = tabla(doc, y, ['Concepto', 'Valor'], filasSolicitud(r), [ancho * 0.45, ancho * 0.55])
  y = seccion(doc, y, 'Qué sigue')
  y = doc.parrafo('Un asesor de la Cooperativa revisará la información y se comunicará con el socio para continuar el proceso. La aprobación depende del análisis de crédito de la Cooperativa.', MARGEN, y, ancho, { size: 10 }) + 8
  y = doc.parrafo(SUPUESTOS.credito, MARGEN, y, ancho, { size: 10 }) + 8
  doc.parrafo(`Tasa referencial del ${VIGENCIA.documento.toLowerCase()}, vigente desde ${VIGENCIA.periodo}.`, MARGEN, y, ancho, { size: 10 })
  pies(doc, 'Comprobante de demostración · datos ficticios')
  descargar(doc.bytes(), `comprobante-${r.ref}.pdf`)
}
