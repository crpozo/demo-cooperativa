// Coherencia de los datos ficticios entre módulos. Cada prueba cubre una inconsistencia confirmada.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { CARLOS, INGRESOS_CARLOS, JORGE, cuotaFija, dolaresEnPalabras } from '../src/data/socios.js'
import { CAMPOS, CHAT, CORE, DEUDA, DOCUMENTOS, HALLAZGOS, INDICADOR, INGRESO_DECLARADO, INGRESO_OBSERVADO, MOVIMIENTOS, SALDO_FINAL, SALDO_INICIAL, SOLICITUD } from '../src/data/credit.js'
import { COBRANZA } from '../src/data/collections.js'
import { SOCIOS_AGENCIA as SOCIOS } from '../src/data/agencias.js'
import { VISITA } from '../src/data/field.js'
import { buildCaso } from '../src/voice/callConfig.js'

const campo = (id) => CAMPOS.find((c) => c.id === id)
const archivos = (dir) => readdirSync(dir).flatMap((f) => (statSync(join(dir, f)).isDirectory() ? archivos(join(dir, f)) : [join(dir, f)]))
const FUENTES = archivos('src').filter((f) => /\.(js|jsx)$/.test(f))
const texto = (f) => readFileSync(f, 'utf8')

// Lo que se lee impreso en las fotografías de `public/credito/` (transcrito a mano de las imágenes).
const IMPRESO = {
  cedula: { numero: '171849203-1', nombre: 'MENDOZA CHILUISA CARLOS ANDRÉS', nacimiento: '14 MAR 1988', dactilar: 'V4443V4442', domicilio: 'LADRÓN DE GUEVARA E11-253, LA FLORESTA, QUITO' },
  planilla: { titular: 'MENDOZA CHILUISA CARLOS ANDRÉS', direccion: 'AV. 12 DE OCTUBRE Y VEINTIMILLA', mes: 'Noviembre 2026' },
  estado: { cuenta: '••2231', depositos: [1020, 980, 1105, 1190, 1060, 1155], promedio: 1085 },
}
const mayus = (t) => t.toUpperCase()

test('el domicilio extraído es el que se ve en la cédula', () => {
  assert.equal(mayus(CARLOS.domicilioCedula.completo), IMPRESO.cedula.domicilio)
  assert.ok(IMPRESO.cedula.domicilio.startsWith(mayus(campo('direccion').valor)), campo('direccion').valor)
  assert.equal(HALLAZGOS[0].a.valor, campo('direccion').valor)
})

test('la dirección anterior (Lérida) no queda en ninguna parte del código', () => {
  const con = FUENTES.filter((f) => /L[ée]rida|Pontevedra/.test(texto(f)))
  assert.deepEqual(con, [])
})

test('la conversación de WhatsApp cita la calle de la cédula', () => {
  const aclaracion = CHAT.aclaracion[0].text
  assert.ok(aclaracion.includes(CARLOS.domicilioCedula.calle), aclaracion)
  assert.ok(aclaracion.includes('12 de Octubre'))
})

test('se conserva la diferencia intencional entre la cédula y la planilla de luz', () => {
  assert.equal(mayus(campo('servicio').valor), IMPRESO.planilla.direccion)
  assert.notEqual(campo('servicio').valor, campo('direccion').valor)
  assert.ok(campo('servicio').alerta)
  assert.equal(HALLAZGOS[0].b.valor, campo('servicio').valor)
})

test('nombre, cédula, nacimiento y código dactilar coinciden con el documento', () => {
  const [apellidos, nombres] = [IMPRESO.cedula.nombre.split(' ').slice(0, 2).join(' '), IMPRESO.cedula.nombre.split(' ').slice(2).join(' ')]
  assert.equal(mayus(campo('nombre').valor), `${nombres} ${apellidos}`)
  assert.equal(campo('cedula').valor, IMPRESO.cedula.numero.replace('-', ''))
  assert.equal(campo('nacimiento').valor, '14/03/1988')
  assert.equal(campo('dactilar').valor, IMPRESO.cedula.dactilar)
  assert.equal(mayus(`${nombres} ${apellidos}`), mayus(CARLOS.nombre))
})

test('el mismo socio tiene los mismos datos en crédito y en agencias', () => {
  const s = SOCIOS.find((x) => x.numero === CARLOS.numeroSocio)
  assert.ok(s, 'Carlos no está en la lista de socios')
  assert.equal(s.cedula, CARLOS.cedula)
  assert.equal(s.nombre, CARLOS.nombre)
  assert.ok(SOLICITUD.id.endsWith(CARLOS.numeroSocio))
})

test('el estado de cuenta: depósitos mensuales y promedio', () => {
  assert.deepEqual(MOVIMIENTOS.map((m) => m.depositos), IMPRESO.estado.depositos)
  const promedio = IMPRESO.estado.depositos.reduce((t, d) => t + d, 0) / 6
  assert.equal(promedio, IMPRESO.estado.promedio)
  assert.equal(INGRESO_OBSERVADO, promedio)
  assert.equal(campo('ingresos').valor, '$1,085.00')
  assert.equal(CARLOS.cuenta, IMPRESO.estado.cuenta)
})

test('el saldo final sale de los movimientos y no se confunde con el ingreso declarado', () => {
  assert.equal(SALDO_FINAL, SALDO_INICIAL + MOVIMIENTOS.reduce((t, m) => t + m.depositos - m.retiros, 0))
  assert.notEqual(SALDO_FINAL, INGRESO_DECLARADO)
  assert.ok(INDICADOR.factores.some((f) => f.texto.includes(`$${SALDO_FINAL.toLocaleString('en-US')}`)))
})

test('condiciones del crédito y cuota: una sola fórmula', () => {
  const cuota = cuotaFija(SOLICITUD.monto, SOLICITUD.tasa, SOLICITUD.plazo)
  assert.equal(cuota, 260.89)
  assert.equal(campo('cuota').valor, '$260.89')
  assert.equal(CORE.campos.find((c) => c.id === 'cuota').valor, '260.89')
  assert.equal(CORE.campos.find((c) => c.id === 'plazo').valor, String(SOLICITUD.plazo))
  assert.equal(campo('relacion').valor, `${((cuota / INGRESO_OBSERVADO) * 100).toFixed(1)}%`)
  // El plan de pagos cierra: las cuotas iguales amortizan el capital.
  let saldo = SOLICITUD.monto
  for (let i = 0; i < SOLICITUD.plazo; i++) saldo = saldo * (1 + SOLICITUD.tasa / 1200) - cuota
  assert.ok(Math.abs(saldo) < 0.5, `saldo final ${saldo}`)
})

test('crédito vehicular: se financia el precio menos la entrada y el detalle de la deuda cuadra', () => {
  const v = CARLOS.solicitud.vehiculo
  assert.equal(SOLICITUD.monto, v.precio - v.entrada)
  assert.equal(DEUDA.tabla.length, SOLICITUD.plazo)
  assert.equal(DEUDA.tabla.at(-1).saldo, 0)
  const suma = (k) => Math.round(DEUDA.tabla.reduce((t, f) => t + f[k], 0) * 100) / 100
  assert.equal(suma('capital'), SOLICITUD.monto)
  assert.equal(suma('interes'), DEUDA.intereses)
  assert.equal(suma('cuota'), DEUDA.totalPagar)
  assert.equal(DEUDA.totalPagar, Math.round((SOLICITUD.monto + DEUDA.intereses) * 100) / 100)
  assert.equal(DEUDA.costoTotal, Math.round((DEUDA.totalPagar + v.entrada) * 100) / 100)
  // Lo que se le envía a Carlos usa esas mismas cifras y no promete aprobación.
  for (const cifra of ['$260.89', '$2,522.73', '$12,522.73']) assert.ok(CHAT.detalle.text.includes(cifra), cifra)
  assert.ok(/simulación/.test(CHAT.detalle.text) && /asesor/.test(CHAT.detalle.text))
})

test('cada documento del expediente tiene sus datos y se adjunta en el sistema', () => {
  assert.equal(CORE.adjuntos.length, DOCUMENTOS.length)
  for (const d of DOCUMENTOS) for (const id of d.campos) assert.equal(campo(id).doc, d.id, id)
  assert.deepEqual(CAMPOS.filter((c) => c.doc).map((c) => c.n), CAMPOS.filter((c) => c.doc).map((_, i) => i + 1))
})

test('ingreso declarado, depósitos observados, ingreso verificado y capacidad ilustrativa son cuatro cosas', () => {
  const { declarado, observado, verificado, capacidad } = INGRESOS_CARLOS
  assert.equal(declarado.valor, 1200)
  assert.equal(observado.valor, 1085)
  assert.equal(verificado.valor, null, 'nadie ha verificado el ingreso todavía')
  assert.equal(new Set([declarado.etiqueta, observado.etiqueta, verificado.etiqueta, capacidad.etiqueta]).size, 4)
  assert.ok(/ilustrativ/i.test(capacidad.etiqueta))
  assert.equal(capacidad.cuota, 260.89)
  // El sistema no llama "ingreso" a los depósitos, y la observación deja el ingreso como no verificado.
  assert.equal(CORE.campos.find((c) => c.id === 'ingreso').label, 'Depósitos observados')
  for (const o of Object.values(CORE.observaciones)) assert.ok(/Ingreso sin verificar/.test(o), o)
  assert.ok(/declarado/.test(HALLAZGOS[1].a.valor) && /depósitos/.test(HALLAZGOS[1].b.valor))
})

test('la estimación de la visita de campo no se presenta como ingreso verificado', () => {
  const margen = VISITA.flujo.at(-1)
  assert.ok(/estimad/i.test(margen.k), margen.k)
  assert.ok(/no (es )?un ingreso verificado/i.test(margen.nota), margen.nota)
  const [ventas, costo, gastos] = VISITA.flujo.slice(0, 3).map((f) => Number(f.v.replace(/[^\d]/g, '')))
  assert.equal(ventas - costo - gastos, margen.valor)
})

test('Jorge tiene su propio crédito: su cuota no es la de Carlos', () => {
  assert.equal(JORGE.cuota, cuotaFija(JORGE.monto, JORGE.tasa, JORGE.plazo))
  assert.notEqual(JORGE.cuota, INGRESOS_CARLOS.capacidad.cuota)
  assert.equal(JORGE.cuotaTexto, dolaresEnPalabras(JORGE.cuota))
  assert.equal(JORGE.cuotaTexto, 'ciento noventa y cinco dólares con un centavo')
})

test('cobranza por WhatsApp y llamada en vivo usan los mismos datos de Jorge', () => {
  const caso = buildCaso(new Date(2026, 11, 15))
  assert.equal(caso.socio, COBRANZA.socio)
  assert.equal(caso.operacion, COBRANZA.operacion)
  assert.equal(`$${caso.cuota.toFixed(2)}`, COBRANZA.cuota)
  assert.equal(caso.puntuales + 1, Number(caso.numeroCuota.split(' ')[0]))
  assert.ok(COBRANZA.saludo.includes(COBRANZA.cuota) && COBRANZA.confirmacion.includes(COBRANZA.cuota))
  assert.equal(COBRANZA.acuerdo.find((x) => x.id === 'monto').valor, COBRANZA.cuota)
  assert.equal(COBRANZA.politica, caso.politica)
})

test('fechas de la cobranza por WhatsApp: vence el 3, día 8 de mora, paga el viernes 18', () => {
  const vencio = new Date(2026, 11, 3)
  const hoy = new Date(vencio.getTime() + JORGE.diasMora * 864e5)
  const pago = new Date(2026, 11, 18)
  assert.equal(pago.getDay(), 5, 'el 18/12/2026 es viernes')
  assert.ok((pago - hoy) / 864e5 <= JORGE.diasTolerancia)
  assert.equal(COBRANZA.resumen.find((r) => r.k === 'Venció').v, '03/12/2026')
})

test('cantidades en palabras para la voz', () => {
  assert.equal(dolaresEnPalabras(292.52), 'doscientos noventa y dos dólares con cincuenta y dos centavos')
  assert.equal(dolaresEnPalabras(100), 'cien dólares')
  assert.equal(dolaresEnPalabras(1021.01), 'mil veintiún dólares con un centavo')
})

test('redacción: sin puntuación duplicada ni palabras repetidas en los textos de la interfaz', () => {
  const malos = []
  for (const f of FUENTES) {
    texto(f)
      .split('\n')
      .forEach((linea, i) => {
        if (/^\s*(\/\/|\*|\/\*)/.test(linea)) return
        const cadenas = linea.match(/'(?:[^'\\]|\\.)*'|`(?:[^`\\]|\\.)*`|>[^<>{}]+</g) ?? []
        for (const c of cadenas) {
          if (/[a-záéíóúñ)]\.\.(?!\.)|,,|;;|\?\?|!!|[¿¡]{2}| ,| \.(?![\d.\w/])|:\s*:/i.test(c.replace(/\$\{[^}]*\}/g, 'x').replace(/\?\?|\?\./g, '')) && !/\.\.\/|\.\.\.|regex|=>|\.\w+\(/.test(c)) malos.push(`${f}:${i + 1} ${c.slice(0, 80)}`)
          if (/(?<![\wáéíóúñ])(de|la|el|que|en|los|las|un|una|con|por|para|se|su|al|del) \1(?![\wáéíóúñ])/i.test(c)) malos.push(`${f}:${i + 1} repetida: ${c.slice(0, 80)}`)
        }
      })
  }
  assert.deepEqual(malos, [])
})
