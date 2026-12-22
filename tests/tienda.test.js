import test from 'node:test'
import assert from 'node:assert/strict'
import { cuotaFrancesa, montoParaCuota, plazoParaPresupuesto, simularAhorro, simularCredito, simularInversion, tablaAmortizacion, tasaDpf, tasaVista, usd } from '../src/tienda/calc/finanzas.js'
import { CATEGORIAS, COLECCIONES, CONSULTE, DESTACADOS, PARA_CAMPANA, PRODUCTOS, buscar, comparables, producto } from '../src/tienda/datos/catalogo.js'
import { AUTORIZADOS, TOTAL_SOCIOS, audiencia, resumenBase, socios } from '../src/tienda/datos/socios.js'
import { actividad, redactar, registros, resultado, simulacionEnvio } from '../src/tienda/motor/campana.js'
import { ESCENARIOS, GUION_ANDRES, NOTA_DE_VOZ, avanzar, diaSiguiente, extraerDatos, iniciar, interpretar, palabrasANumeros } from '../src/tienda/motor/conversacion.js'
import { ETAPAS, indicadores, oportunidades } from '../src/tienda/motor/oportunidades.js'
import * as E from '../src/tienda/estado/estado.js'
import { ESCENAS, estadoEscena } from '../src/tienda/estado/recorrido.js'
import { detalleCotizacion } from '../src/tienda/motor/cotizacion.js'
import { cotizarSeguroVehicular } from '../src/ecosistema/datos/marketplace.js'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { SOCIOS_CORTE } from '../src/ecosistema/datos/modelo.js'

const cerca = (a, b, tol = 0.005) => assert.ok(Math.abs(a - b) <= tol, `${a} ≉ ${b}`)
const ids = (cat) => PRODUCTOS.filter((p) => p.categoria === cat).map((p) => p.id)
const ultimo = (e) => e.mensajes[e.mensajes.length - 1]

/* ───────── Catálogo ───────── */
test('catálogo: inventario completo por categoría e identificadores únicos', () => {
  assert.equal(new Set(PRODUCTOS.map((p) => p.id)).size, PRODUCTOS.length)
  assert.equal(ids('creditos').length, 13)
  assert.equal(ids('ahorros').length, 16)
  assert.equal(PRODUCTOS.filter((p) => p.secundario).length, 7)
  assert.deepEqual(ids('inversiones'), ['inv-dpf'])
  assert.equal(ids('seguros').length, 9)
  assert.equal(ids('beneficios').length, 6)
  assert.equal(ids('digitales').length, 9)
  assert.equal(CATEGORIAS.length, 6)
})

test('catálogo: tasas del tarifario y nada inventado', () => {
  const tasas = { 'cred-consumo': 14.9, 'cred-pc': 13.8, 'cred-emergente': 13.8, 'cred-quirografario': 13.8, 'cred-credicoop': 13.8, 'cred-vehicular': 11.5, 'cred-inmobiliario': 9.65, 'micro-minorista': 19.6, 'micro-simple': 19.6, 'micro-ampliada': 19.6, 'cred-ecologico': 11, 'cred-vehicular-productivo': 14.5, 'aho-buhito': 3, 'aho-ideal': 2.5, 'aho-escolar': 6, 'aho-navidad': 6, 'aho-ejecutivo': 6.5, 'aho-inteligente': 7, 'aho-gold': 7.25, 'aho-jubilacion': 7.5, 'aho-plan': 1 }
  for (const [id, t] of Object.entries(tasas)) assert.equal(producto(id).tasa, t, id)
  assert.equal(producto('cred-back-to-back').tasa, null)
  assert.equal(producto('cred-back-to-back').margenDpf, 4)
  assert.deepEqual([producto('aho-ejecutivo').apertura, producto('aho-ejecutivo').aporteMin, producto('aho-ejecutivo').plazo], [50, 38.33, 12])
  assert.deepEqual([producto('aho-jubilacion').apertura, producto('aho-jubilacion').aporteMin, producto('aho-jubilacion').plazo], [50, 25, 24])
  assert.deepEqual([producto('aho-buhito').apertura, producto('aho-buhito').plazo], [5, null])
  // Sin requisitos, montos máximos ni primas inventadas.
  for (const p of PRODUCTOS) assert.equal(p.requisitos, null, p.id)
  for (const p of PRODUCTOS.filter((x) => x.categoria === 'seguros')) assert.ok(p.aviso && p.sim === null, p.id)
  for (const id of ['seg-vehicular', 'seg-hogar', 'seg-vida', 'seg-salud']) assert.equal(producto(id).proveedor, 'Multiapoyo')
  for (const id of ['seg-desgravamen', 'seg-incendios']) assert.equal(producto(id).proveedor, 'Grupo Mancheno')
  assert.match(CONSULTE, /asesor/)
})

test('catálogo: cada producto tiene ficha, foto local, fuente, acción y conversación', () => {
  const fotos = new Set(readdirSync('public/tienda'))
  for (const p of PRODUCTOS) {
    assert.ok(p.nombre && p.desc && p.util && p.fuente && p.url, p.id)
    assert.ok(fotos.has(`${p.img}.webp`) && fotos.has(`${p.img}-s.webp`), `${p.id}: ${p.img}`)
    assert.ok(['credito', 'ahorro', 'inversion', 'seguro', 'info'].includes(p.flujo), p.id)
    assert.ok(p.faq.length >= 2, p.id)
    for (const r of p.relacionados) assert.ok(producto(r), `${p.id} → ${r}`)
    if (p.cruzada) assert.ok(producto(p.cruzada), p.id)
    if (p.sim === 'credito') assert.ok(p.plazos.length >= 3 && p.ejemplo, p.id)
    // Punto de entrada de conversación funcional para todo el catálogo.
    const s = E.consultarProducto(E.inicial(), p.id)
    const conv = s.convs[`p-${p.id}`]
    assert.equal(conv.productoId ?? conv.pendiente, p.id)
    assert.ok(ultimo(conv).de === 'agente' && ultimo(conv).texto.length > 20, p.id)
  }
  assert.deepEqual(DESTACADOS.map((p) => p.id), ['cred-vehicular', 'cred-inmobiliario', 'inv-dpf', 'aho-escolar'])
  for (const c of COLECCIONES) for (const id of c.ids) assert.ok(producto(id), id)
  assert.ok(PARA_CAMPANA.every((p) => p.categoria !== 'beneficios' && p.categoria !== 'digitales'))
  assert.ok(existsSync('public/logo-coac.svg'))
})

test('búsqueda: sinónimos, sin tildes y filtros', () => {
  const tiene = (q, id) => assert.ok(buscar({ q }).some((p) => p.id === id), `${q} → ${id}`)
  tiene('carro', 'cred-vehicular')
  tiene('auto', 'cred-vehicular')
  tiene('casa', 'cred-inmobiliario')
  tiene('departamento', 'cred-inmobiliario')
  tiene('computadora', 'cred-pc')
  tiene('negocio', 'micro-minorista')
  tiene('navidad', 'aho-navidad')
  tiene('jubilación', 'aho-jubilacion')
  tiene('jubilacion', 'aho-jubilacion')
  tiene('invertir', 'inv-dpf')
  tiene('seguro', 'seg-vehicular')
  tiene('CRÉDITO vehicular', 'cred-vehicular')
  assert.equal(buscar({ q: 'zzzz' }).length, 0)
  assert.equal(buscar({}).length, PRODUCTOS.length)
  assert.equal(buscar({ categoria: 'creditos' }).length, 13)
  assert.ok(buscar({ simulador: true }).every((p) => p.sim))
  assert.ok(buscar({ tasa: 'hasta5' }).every((p) => p.tasa <= 5))
  assert.ok(buscar({ objetivo: 'vehiculo' }).some((p) => p.id === 'seg-vehicular'))
  assert.ok(buscar({ tipo: 'aliado' }).every((p) => p.proveedor || p.categoria === 'seguros'))
  assert.ok(comparables(producto('aho-ideal')).some((p) => p.id === 'aho-inteligente'))
  assert.ok(comparables(producto('aho-ejecutivo')).some((p) => p.id === 'aho-gold'))
})

/* ───────── Simuladores ───────── */
test('crédito: cuotas esperadas del caso vehicular ($15.000 al 11,50%)', () => {
  cerca(cuotaFrancesa(15000, 11.5, 36), 494.64)
  cerca(cuotaFrancesa(15000, 11.5, 48), 391.34)
  cerca(cuotaFrancesa(15000, 11.5, 60), 329.89)
  assert.equal(cuotaFrancesa(12000, 0, 12), 1000)
  assert.equal(plazoParaPresupuesto({ monto: 15000, tasa: 11.5, plazos: [36, 48, 60], presupuesto: 350 }), 60)
  assert.equal(plazoParaPresupuesto({ monto: 15000, tasa: 11.5, plazos: [36, 48, 60], presupuesto: 300 }), null)
  cerca(cuotaFrancesa(montoParaCuota(300, 11.5, 60), 11.5, 60), 300, 1e-6)
})

test('crédito: tabla francesa y alemana cierran en cero y coinciden con el tarifario', () => {
  const f = simularCredito({ precio: 20000, entrada: 5000, tasa: 11.5, meses: 60 })
  assert.equal(f.financiado, 15000)
  cerca(f.tabla.reduce((s, x) => s + x.capital, 0), 15000, 1e-6)
  cerca(f.totalPagar - f.financiado, f.interesTotal, 1e-9)
  assert.equal(f.tabla[59].saldo, 0)
  const a = tablaAmortizacion({ monto: 12000, tasa: 12, meses: 12, metodo: 'aleman' })
  cerca(a[0].capital, 1000, 1e-9)
  cerca(a[0].interes, 120, 1e-9)
  assert.ok(a[0].cuota > a[11].cuota)
  // El tarifario publica, para $1.000 a 12 meses: interés francés de consumo $82,53 y alemán $80,71.
  cerca(simularCredito({ monto: 1000, tasa: 14.9, meses: 12 }).interesTotal, 82.53, 0.02)
  cerca(simularCredito({ monto: 1000, tasa: 14.9, meses: 12, metodo: 'aleman' }).interesTotal, 80.71, 0.02)
  cerca(simularCredito({ monto: 10000, tasa: 9.65, meses: 12 }).interesTotal, 530.36, 0.05)
  assert.equal(simularCredito({ monto: 1000, tasa: 0, meses: 10 }).interesTotal, 0)
})

test('ahorro e inversión: matrices oficiales, sin extrapolar', () => {
  assert.deepEqual([tasaVista(500), tasaVista(1000), tasaVista(1000.01), tasaVista(15000), tasaVista(50000)], [0.3, 0.3, 0.75, 1.25, 1.7])
  assert.equal(tasaDpf(5000, 180).tasa, 4.48)
  assert.equal(tasaDpf(5000, 181).tasa, 4.82)
  assert.equal(tasaDpf(100, 31).tasa, 2.94)
  assert.equal(tasaDpf(1000, 361).tasa, 5.07)
  assert.equal(tasaDpf(1001, 61).tasa, 3.32)
  assert.equal(tasaDpf(60000, 400).tasa, 6.4)
  assert.equal(tasaDpf(99, 90), null)
  assert.equal(tasaDpf(5000, 30), null)
  assert.equal(simularInversion({ monto: 50, dias: 90 }), null)
  const inv = simularInversion({ monto: 5000, dias: 180 })
  cerca(inv.interes, 112, 1e-9)
  cerca(inv.total, 5112, 1e-9)
  const a = simularAhorro({ inicial: 50, aporte: 50, meses: 11, tasa: 6 })
  assert.equal(a.aportado, 600)
  cerca(a.saldoFinal, a.aportado + a.interes, 1e-9)
  assert.ok(a.interes > 15 && a.interes < 22)
  assert.equal(simularAhorro({ inicial: 100, aporte: 0, meses: 12, tasa: 0 }).saldoFinal, 100)
  assert.equal(usd(15000), '$15.000')
  assert.equal(usd(494.64, 2), '$494,64')
})

/* ───────── Socios y campañas ───────── */
test('socios: base determinista con consentimiento explícito', () => {
  const b = resumenBase()
  assert.equal(b.total, TOTAL_SOCIOS)
  assert.equal(b.total, SOCIOS_CORTE) // misma cifra que el escenario financiero de Gerencia
  assert.ok(b.total > 4700 && b.total < 4900)
  assert.equal(b.autorizados, AUTORIZADOS)
  assert.equal(b.autorizados, Math.round(b.total * 0.82))
  assert.equal(b.autorizados + b.bajas + b.sinAutorizacion, b.total)
  assert.equal(socios()[0].nombre + ' ' + socios()[0].apellido, 'Andrés Torres')
  for (const a of [{ tipo: 'todos' }, { tipo: 'interes', interes: 'vehiculo' }, { tipo: 'lista' }]) assert.ok(audiencia(a).every((s) => s.consentimiento === 'autorizado'))
  assert.equal(audiencia({ tipo: 'interes', interes: 'vehiculo' }).length, b.porInteres.find((i) => i.id === 'vehiculo').n)
  assert.ok(audiencia({ tipo: 'interes', interes: 'vehiculo' }).every((s) => s.intereses.includes('vehiculo')))
  assert.equal(audiencia({ tipo: 'lista' }).length, 200)
  assert.deepEqual(Object.keys(socios()[100]).sort(), ['apellido', 'consentimiento', 'id', 'intereses', 'n', 'nombre'])
})

test('campaña: mensaje del crédito vehicular y redacción por plantillas', () => {
  const b = redactar(producto('cred-vehicular'), E.INSTRUCCION_EJEMPLO)
  assert.equal(b.mensaje, 'Hola, {nombre}.\n\n¿Estás pensando en comprar un vehículo?\n\nEn Cooperativa Politécnica contamos con un crédito vehicular con una tasa nominal anual referencial del 11,50%.\n\nPodemos ayudarte a calcular una cuota estimada en pocos segundos.\n\n¿Te gustaría conocer las opciones?')
  assert.deepEqual(b.respuestas, ['Simular mi cuota', 'Conocer otros productos', 'No recibir promociones'])
  assert.notEqual(redactar(producto('cred-vehicular'), '', 1).mensaje, b.mensaje)
  for (const p of PARA_CAMPANA) {
    const x = redactar(p)
    assert.ok(x.mensaje.includes('{nombre}') && x.respuestas.some((r) => /no recibir/i.test(r)), p.id)
    assert.ok(!/garantiz|aprobad/i.test(x.mensaje), p.id)
  }
})

test('campaña: el envío es coherente, monótono y derivado de los socios', () => {
  let s = E.abrirAsistente(E.inicial(), 'cred-vehicular')
  s = E.generarBorrador(E.asistente(s, { instruccion: E.INSTRUCCION_EJEMPLO }))
  s = E.guardarCampana(s, 'enviando', { id: 'cmp-prueba' })
  const c = E.campana(s, 'cmp-prueba')
  assert.equal(s.ui.envioId, 'cmp-prueba')
  const cero = resultado(c, 0)
  assert.equal(cero.enviado, 0)
  assert.equal(cero.audiencia, AUTORIZADOS)
  let previo = cero
  for (const t of [5, 20, 40, 60, 80, 100]) {
    const r = resultado(c, t)
    for (const k of ['enviado', 'entregado', 'leido', 'respondio', 'simulo', 'autorizo', 'asesor', 'baja', 'volCredito']) assert.ok(r[k] >= previo[k], `${k} @${t}`)
    assert.ok(r.enviado >= r.entregado && r.entregado >= r.leido && r.leido >= r.respondio && r.respondio >= r.simulo && r.simulo >= r.autorizo && r.autorizo >= r.asesor)
    assert.ok(r.activas >= 0)
    assert.equal(r.oportunidades, r.autorizo)
    previo = r
  }
  const fin = resultado(c, 100)
  assert.equal(fin.enviado, AUTORIZADOS)
  assert.equal(fin.avance, 1)
  // Proporciones del escenario ilustrativo (≈96,5% entregado, ≈78,5% leído, ≈14% respuestas).
  assert.ok(Math.abs(fin.entregado / fin.enviado - 0.965) < 0.01)
  assert.ok(Math.abs(fin.leido / fin.enviado - 0.785) < 0.015)
  assert.ok(fin.respondio / fin.enviado > 0.12 && fin.respondio / fin.enviado < 0.17)
  assert.ok(fin.simulo / fin.respondio > 0.55 && fin.simulo / fin.respondio < 0.67)
  // Cada indicador corresponde a registros concretos.
  for (const ev of ['entregado', 'leido', 'respondio', 'simulo', 'autorizo', 'asesor']) assert.equal(registros(c, ev, 100).length, fin[ev], ev)
  const sim = simulacionEnvio(c)
  cerca(fin.volCredito, sim.dest.filter((d) => d.t.simulo != null).reduce((a, d) => a + d.sim.monto, 0), 0.5)
  assert.equal(fin.volInversion, 0)
  assert.ok(sim.dest.every((d) => d.s.consentimiento === 'autorizado'))
  assert.ok(sim.dest.filter((d) => d.sim).every((d) => Math.abs(d.sim.cuota - cuotaFrancesa(d.sim.monto, 11.5, d.sim.plazo)) < 1e-9))
  // Andrés abre el mensaje y espera al presentador.
  const andres = sim.dest.find((d) => d.s.n === 0)
  assert.ok(andres.enVivo && andres.t.leido < 10 && andres.t.respondio == null)
  assert.ok(actividad(c, 30).length > 0 && actividad(c, 30).every((a) => a.t <= 30))
  assert.deepEqual(resultado(c, 100), resultado(c, 100))
})

/* ───────── Conversación ───────── */
test('intérprete: cifras, correcciones y vocabulario ecuatoriano', () => {
  assert.equal(palabrasANumeros('tengo seis mil dolares y veintidos mil en cinco anos'), 'tengo 6000 dolares y 22000 en 5 anos')
  assert.equal(palabrasANumeros('quiero un carro y una casa'), 'quiero un carro y una casa')
  assert.equal(palabrasANumeros('treinta y seis meses'), '36 meses')
  assert.equal(palabrasANumeros('noventa y cinco mil'), '95000')
  assert.deepEqual(extraerDatos('Estoy viendo un Kia de $20.000 y tengo $5.000 de entrada.'), { monto: 20000, numero: 20000, dinero: 20000, entrada: 5000 })
  const voz = extraerDatos(NOTA_DE_VOZ.texto)
  assert.deepEqual([voz.monto, voz.entrada, voz.plazo], [22000, 6000, 60])
  assert.equal(extraerDatos('Perdón, tengo $7.000 de entrada.').entrada, 7000)
  assert.equal(extraerDatos('Mejor a cinco años.').plazo, 60)
  assert.equal(extraerDatos('Quiero pagar menos de $300.').presupuesto, 300)
  assert.equal(extraerDatos('Quisiera pagar máximo $350 mensuales.').presupuesto, 350)
  assert.equal(extraerDatos('tengo 20 mil').monto, 20000)
  const tipo = (t) => interpretar(t)
  assert.equal(tipo('quiero un carro').producto, 'cred-vehicular')
  assert.equal(tipo('necesito un auto').producto, 'cred-vehicular')
  assert.equal(tipo('En realidad también estoy pensando en comprar una casa.').producto, 'cred-inmobiliario')
  assert.equal(tipo('un departamento').producto, 'cred-inmobiliario')
  assert.equal(tipo('tengo un emprendimiento').producto, 'micro-minorista')
  assert.equal(tipo('necesito una computadora').producto, 'cred-pc')
  assert.equal(tipo('quiero ahorrar plata').producto, 'aho-ideal')
  assert.equal(tipo('quiero invertir mi plata').producto, 'inv-dpf')
  assert.equal(tipo('quiero un seguro para la casa').seguro, 'seg-hogar')
  assert.equal(tipo('Ya no me interesa.').intento, 'desinteres')
  assert.equal(tipo('Quiero hablar con una persona.').intento, 'asesor')
  assert.equal(tipo('no quiero recibir más mensajes').intento, 'baja')
  assert.equal(tipo('mi clave es 1234').intento, 'sensible')
  assert.equal(tipo('xyz qwerty').producto, undefined)
})

function conversacionAndres(hasta = GUION_ANDRES.length) {
  let s = E.abrirAsistente(E.inicial(), 'cred-vehicular')
  s = E.guardarCampana(E.generarBorrador(s), 'enviando', { id: 'cmp-v' })
  s = E.relojCampana(s, 'cmp-v', 100)
  s = E.abrirConvCampana(s, 'cmp-v', 0)
  const id = E.idConvCampana('cmp-v', 0)
  for (const paso of GUION_ANDRES.slice(0, hasta)) s = E.enviar(s, id, paso)
  return { s, id, conv: () => s.convs[id] }
}

test('demostración principal: Andrés Torres, de la campaña a la oportunidad', () => {
  let { s, id } = conversacionAndres(0)
  let c = s.convs[id]
  assert.equal(c.mensajes[0].tipo, 'campana')
  assert.match(c.mensajes[0].texto, /^Hola, Andrés\./)
  assert.deepEqual(c.mensajes[0].botones.map((b) => b.id), ['empezar', 'otros', 'baja'])

  s = E.enviar(s, id, GUION_ANDRES[0])
  c = s.convs[id]
  assert.deepEqual([c.datos.precio, c.datos.entrada], [20000, 5000])
  assert.equal(ultimo(c).texto, 'Perfecto, Andrés. Necesitarías financiar $15.000. ¿En cuánto tiempo te gustaría pagarlo?')
  assert.deepEqual(ultimo(c).botones.map((b) => b.texto), ['36 meses', '48 meses', '60 meses', 'Comparar opciones'])
  assert.deepEqual(c.acciones.find((a) => a.campos)?.campos, [['Precio del vehículo', '$20.000'], ['Entrada', '$5.000'], ['Monto a financiar', '$15.000']])

  s = E.enviar(s, id, GUION_ANDRES[1])
  c = s.convs[id]
  assert.equal(ultimo(c).tipo, 'comparacion')
  assert.deepEqual(ultimo(c).filas.map((f) => usd(f.cuota, 2)), ['$494,64', '$391,34', '$329,89'])
  assert.equal(c.sim, null)

  s = E.enviar(s, id, GUION_ANDRES[2])
  c = s.convs[id]
  assert.equal(c.sim.meses, 60)
  cerca(c.sim.cuota, 329.89)
  assert.match(ultimo(c).texto, /60 meses: cuota estimada de \$329,89.*48 meses.*\$391,34/)
  assert.deepEqual(ultimo(c).botones.map((b) => b.texto), ['Iniciar solicitud', 'Modificar simulación', 'Hablar con un asesor', 'Ver requisitos', 'Descargar simulación (PDF)'])

  // Sin autorización no hay oportunidad.
  s = E.enviar(s, id, GUION_ANDRES[3])
  c = s.convs[id]
  assert.equal(c.espera, 'autorizacion')
  assert.equal(c.oportunidad, null)
  assert.equal(oportunidades(s).find((o) => o.convId === id).autorizado, false)
  assert.equal(oportunidades(s).find((o) => o.convId === id).etapa, 'simulacion')

  s = E.enviar(s, id, GUION_ANDRES[4])
  c = s.convs[id]
  assert.match(c.oportunidad.ref, /^OP-2026-\d{4}$/)
  assert.ok(c.oportunidad.asesor)
  assert.equal(c.oportunidad.sim.financiado, 15000)
  const confirmacion = c.mensajes.find((m) => m.tipo === 'confirmacion')
  assert.match(confirmacion.texto, /no es una aprobación de crédito/)
  assert.ok(!c.mensajes.some((m) => m.de === 'agente' && /\b(aprobado|preaprobado|garantizad)/i.test(m.texto)))
  const o = oportunidades(s).find((x) => x.convId === id)
  assert.deepEqual([o.etapa, o.nombre, o.productoId, o.monto, o.plazo, o.asesor, o.campanaId], ['asesor', 'Andrés Torres', 'cred-vehicular', 15000, '60 meses', c.oportunidad.asesor, 'cmp-v'])
  cerca(o.cuota, 329.89)
  // Venta cruzada opcional: se puede rechazar.
  assert.equal(c.espera, 'cruzada')
  assert.match(ultimo(c).texto, /Multiapoyo.*opcional/)
  const no = E.enviar(s, id, { boton: 'cruzada:no', texto: 'No, gracias' }).convs[id]
  assert.equal(no.cotizaciones.length, 0)
  const si = E.enviar(s, id, { boton: 'cruzada:si', texto: 'Sí, cotizar' }).convs[id]
  assert.equal(si.cotizaciones[0].productoId, 'seg-vehicular')
})

test('conversación: correcciones, rechazo, baja y mensajes que no se entienden', () => {
  const { s, id } = conversacionAndres(3)
  const con = (...entradas) => entradas.reduce((x, e) => E.enviar(x, id, typeof e === 'string' ? { texto: e } : e), s).convs[id]
  // Más entrada: con el presupuesto de $350 ahora cabe un plazo menor.
  const a = con('Perdón, tengo $7.000 de entrada.')
  assert.deepEqual([a.sim.financiado, a.sim.meses], [13000, 48])
  cerca(a.sim.cuota, cuotaFrancesa(13000, 11.5, 48))
  assert.equal(con('Mejor a cinco años.').sim.meses, 60)
  assert.equal(con('mejor a 36 meses').sim.meses, 36)
  const b = con('Quiero pagar menos de $300.')
  assert.equal(b.sim, s.convs[id].sim)
  assert.match(ultimo(b).texto, /ninguna de las opciones/)
  const sugerida = ultimo(b).botones.find((x) => x.id.startsWith('entrada:'))
  const b2 = avanzar(b, { boton: sugerida.id, texto: sugerida.texto })
  assert.ok(b2.sim.cuota <= 300.005 && b2.sim.meses === 60)
  assert.match(ultimo(con('el carro cuesta $20.000 y tengo $25.000 de entrada')).texto, /no puede ser igual o mayor/)
  // No autoriza: no se crea nada.
  const n = con({ boton: 'asesor', texto: 'Hablar con un asesor' }, { boton: 'aut:no', texto: 'No por ahora' })
  assert.deepEqual([n.autorizacion, n.oportunidad], ['no', null])
  // Baja: nunca más promociones ni seguimiento.
  const baja = con('No quiero recibir más promociones')
  assert.equal(baja.baja, true)
  assert.equal(diaSiguiente(baja).mensajes.length, baja.mensajes.length)
  assert.match(diaSiguiente(baja).acciones.at(-1).texto, /No envió seguimiento/)
  assert.equal(oportunidades({ ...s, convs: { [id]: baja } }).find((o) => o.convId === id).etapa, 'sin-interes')
  assert.equal(con('Ya no me interesa.').sinInteres, true)
  // No inventa.
  const raro = con('asdf qwerty')
  assert.match(ultimo(raro).texto, /No logré entender/)
  assert.equal(raro.sim, s.convs[id].sim)
  assert.match(ultimo(con('mi clave es 4321')).texto, /no compartas claves/)
  assert.match(ultimo(con('¿Qué requisitos necesito?')).texto, /no están publicados/)
  // Seguimiento del día siguiente para quien sí mostró interés.
  const sig = diaSiguiente(s.convs[id])
  assert.equal(sig.mensajes.length, s.convs[id].mensajes.length + 2)
  // Nota de voz de ejemplo.
  const voz = avanzar(iniciar({ id: 'v', socio: socios()[1], productoId: 'cred-vehicular' }), { texto: NOTA_DE_VOZ.texto, voz: NOTA_DE_VOZ.duracion })
  assert.deepEqual([voz.sim.precio, voz.sim.entrada, voz.sim.financiado, voz.sim.meses], [22000, 6000, 16000, 60])
  assert.equal(voz.mensajes[0].tipo, 'voz')
})

test('conversación: cambio de producto conservando la simulación', () => {
  const { s, id } = conversacionAndres(3)
  let c = avanzar(s.convs[id], { texto: 'En realidad también estoy pensando en comprar una casa.' })
  assert.equal(c.productoId, 'cred-inmobiliario')
  assert.equal(c.guardadas[0].productoId, 'cred-vehicular')
  assert.equal(c.guardadas[0].sim.financiado, 15000)
  assert.match(ultimo(c).texto, /precio aproximado del inmueble/)
  c = avanzar(c, { texto: 'Cuesta $95.000 y tengo $25.000 ahorrados' })
  assert.match(ultimo(c).texto, /financiar \$70\.000/)
  assert.deepEqual(ultimo(c).botones.map((b) => b.id), ['plazo:120', 'plazo:180', 'plazo:240', 'comparar'])
})

test('escenarios adicionales: vivienda, plazo fijo, ahorro escolar, microempresa y seguro', () => {
  const abrir = (escId) => {
    const s = E.abrirEscenario(E.inicial(), escId)
    const id = `e-${escId}`
    return avanzar(s.convs[id], { texto: s.convs[id].sugerencia })
  }
  assert.equal(ESCENARIOS.length, 5)
  let v = abrir('vivienda')
  assert.equal(v.productoId, 'cred-inmobiliario')
  assert.match(ultimo(v).texto, /9,65%.*financiar \$70\.000/)
  v = avanzar(v, { boton: 'comparar', texto: 'Comparar opciones' })
  assert.deepEqual(ultimo(v).filas.map((f) => f.cuota.toFixed(2)), [120, 180, 240].map((m) => cuotaFrancesa(70000, 9.65, m).toFixed(2)))
  v = avanzar(avanzar(avanzar(v, { boton: 'plazo:180', texto: '180 meses' }), { boton: 'asesor', texto: 'Hablar con un asesor' }), { boton: 'aut:si', texto: 'Sí, autorizo' })
  assert.ok(v.oportunidad && v.espera === 'cruzada' && v.pendiente === 'seg-hogar')

  let i = abrir('inversion')
  assert.deepEqual([i.sim.monto, i.sim.dias, i.sim.tasa], [5000, 180, 4.48])
  cerca(i.sim.interes, 112)
  assert.match(ultimo(i).texto, /desde 181 días la tasa referencial sube a 4,82%/)
  i = avanzar(i, { boton: 'dias:361', texto: '361 días' })
  assert.equal(i.sim.tasa, 5.19)
  assert.match(ultimo(avanzar(i, { texto: 'y si invierto $50' })).texto, /No tengo una tasa publicada/)

  let a = abrir('escolar')
  assert.equal(a.productoId, 'aho-escolar')
  assert.match(ultimo(a).texto, /6,00% anual a 11 meses.*\$50.*\$10 al mes/)
  a = avanzar(a, { boton: 'aporte:50', texto: '$50 al mes' })
  cerca(a.sim.saldoFinal, simularAhorro({ inicial: 50, aporte: 50, meses: 11, tasa: 6 }).saldoFinal)
  const mas = avanzar(a, { texto: 'mejor $80 al mes' })
  assert.ok(mas.sim.aporte === 80 && mas.sim.saldoFinal > a.sim.saldoFinal)
  assert.match(ultimo(avanzar(a, { texto: '5' })).texto, /aporte mínimo de \$10/)

  let m = abrir('negocio')
  assert.equal(m.productoId, 'micro-minorista')
  assert.match(ultimo(m).texto, /microcrédito.*19,60%.*financiar \$4\.000/)
  m = avanzar(m, { boton: 'plazo:24', texto: '24 meses' })
  cerca(m.sim.cuota, cuotaFrancesa(4000, 19.6, 24))

  let g = abrir('seguro')
  assert.equal(g.espera, 'cotizacion')
  assert.match(ultimo(g).texto, /Multiapoyo.*no emite el seguro.*opcional/)
  assert.equal(g.cotizaciones.length, 0)
  g = avanzar(g, { boton: 'aut:si', texto: 'Sí, pedir cotización' })
  assert.match(g.cotizaciones[0].ref, /^COT-2026-\d{4}$/)
})

test('cotización de seguro: llega en PDF y «PDF» la reenvía en vez de repetir la oferta', () => {
  const visitante = { n: -1, nombre: 'Visitante', apellido: 'de la tienda' }
  let c = avanzar(iniciar({ id: 'p-seg-vehicular', socio: visitante }), { boton: 'prod:seg-vehicular', texto: 'Hola' })
  // Sin cotización todavía: pide autorización, no entrega nada.
  const antes = avanzar(c, { texto: 'PDF' })
  assert.match(ultimo(antes).texto, /Todavía no he preparado/)
  assert.equal(antes.cotizaciones.length, 0)
  c = avanzar(antes, { boton: 'aut:si', texto: 'Sí, pedir cotización' })
  assert.equal(ultimo(c).tipo, 'doc')
  const { ref } = c.cotizaciones[0]
  for (const texto of ['PDF', 'mándame el pdf', 'quiero ver mi cotización']) {
    c = avanzar(c, { texto })
    assert.equal(ultimo(c).cotizacion.ref, ref, texto)
  }
  assert.match(ultimo(avanzar(c, { texto: 'gracias, hola' })).texto, /ya está registrada|No logré entender/)
  assert.equal(c.cotizaciones.length, 1)

  // Desde el cotizador de PoliMarket: el documento usa el vehículo elegido.
  const kia = { marca: 'Kia', anio: 2024, valor: 30000, uso: 'trabajo' }
  const socio = { n: 0, nombre: 'Andrés', apellido: 'Torres' }
  let s = E.abrirCotizacion(E.inicial(), kia, socio)
  s = E.abrirCotizacion(s, kia, socio)
  const m = s.convs[s.ui.consulta]
  assert.equal(m.cotizaciones.length, 1)
  const d = detalleCotizacion(ultimo(m).cotizacion)
  assert.deepEqual(d.datos, [['Vehículo', 'Kia 2024'], ['Valor del vehículo', '$30.000'], ['Uso', 'Trabajo']])
  assert.deepEqual(d.opciones.map((o) => o.anual), cotizarSeguroVehicular(kia).map((o) => o.anual))
  assert.equal(d.cliente, 'Andrés Torres')
})

/* ───────── CRM e indicadores ───────── */
test('CRM e indicadores: derivados de los eventos y coherentes entre módulos', () => {
  const { s } = conversacionAndres()
  const ind = indicadores(s)
  const ops = oportunidades(s)
  assert.equal(ETAPAS.length, 8)
  assert.equal(ind.campanas, 2)
  assert.equal(ind.porEtapa.reduce((a, e) => a + e.n, 0), ops.length)
  const v = ind.porCampana.find((x) => x.c.id === 'cmp-v').r
  const sinVivo = resultado(E.campana(s, 'cmp-v'), 100)
  assert.deepEqual([v.respondio, v.simulo, v.autorizo, v.asesor], [sinVivo.respondio + 1, sinVivo.simulo + 1, sinVivo.autorizo + 1, sinVivo.asesor + 1])
  cerca(v.volCredito, sinVivo.volCredito + 15000, 0.5)
  assert.equal(ops.filter((o) => o.campanaId === 'cmp-v' && o.autorizado).length, v.autorizo)
  assert.equal(ops.filter((o) => o.autorizado).length, ind.total.oportunidades)
  // El crédito y la inversión se informan por separado.
  const dpf = ind.porCampana.find((x) => x.c.productoId === 'inv-dpf').r
  assert.ok(dpf.volInversion > 0 && dpf.volCredito === 0)
  assert.ok(v.volCredito > 0 && v.volInversion === 0)
  // Quien no autorizó no tiene asesor ni referencia.
  assert.ok(ops.filter((o) => !o.autorizado).every((o) => !o.asesor && !o.ref))
  // Cambios manuales en el CRM.
  const o = ops.find((x) => x.enVivo)
  let s2 = E.anotar(E.editarOportunidad(s, o.id, { etapa: 'seguimiento', asesor: 'Luis Tipán', seguimiento: 'llamar el viernes' }), o.id, 'Prefiere contacto por la tarde.')
  const o2 = oportunidades(s2).find((x) => x.id === o.id)
  assert.deepEqual([o2.etapa, o2.asesor, o2.notas], ['seguimiento', 'Luis Tipán', ['Prefiere contacto por la tarde.']])
  assert.match(o2.proxima, /llamar el viernes/)
  // Seguimiento del día siguiente respeta el historial.
  s2 = E.simularDiaSiguiente(s)
  assert.equal(s2.dia, 1)
  assert.match(Object.values(s2.convs)[0].mensajes.at(-1).texto, /OP-2026-/)
})

test('recorrido guiado: doce escenas reproducibles desde cero', () => {
  assert.equal(ESCENAS.length, 12)
  const estados = ESCENAS.map((_, i) => estadoEscena(i))
  assert.deepEqual(estados, ESCENAS.map((_, i) => estadoEscena(i)))
  assert.equal(estados[0].ui.seccion, 'catalogo')
  assert.equal(estados[1].ui.asistente.productoId, 'cred-vehicular')
  assert.equal(estados[2].ui.asistente.paso, 2)
  assert.ok(estados[3].ui.asistente.borrador.mensaje.includes('11,50%'))
  assert.ok(estados[4].ui.envioId && estados[4].campanas.length === 2)
  assert.equal(estados[5].ui.seccion, 'conversaciones')
  const conv = (s) => s.convs[s.ui.convId]
  assert.equal(conv(estados[5]).mensajes.length, 1)
  assert.equal(conv(estados[8]).sim.meses, 60)
  assert.equal(conv(estados[8]).oportunidad, null)
  assert.ok(conv(estados[9]).oportunidad)
  assert.equal(estados[9].ui.seccion, 'oportunidades')
  assert.ok(estados[10].ui.oppId)
  assert.equal(estados[11].ui.seccion, 'resultados')
  assert.equal(indicadores(estados[11]).total.oportunidades, indicadores(estados[10]).total.oportunidades)
})

test('salvaguardas: sin servicios externos ni credenciales en la tienda (salvo el servicio propio de la demo en vivo)', () => {
  const leer = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? leer(`${dir}/${f.name}`) : [`${dir}/${f.name}`]))
  for (const f of leer('src/tienda')) {
    const t = readFileSync(f, 'utf8')
    // Solo vivo.js llama a la red, y únicamente al servicio propio: nunca a Meta ni a WhatsApp directamente.
    if (!f.endsWith('/demo/vivo.js')) assert.ok(!/fetch\(|XMLHttpRequest|WebSocket/.test(t), f)
    assert.ok(!/wa\.me|api\.whatsapp|graph\.facebook/.test(t), f)
    assert.ok(!/lorem ipsum/i.test(t), f)
    assert.ok(!/(api[_-]?key|secret|token)\s*[:=]\s*['"][A-Za-z0-9]{12,}/i.test(t), f)
  }
})
