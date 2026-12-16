// Acuerdo de pago en la llamada: una fecha propuesta nunca se convierte sola en un compromiso registrado.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { CAMINO_ACUERDO, ENTENDIDO_INICIAL, ESTADOS_ACUERDO, SISTEMA_INICIAL, cerrarLlamada, compromisoVigente, diasHasta, ejecutar, entender, faltantes, montoActual, oir, resumir } from '../src/voice/casoLlamada.js'
import { opciones, turno } from '../src/voice/simulacion.js'
import { ENTRADA, TOOLS, VOCES, buildCaso, buildSession, buildSystemPrompt, elegirVoz, persona, saludo } from '../src/voice/callConfig.js'

const HOY = new Date(2026, 11, 15, 10, 0) // martes 15 de diciembre de 2026
const caso = buildCaso(HOY)

/** Reproduce una conversación guiada igual que la pantalla: escuchar al socio y luego el turno del agente. */
function conversar(respuestas) {
  let sis = SISTEMA_INICIAL
  let ent = ENTENDIDO_INICIAL
  let etapa = 'saludo'
  const dicho = []
  const fotos = []
  for (const texto of respuestas) {
    assert.ok(opciones(etapa, sis, HOY).includes(texto), `«${texto}» no se ofrece en la etapa ${etapa}: ${opciones(etapa, sis, HOY).join(' | ')}`)
    ent = entender(ent, texto, caso, HOY).ent
    sis = oir(sis, texto, caso, HOY)
    const antes = sis.acuerdo?.estado ?? null
    const t = turno(etapa, texto, sis, caso, ent.motivo, HOY)
    for (const p of t.pasos) {
      if (p.herramienta) sis = ejecutar(sis, p.herramienta, p.args, caso, HOY).sis
      else dicho.push(p.agente)
    }
    etapa = t.siguiente
    fotos.push({ texto, antes, despues: sis.acuerdo?.estado ?? null, etapa })
  }
  return { sis, ent, etapa, dicho, fotos }
}
const HASTA_FECHA = ['Sí, soy yo.', 'Mil novecientos ochenta y cinco.', 'Tuve un atraso: un cliente no me ha pagado.']

test('existen los ocho estados del acuerdo', () => {
  assert.deepEqual(Object.keys(ESTADOS_ACUERDO).sort(), ['cancelado', 'confirmado', 'escalado', 'espera', 'modificado', 'propuesto', 'registrado', 'validado'])
  assert.deepEqual(CAMINO_ACUERDO, ['propuesto', 'validado', 'espera', 'confirmado', 'registrado'])
})

test('proponer una fecha NO registra el compromiso: queda en espera de confirmación', () => {
  const { sis, etapa, dicho, fotos } = conversar([...HASTA_FECHA, 'El viernes sí puedo pagar.'])
  assert.equal(sis.acuerdo.estado, 'espera')
  assert.equal(sis.acuerdo.id, null)
  assert.equal(compromisoVigente(sis), null)
  assert.deepEqual(sis.acuerdo.pasos, ['propuesto', 'validado', 'espera'])
  assert.equal(etapa, 'confirmar')
  assert.match(dicho.at(-1), /¿Me confirma el acuerdo\?$/)
  assert.ok(!dicho.some((d) => /registrado|lo registro/i.test(d)), 'el agente no debe decir que registró')
  assert.equal(fotos.at(-1).antes, 'propuesto')
})

test('tras la propuesta se ofrecen exactamente las tres respuestas pedidas', () => {
  const { sis, etapa } = conversar([...HASTA_FECHA, 'El viernes sí puedo pagar.'])
  assert.deepEqual(opciones(etapa, sis, HOY), ['Sí, confirmo el acuerdo.', 'Quisiera cambiar la fecha.', 'Necesito hablar con un asesor.'])
})

test('solo con «Sí, confirmo el acuerdo» pasa a confirmado y luego a registrado', () => {
  const { sis, fotos, dicho } = conversar([...HASTA_FECHA, 'El viernes sí puedo pagar.', 'Sí, confirmo el acuerdo.'])
  assert.equal(fotos.at(-1).antes, 'confirmado')
  assert.equal(sis.acuerdo.estado, 'registrado')
  assert.match(sis.acuerdo.id, /^AC-\d{4}$/)
  assert.deepEqual(sis.acuerdo.pasos, ['propuesto', 'validado', 'espera', 'confirmado', 'registrado'])
  assert.equal(sis.acuerdo.fecha, 'viernes, 18 de diciembre')
  assert.match(dicho.at(-1), /quedó registrado/)
})

test('registrar_acuerdo se rechaza en cualquier estado que no sea confirmado', () => {
  let sis = { ...SISTEMA_INICIAL, identidad: 'verificada', historial: true }
  // Sin propuesta.
  let r = ejecutar(sis, 'registrar_acuerdo', { fecha_pago: 'el viernes', motivo: 'x' }, caso, HOY)
  assert.equal(r.rechazo, true)
  assert.equal(r.resultado.error, 'no_hay_propuesta')
  // Propuesta dicha por el socio, sin validar.
  sis = oir(sis, 'El viernes sí puedo pagar.', caso, HOY)
  assert.equal(sis.acuerdo.estado, 'propuesto')
  r = ejecutar(sis, 'registrar_acuerdo', { fecha_pago: 'el viernes', motivo: 'x' }, caso, HOY)
  assert.equal(r.resultado.error, 'falta_confirmacion_del_socio')
  // En espera de confirmación.
  sis = ejecutar(sis, 'proponer_acuerdo', { fecha_pago: 'el viernes' }, caso, HOY).sis
  assert.equal(sis.acuerdo.estado, 'espera')
  r = ejecutar(sis, 'registrar_acuerdo', { fecha_pago: 'el viernes', motivo: 'x' }, caso, HOY)
  assert.equal(r.rechazo, true)
  assert.equal(r.resultado.error, 'falta_confirmacion_del_socio')
  assert.equal(r.sis.acuerdo.estado, 'espera', 'un rechazo no cambia el estado')
  // Confirmado, pero el agente intenta registrar otra fecha.
  sis = oir(sis, 'Sí, confirmo.', caso, HOY)
  assert.equal(sis.acuerdo.estado, 'confirmado')
  r = ejecutar(sis, 'registrar_acuerdo', { fecha_pago: 'el lunes', motivo: 'x' }, caso, HOY)
  assert.equal(r.resultado.error, 'la_fecha_no_es_la_propuesta')
  // Confirmado y con la fecha propuesta: se registra.
  r = ejecutar(sis, 'registrar_acuerdo', { fecha_pago: 'viernes 18 de diciembre', motivo: 'x' }, caso, HOY)
  assert.equal(r.rechazo, undefined)
  assert.equal(r.sis.acuerdo.estado, 'registrado')
})

test('la conversación en vivo: frases variadas del socio', () => {
  const base = ejecutar(oir({ ...SISTEMA_INICIAL, identidad: 'verificada', historial: true }, 'puedo pagar el viernes', caso, HOY), 'proponer_acuerdo', { fecha_pago: 'viernes' }, caso, HOY).sis
  for (const si of ['Sí.', 'Sí, confirmo el acuerdo', 'claro que sí', 'De acuerdo', 'está bien, confirmo', 'Listo, perfecto', 'sí, el viernes']) assert.equal(oir(base, si, caso, HOY).acuerdo.estado, 'confirmado', si)
  for (const duda of ['¿Y cuánto es el recargo?', 'Déjeme pensarlo', 'mmm']) assert.equal(oir(base, duda, caso, HOY).acuerdo.estado, 'espera', duda)
  for (const no of ['No, mejor no', 'no puedo comprometerme', 'prefiero cancelar']) assert.equal(oir(base, no, caso, HOY).acuerdo.estado, 'cancelado', no)
  assert.equal(oir(base, 'Quisiera cambiar la fecha', caso, HOY).acuerdo.estado, 'modificado')
  const otra = oir(base, 'no, mejor el lunes', caso, HOY).acuerdo
  assert.equal(otra.estado, 'propuesto')
  assert.equal(otra.fecha, 'lunes, 21 de diciembre')
  assert.equal(otra.anterior, 'viernes, 18 de diciembre')
  // Sin identidad verificada nada de lo que diga crea un acuerdo.
  assert.equal(oir(SISTEMA_INICIAL, 'pago el viernes', caso, HOY).acuerdo, null)
})

test('una despedida no se toma como fecha de pago', () => {
  assert.equal(diasHasta('Gracias, hasta mañana', HOY), null)
  assert.equal(diasHasta('Puedo pagar mañana', HOY), 1)
  assert.equal(diasHasta('hasta mañana le pago', HOY), 1)
})

test('cambiar la fecha antes de confirmar: vuelve a pedir confirmación', () => {
  const { sis, etapa, fotos } = conversar([...HASTA_FECHA, 'El viernes sí puedo pagar.', 'Quisiera cambiar la fecha.', 'Mejor el lunes.'])
  assert.equal(fotos.at(-2).despues, 'modificado')
  assert.equal(sis.acuerdo.estado, 'espera')
  assert.equal(sis.acuerdo.fecha, 'lunes, 21 de diciembre')
  assert.equal(sis.acuerdo.anterior, 'viernes, 18 de diciembre')
  assert.equal(compromisoVigente(sis), null)
  assert.equal(etapa, 'confirmar')
  assert.ok(sis.acuerdo.pasos.includes('modificado'))
})

test('cambiar la fecha después de registrar: el compromiso anterior sigue vigente hasta confirmar el cambio', () => {
  const previo = conversar([...HASTA_FECHA, 'El viernes sí puedo pagar.', 'Sí, confirmo el acuerdo.', 'Perdón, mejor el lunes.'])
  assert.equal(previo.sis.acuerdo.estado, 'espera')
  assert.equal(previo.sis.acuerdo.fecha, 'lunes, 21 de diciembre')
  assert.equal(compromisoVigente(previo.sis).fecha, 'viernes, 18 de diciembre', 'el viernes sigue registrado mientras no confirme')
  const final = conversar([...HASTA_FECHA, 'El viernes sí puedo pagar.', 'Sí, confirmo el acuerdo.', 'Perdón, mejor el lunes.', 'Sí, confirmo el acuerdo.'])
  assert.equal(final.sis.acuerdo.estado, 'registrado')
  assert.equal(final.sis.acuerdo.cambio, true)
  assert.equal(final.sis.acuerdo.anterior, 'viernes, 18 de diciembre')
  assert.equal(compromisoVigente(final.sis).fecha, 'lunes, 21 de diciembre')
  assert.deepEqual(opciones(final.etapa, final.sis, HOY), ['Gracias, hasta luego.'])
})

test('pedir un asesor escala el acuerdo y no registra nada', () => {
  const { sis, etapa } = conversar([...HASTA_FECHA, 'El viernes sí puedo pagar.', 'Necesito hablar con un asesor.'])
  assert.equal(sis.acuerdo.estado, 'escalado')
  assert.equal(compromisoVigente(sis), null)
  assert.ok(sis.derivado)
  assert.equal(etapa, 'fin')
})

test('una fecha fuera de la regla se escala; un pago parcial también', () => {
  const lejos = conversar([...HASTA_FECHA, 'Puedo pagar en tres semanas.'])
  assert.equal(lejos.sis.acuerdo.estado, 'escalado')
  assert.equal(compromisoVigente(lejos.sis), null)
  const mitad = conversar([...HASTA_FECHA, 'Solo puedo pagar la mitad.'])
  assert.equal(mitad.sis.acuerdo, null)
  assert.ok(mitad.sis.derivado)
  const r = ejecutar({ ...SISTEMA_INICIAL, identidad: 'verificada', historial: true }, 'proponer_acuerdo', { fecha_pago: 'en tres semanas' }, caso, HOY)
  assert.equal(r.resultado.error, 'fuera_de_la_regla')
})

test('colgar con una propuesta sin confirmar la cancela: nunca se registra sola', () => {
  const { sis } = conversar([...HASTA_FECHA, 'El viernes sí puedo pagar.'])
  const fin = cerrarLlamada(sis)
  assert.equal(fin.acuerdo.estado, 'cancelado')
  assert.equal(compromisoVigente(fin), null)
  const r = resumir({ sis: fin, ent: ENTENDIDO_INICIAL, caso, duracion: '10 s', acciones: [] })
  assert.match(r.acuerdo, /no la confirmó y no se registró/)
  assert.equal(r.resultado.titulo, 'Sin acuerdo')
  // Un compromiso ya registrado no se toca al colgar.
  const reg = conversar([...HASTA_FECHA, 'El viernes sí puedo pagar.', 'Sí, confirmo el acuerdo.']).sis
  assert.equal(cerrarLlamada(reg), reg)
})

test('información sincronizada: con acuerdo, el monto se conoce y lo pendiente dice qué falta', () => {
  for (const pasos of [['El viernes sí puedo pagar.'], ['El viernes sí puedo pagar.', 'Sí, confirmo el acuerdo.'], ['El viernes sí puedo pagar.', 'Quisiera cambiar la fecha.']]) {
    const { sis, ent } = conversar([...HASTA_FECHA, ...pasos])
    const monto = montoActual(sis, ent, caso)
    assert.ok(monto, 'con un acuerdo el monto nunca queda pendiente')
    assert.ok(monto.texto.includes(`$${caso.cuota.toFixed(2)}`), monto.texto)
    assert.equal(sis.acuerdo.monto, caso.cuota)
    const falta = faltantes(sis, ent)
    if (sis.acuerdo.estado === 'registrado') assert.deepEqual(falta, [])
    else assert.ok(falta.length > 0, `en estado ${sis.acuerdo.estado} tiene que faltar algo`)
  }
  const espera = conversar([...HASTA_FECHA, 'El viernes sí puedo pagar.'])
  assert.deepEqual(faltantes(espera.sis, espera.ent), ['Confirmación del socio'])
  assert.equal(montoActual(SISTEMA_INICIAL, ENTENDIDO_INICIAL, caso), null)
})

test('el resumen distingue registrado, sin confirmar y escalado', () => {
  const de = (r) => resumir({ sis: cerrarLlamada(r.sis), ent: r.ent, caso, duracion: '1 min', acciones: [] })
  const reg = de(conversar([...HASTA_FECHA, 'El viernes sí puedo pagar.', 'Sí, confirmo el acuerdo.']))
  assert.equal(reg.estadoAcuerdo, 'registrado')
  assert.equal(reg.resultado.titulo, 'Compromiso registrado')
  assert.match(reg.acuerdo, /registrado con la confirmación del socio/)
  const esc = de(conversar([...HASTA_FECHA, 'El viernes sí puedo pagar.', 'Necesito hablar con un asesor.']))
  assert.equal(esc.estadoAcuerdo, 'escalado')
  assert.equal(esc.resultado.titulo, 'Pasa a un asesor')
  const cambio = de(conversar([...HASTA_FECHA, 'El viernes sí puedo pagar.', 'Sí, confirmo el acuerdo.', 'Perdón, mejor el lunes.']))
  assert.equal(cambio.estadoAcuerdo, 'cancelado')
  assert.match(cambio.acuerdo, /Sigue vigente el compromiso/)
  assert.equal(cambio.resultado.titulo, 'Compromiso vigente sin cambios')
})

test('las demás ramas de la llamada siguen funcionando', () => {
  assert.equal(conversar(['No soy la persona que busca.']).sis.identidad, 'equivocado')
  const fallida = conversar(['Sí, soy yo.', 'Mil novecientos noventa.', 'Mil novecientos noventa.'])
  assert.equal(fallida.sis.identidad, 'fallida')
  assert.equal(fallida.etapa, 'fin')
  const pago = conversar(['Sí, soy yo.', 'Mil novecientos ochenta y cinco.', 'Ya realicé el pago ayer.'])
  assert.ok(pago.sis.pago)
  assert.equal(pago.sis.acuerdo, null)
  const sinIdentidad = ejecutar(SISTEMA_INICIAL, 'consultar_historial', {}, caso, HOY)
  assert.equal(sinIdentidad.rechazo, true)
})

test('la llamada con voz real recibe la misma regla: herramienta y guion de confirmación', () => {
  const nombres = TOOLS.map((t) => t.name)
  assert.ok(nombres.includes('proponer_acuerdo') && nombres.includes('registrar_acuerdo'))
  assert.ok(nombres.indexOf('proponer_acuerdo') < nombres.indexOf('registrar_acuerdo'))
  const p = buildSystemPrompt(caso)
  assert.match(p, /proponer_acuerdo/)
  assert.match(p, /¿Me confirma el acuerdo\?/)
  assert.match(p, /Una fecha que el socio propone no es un compromiso/)
  // La sesión conserva el formato que espera el servicio de voz.
  const s = buildSession()
  assert.equal(s.greeting, saludo())
  assert.deepEqual(Object.keys(s).sort(), ['greeting', 'input', 'output', 'system_prompt', 'tools'])
  for (const t of s.tools) assert.deepEqual(Object.keys(t).sort(), ['description', 'name', 'parameters', 'type'])
  assert.ok(!/AssemblyAI|API|token/i.test(saludo()))
})

test('voz del agente: por defecto Sofía en español nativo, y el nombre acompaña a la voz elegida', () => {
  assert.equal(persona().id, 'lola')
  assert.equal(persona().nombre, 'Sofía')
  assert.deepEqual(VOCES.filter((v) => v.nota === 'español nativo').map((v) => v.id), ['lola'])
  for (const v of VOCES) {
    const p = elegirVoz(v.id)
    const s = buildSession()
    assert.equal(s.output.voice, v.id)
    assert.match(s.greeting, new RegExp(`le saluda ${p.nombre},`))
    assert.match(s.system_prompt, new RegExp(`^Eres ${p.nombre},`))
    if (p.genero === 'm') assert.ok(!/Sofía/.test(s.system_prompt + s.greeting))
  }
  assert.equal(elegirVoz('no-existe').id, VOCES[0].id)
  // Las pausas quedan en modo adaptativo: no se fijan silencios mínimos ni máximos.
  const s = buildSession()
  assert.deepEqual(s.input.language_codes, ['es'])
  assert.ok(!('min_silence' in s.input.turn_detection) && !('max_silence' in s.input.turn_detection))
  assert.equal(s.input.transcription_mode, ENTRADA.transcription_mode)
})

test('redacción: los textos compuestos no duplican la puntuación', () => {
  const casos = [
    conversar([...HASTA_FECHA, 'El viernes sí puedo pagar.', 'Sí, confirmo el acuerdo.', 'Perdón, mejor el lunes.', 'Sí, confirmo el acuerdo.']),
    conversar([...HASTA_FECHA, 'Puedo pagar en tres semanas.']),
    conversar([...HASTA_FECHA, 'Solo puedo pagar la mitad.']),
    conversar(['Sí, soy yo.', 'Mil novecientos ochenta y cinco.', 'Ya realicé el pago ayer.']),
    conversar(['Sí, soy yo.', 'Mil novecientos ochenta y cinco.', '¿Puedo hablar con una persona?']),
  ]
  // La voz real puede entregar argumentos con su propio punto final.
  const vivo = ejecutar({ ...SISTEMA_INICIAL, identidad: 'verificada', historial: true }, 'derivar_a_gestor', { pedido: 'Quiere refinanciar.', motivo: 'Se quedó sin trabajo.' }, caso, HOY).sis
  casos.push({ sis: vivo, ent: { ...ENTENDIDO_INICIAL, motivo: 'Se quedó sin trabajo' }, dicho: [] })
  for (const c of casos) {
    const r = resumir({ sis: cerrarLlamada(c.sis), ent: c.ent, caso, duracion: '1 min', acciones: [] })
    const textos = [...c.sis.notas, ...c.dicho, c.sis.seguimiento, r.acuerdo, r.humano, r.solicitud, r.resultado.detalle, ...r.confirmada].filter(Boolean)
    for (const x of textos) assert.doesNotMatch(x, /\.\.(?!\.)|,,|\?\.|\. \.|:\.|\s{2,}/, x)
  }
})
