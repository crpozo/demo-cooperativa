import test from 'node:test'
import assert from 'node:assert/strict'
import { CAMPANA, PARAMS_INICIALES, REF_SOLICITUD, calcular, tasaDemo } from '../src/tienda/demo/escenario.js'
import { aplicar, campanaRespondida, completar, demoInicial, esperaSocio, guionCompleto, reiniciarConversacion, respuestaGuion, responder } from '../src/tienda/demo/guion.js'
import { EMBUDO, distribucion, resultados, solicitudesFicticias } from '../src/tienda/demo/resultados.js'
import { AUTORIZADOS } from '../src/tienda/datos/socios.js'

const r2 = (n) => Math.round(n * 100) / 100
const textos = (d) => d.conv.mensajes.map((m) => m.texto ?? '').join('\n')

test('escenario: Andrés, $20.000 con $5.000 de entrada, tasa del tarifario', () => {
  assert.equal(tasaDemo(), 11.5)
  const c = calcular(PARAMS_INICIALES)
  assert.equal(c.financiado, 15000)
  assert.deepEqual(c.filas.map((f) => r2(f.cuota)), [494.64, 391.34, 329.89])
  assert.equal(c.plazo, 60)
  assert.equal(r2(c.cuota), 329.89)
  // La campaña llega a todos los socios autorizados del escenario (≈ 4.800 socios).
  assert.equal(CAMPANA.audiencia, AUTORIZADOS)
  assert.ok(CAMPANA.audiencia > 3800 && CAMPANA.audiencia < 4100)
})

test('guion: la reproducción automática llega a una sola solicitud registrada', () => {
  const d = guionCompleto()
  assert.equal(d.conv.punto, 'fin')
  assert.equal(d.solicitud.ref, REF_SOLICITUD)
  assert.equal(d.solicitud.monto, 15000)
  assert.equal(d.solicitud.plazo, 60)
  assert.equal(d.solicitud.estado, 'Pendiente de revisión')
  const t = textos(d)
  for (const frase of ['Necesitarías financiar $15.000', '$329,89 antes de seguros', 'Valor del vehículo: $20.000', 'Plazo: 60 meses', `registrada con el número ${REF_SOLICITUD}`]) assert.ok(t.includes(frase), frase)
  assert.ok(d.conv.mensajes.some((m) => m.tipo === 'doc'))
  assert.ok(!/\b(aprobado|aprobada|desembols)/i.test(d.conv.mensajes.filter((m) => m.de === 'agente').map((m) => m.texto).join(' ')))
  assert.equal(d.nav.pagina, 'enviada')
})

test('guion: no envía la solicitud sin la confirmación expresa del socio', () => {
  let d = { ...demoInicial(), campana: { enviada: true } }
  while (d.conv.punto !== 'confirmar') d = completar(responder(d, respuestaGuion(d)))
  assert.equal(d.solicitud, null)
  assert.equal(d.nav.esperando, true)
  // Cancelar: no se registra nada.
  const cancelado = completar(responder(d, { boton: 'cancelar', texto: 'Cancelar' }))
  assert.equal(cancelado.solicitud, null)
  assert.equal(cancelado.conv.punto, 'cancelado')
  // Un mensaje ambiguo tampoco confirma.
  const ambiguo = completar(responder(d, { texto: 'mmm no sé' }))
  assert.equal(ambiguo.solicitud, null)
  const ok = completar(responder(d, { boton: 'confirmar', texto: 'Confirmar solicitud.' }))
  assert.equal(ok.solicitud.ref, REF_SOLICITUD)
})

test('guion: cambiar la entrada recalcula todo y mantiene una sola oportunidad', () => {
  let d = { ...demoInicial(), campana: { enviada: true } }
  while (d.conv.punto !== 'decidir') d = completar(responder(d, respuestaGuion(d)))
  d = completar(responder(d, { boton: 'entrada', texto: 'Cambiar la entrada' }))
  assert.equal(d.conv.punto, 'entrada')
  d = completar(responder(d, { texto: 'Tengo $8.000 de entrada' }))
  assert.equal(d.params.entrada, 8000)
  assert.equal(calcular(d.params).financiado, 12000)
  assert.equal(d.nav.sim.entrada, 8000)
  assert.ok(textos(d).includes('financiar $12.000'))
  d = completar(responder(d, respuestaGuion(d)))
  d = completar(responder(d, respuestaGuion(d)))
  assert.equal(d.solicitud.monto, 12000)
  assert.ok(d.solicitud.cuota < 350)
  // Repetir la conversación y confirmar otra vez actualiza el mismo registro.
  const asignada = { ...d, solicitud: { ...d.solicitud, asesor: 'Paola Guerrero' } }
  let otra = reiniciarConversacion(asignada)
  assert.equal(otra.solicitud.ref, REF_SOLICITUD)
  for (let i = 0; i < 10 && esperaSocio(otra); i++) otra = completar(responder(otra, respuestaGuion(otra)))
  assert.equal(otra.solicitud.ref, REF_SOLICITUD)
  assert.equal(otra.solicitud.asesor, 'Paola Guerrero')
})

test('guion: datos libres, presupuesto insuficiente, baja y otros productos', () => {
  let d = { ...demoInicial(), campana: { enviada: true } }
  d = completar(responder(d, { texto: 'Quiero un carro de 25 mil y tengo 4 mil de entrada' }))
  assert.equal(d.params.precio, 25000)
  assert.equal(d.params.entrada, 4000)
  assert.equal(d.conv.punto, 'comparar')
  d = completar(responder(d, { texto: 'Puedo pagar máximo $300 al mes' }))
  assert.ok(/ninguna alternativa alcanza/.test(textos(d)))
  const baja = completar(responder({ ...demoInicial(), campana: { enviada: true } }, { boton: 'baja', texto: 'No recibir promociones' }))
  assert.equal(baja.conv.punto, 'baja')
  assert.equal(esperaSocio(baja), false)
  const otros = completar(responder({ ...demoInicial(), campana: { enviada: true } }, { boton: 'otros', texto: 'Conocer otros productos' }))
  assert.equal(otros.nav.pagina, 'inicio')
  assert.equal(otros.conv.punto, 'campana')
})

test('guion: cada tiempo se confirma una vez y la cola queda vacía', () => {
  const d = campanaRespondida(demoInicial())
  assert.equal(d.campana.enviada, true)
  assert.equal(d.conv.mensajes.filter((m) => m.de === 'socio').length, 1)
  assert.ok(d.conv.cola.length > 0)
  const x = aplicar(d, d.conv.cola[0])
  assert.equal(x.conv.cola.length, d.conv.cola.length - 1)
  assert.equal(completar(d).conv.cola.length, 0)
})

test('resultados: cifras coherentes entre embudo, distribución y conversión', () => {
  const n = Object.fromEntries(EMBUDO.map((e) => [e.id, e.n]))
  for (let i = 1; i < EMBUDO.length; i++) assert.ok(EMBUDO[i].n <= EMBUDO[i - 1].n, EMBUDO[i].id)
  assert.equal(distribucion().reduce((s, x) => s + x.n, 0), n.respuestas)
  assert.equal(distribucion().find((x) => x.id === 'solicitud').n, n.solicitudes)
  const r = resultados({ params: PARAMS_INICIALES })
  assert.equal(r.conversion.toFixed(4), (n.solicitudes / n.respuestas).toFixed(4))
  assert.equal(r.tasaRespuesta, n.respuestas / n.enviados)
  assert.equal(r.derivadas, n.derivadas)
  assert.equal(solicitudesFicticias().length, n.solicitudes - 1) // + la de Andrés
  const suma = solicitudesFicticias().filter((x) => x.derivada).reduce((s, x) => s + x.monto, 0)
  assert.equal(r.potencial, suma)
  assert.ok(r.potencial > 2.5e5 && r.potencial < 6e5)
  assert.equal(r.actividad.at(-1).respuestas, n.respuestas)
  assert.equal(r.actividad.at(-1).solicitudes, n.solicitudes)
  // Si un asesor toma la solicitud de Andrés, se suma una sola vez a las derivadas y al monto.
  const conAndres = resultados({ params: PARAMS_INICIALES, andres: { asesor: 'Luis Tipán' } })
  assert.equal(conAndres.derivadas, n.derivadas + 1)
  assert.equal(conAndres.potencial, suma + 15000)
})
