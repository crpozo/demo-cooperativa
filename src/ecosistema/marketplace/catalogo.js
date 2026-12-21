import { OFERTAS, ahorro, aliado, categoria, descuento } from '../datos/marketplace.js'

const normalizar = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

export function buscarConvenios(consulta) {
  const palabras = normalizar(consulta).trim().split(/\s+/)
  return OFERTAS.filter((o) => {
    const texto = normalizar([o.nombre, aliado(o.aliado).nombre, categoria(o.categoria).nombre,
      o.condicion, ...(o.detalles ?? []).map(([, valor]) => valor)].join(' '))
    return palabras.every((palabra) => texto.includes(palabra))
  })
}

const comparadores = {
  ahorro: (a, b) => descuento(b) - descuento(a),
  monto: (a, b) => ahorro(b) - ahorro(a),
  menor: (a, b) => a.socio - b.socio,
  mayor: (a, b) => b.socio - a.socio,
}

// Los porcentajes son comparables entre modalidades. Los montos en dólares no.
export function agruparConvenios(ofertas, orden) {
  const lista = [...ofertas].sort(comparadores[orden])
  const mensuales = lista.filter((o) => o.mensual)
  if (orden === 'ahorro' || !mensuales.length || mensuales.length === lista.length) {
    return [{ titulo: '', ofertas: lista }]
  }
  return [
    { titulo: 'Pago único', ofertas: lista.filter((o) => !o.mensual) },
    { titulo: 'Pago mensual', ofertas: mensuales },
  ]
}
