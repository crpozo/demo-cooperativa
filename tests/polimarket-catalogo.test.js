import test from 'node:test'
import assert from 'node:assert/strict'
import { OFERTAS, ahorro, descuento } from '../src/ecosistema/datos/marketplace.js'
import { agruparConvenios, buscarConvenios } from '../src/ecosistema/marketplace/catalogo.js'

test('busca sin tildes, en cualquier orden, por categoría, marca y destino', () => {
  for (const [q, id] of [['  GALAPAGOS  viajes ', 'MK-VIA-002'], ['manta', 'MK-VIA-001'], ['tecnologia laptop', 'MK-TEC-001'], ['vehiculos kia', 'MK-VEH-001']]) {
    assert.ok(buscarConvenios(q).some((o) => o.id === id))
  }
  assert.deepEqual(buscarConvenios('manta kia'), [])
})

test('separa tarifas mensuales de pagos únicos sin perder ni modificar ofertas', () => {
  const base = Object.freeze([...OFERTAS])
  for (const orden of ['menor', 'mayor', 'monto']) {
    const grupos = agruparConvenios(base, orden)
    assert.equal(grupos.length, 2)
    assert.deepEqual(new Set(grupos.flatMap((g) => g.ofertas)), new Set(base))
    grupos.forEach(({ ofertas }, i) => {
      assert.ok(ofertas.every((o) => Boolean(o.mensual) === Boolean(i)))
      const valor = (o) => orden === 'monto' ? -ahorro(o) : orden === 'menor' ? o.socio : -o.socio
      assert.ok(ofertas.every((o, j) => !j || valor(o) >= valor(ofertas[j - 1])))
    })
  }
})

test('el descuento porcentual permite comparar todo el catálogo', () => {
  const grupos = agruparConvenios(OFERTAS, 'ahorro')
  assert.equal(grupos.length, 1)
  const { ofertas } = grupos[0]
  assert.ok(ofertas.every((o, i) => !i || descuento(o) <= descuento(ofertas[i - 1])))
  assert.equal(agruparConvenios([OFERTAS[0]], 'menor')[0].titulo, '')
})
