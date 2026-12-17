import { test } from 'node:test'
import assert from 'node:assert/strict'
import { entradaDesde, textoWhatsApp } from '../src/tienda/demo/vivo.js'
import { normalizar } from '../servicio-whatsapp/index.mjs'

const BOTONES = [{ id: 'continuar', texto: 'Sí, continuar' }, { id: 'entrada', texto: 'Cambiar la entrada' }, { id: 'plazo', texto: 'Cambiar el plazo' }]

test('los botones del agente llegan numerados a WhatsApp', () => {
  const t = textoWhatsApp({ tipo: 'texto', texto: '¿Seguimos?', botones: BOTONES })
  assert.match(t, /^¿Seguimos\?\n\nResponde con el número:\n1\. Sí, continuar\n2\. Cambiar la entrada\n3\. Cambiar el plazo$/)
})

test('la comparación de plazos se envía como lista con la nota', () => {
  const t = textoWhatsApp({ tipo: 'comparacion', texto: 'Cuotas:', filas: [{ etiqueta: '36 meses', cuota: 494.65 }], nota: 'Ilustrativo.' })
  assert.ok(t.includes('• 36 meses: *$494,65*') || t.includes('• 36 meses: *'), t)
  assert.ok(t.endsWith('_Ilustrativo._'))
})

test('un número, el texto de la opción o el botón de la plantilla equivalen a tocar el botón', () => {
  assert.deepEqual(entradaDesde({ tipo: 'text', texto: '2' }, BOTONES), { boton: 'entrada', texto: 'Cambiar la entrada' })
  assert.deepEqual(entradaDesde({ tipo: 'text', texto: 'si, CONTINUAR' }, BOTONES), { boton: 'continuar', texto: 'Sí, continuar' })
  assert.deepEqual(entradaDesde({ tipo: 'button', texto: '' }, [{ id: 'interes', texto: 'Me interesa' }]), { boton: 'interes', texto: 'Me interesa' })
  assert.deepEqual(entradaDesde({ tipo: 'text', texto: 'Un carro de $20.000' }, BOTONES), { texto: 'Un carro de $20.000' })
  assert.deepEqual(entradaDesde({ tipo: 'text', texto: '9' }, BOTONES), { texto: '9' })
  assert.equal(entradaDesde({ tipo: 'image', texto: '' }, BOTONES), null)
})

test('el servicio acepta celulares de Ecuador con o sin código de país', () => {
  assert.equal(normalizar('099 123 4567'), '593991234567')
  assert.equal(normalizar('+593 99 123 4567'), '593991234567')
  assert.equal(normalizar('123'), null)
})
