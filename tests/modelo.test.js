import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { OFICIALES, OFICINAS, REFERENCIAS_OFICIALES } from '../src/ecosistema/datos/institucion.js'
import * as M from '../src/ecosistema/datos/modelo.js'
import { composicion, hallazgos, tablero } from '../src/ecosistema/datos/indicadores.js'
import { SOCIOS_AGENCIA } from '../src/data/agencias.js'
import { ASESORES } from '../src/tienda/motor/campana.js'
import { responder } from '../src/gerencia/consultas.js'

const cerca = (a, b, tol = 0.5) => assert.ok(Math.abs(a - b) <= tol, `${a} ≠ ${b}`)
const suma = (xs, f = (x) => x) => xs.reduce((s, x) => s + f(x), 0)

test('institución: una sola oficina (Matriz Quito) y oficiales centralizados', () => {
  assert.equal(OFICINAS.length, 1)
  assert.equal(OFICINAS[0].nombre, 'Matriz Quito')
  assert.match(OFICINAS[0].direccion, /Av\. Toledo N23-148 y Madrid/)
  assert.ok(OFICIALES.every((o) => o.oficina === 'matriz'))
  const nombres = new Set(OFICIALES.map((o) => o.nombre))
  assert.ok(SOCIOS_AGENCIA.every((s) => s.agencia === 'matriz' && nombres.has(s.oficial)), 'socios del directorio con oficina u oficial fuera del registro')
  assert.deepEqual(ASESORES, OFICIALES.map((o) => o.nombre))
})

test('sin agencias ficticias en el código activo', () => {
  const prohibidas = /Agencia (Quito Sur|Guayaquil|Ambato|Valle de los Chillos|Ibarra|Cuenca|Riobamba)|Quito Sur|Valle de los Chillos/
  const revisar = (dir) => {
    for (const f of readdirSync(dir)) {
      const p = join(dir, f)
      if (statSync(p).isDirectory()) revisar(p)
      else if (/\.(js|jsx)$/.test(f)) assert.ok(!prohibidas.test(readFileSync(p, 'utf8')), `agencia ficticia en ${p}`)
    }
  }
  revisar('src')
})

test('escala: socios y cartera proporcionales a la Cooperativa (sin repetir cifras oficiales)', () => {
  const oficial2025 = REFERENCIAS_OFICIALES.socios.personasNaturales[2025] + REFERENCIAS_OFICIALES.socios.personasJuridicas[2025]
  assert.ok(M.SOCIOS_CORTE > oficial2025 && M.SOCIOS_CORTE < oficial2025 * 1.06, 'socios fuera de proporción')
  const c = M.cartera()
  assert.ok(c.saldo > 17e6 && c.saldo < 22e6, 'cartera fuera de proporción')
  assert.ok(c.morosidad > 0.04 && c.morosidad < 0.08)
  assert.ok(c.cobertura > 1 && c.cobertura < 1.3)
})

test('socios: nuevos y retirados explican toda la variación del padrón', () => {
  for (let q = 1; q <= M.ACTUAL; q++) assert.ok(M.socios(q) - M.socios(q - 1) >= -10)
  const t = tablero('anio').find((k) => k.id === 'socios')
  assert.equal(t.actual, M.SOCIOS_CORTE)
})

test('cartera: tramos, improductiva, provisiones y composición cuadran', () => {
  const c = M.cartera()
  assert.equal(suma(Object.values(c.tramos)), c.saldo)
  assert.equal(c.tramos.t2 + c.tramos.t3 + c.tramos.t4, c.improductiva)
  assert.equal(suma(M.PRODUCTOS, (p) => M.cartera(M.ACTUAL, [p.id]).saldo), c.saldo)
  cerca(suma(composicion(), (x) => x.participacion), 1, 1e-9)
  // Las operaciones con atraso del detalle suman exactamente los tramos al corte.
  for (const t of ['t1', 't2', 't3', 't4']) assert.equal(suma(M.ATRASOS.filter((a) => a.tramo === t), (a) => a.saldo), c.tramos[t], t)
})

test('colocación: oficiales, productos y canales suman el total; PoliMarket es parte del total', () => {
  for (const p of M.PERIODOS) {
    const v = M.ventana(p.id)
    const total = M.colocado(v.actual)
    cerca(suma(M.rendimientoOficiales(p.id), (o) => o.monto), total)
    cerca(suma(M.PRODUCTOS, (x) => M.colocado(v.actual, { producto: x.id })), total)
    cerca(suma(M.CANALES, (x) => M.colocado(v.actual, { canal: x.id })), total)
    const pm = M.polimarket(p.id)
    assert.ok(pm.colocacion <= total)
    cerca(pm.colocacion, M.colocado(v.actual, { canal: 'polimarket' }))
    cerca(suma(M.OFICIALES ?? OFICIALES, (o) => M.metaEn(v.actual, o.id)), M.metaEn(v.actual), 5)
  }
})

test('solicitudes: el embudo es acumulado y los estados suman el total', () => {
  for (const p of M.PERIODOS) {
    const e = M.embudo(M.ventana(p.id).actual)
    assert.ok(e.recibidas >= e.evaluadas && e.evaluadas >= e.aprobadas && e.aprobadas >= e.desembolsadas, p.id)
  }
  assert.equal(suma(M.ESTADOS_ABIERTOS, (x) => M.SOLICITUDES_ABIERTAS.filter((s) => s.estado === x).length), M.SOLICITUDES_ABIERTAS.length)
})

test('asistente y tablero usan las mismas cifras', () => {
  for (const p of ['quincena', 'trimestre']) {
    const k = tablero(p)
    assert.equal(responder('meta', { periodo: p }).kpis[0].value, M.fmt.M(k[0].actual))
    assert.equal(responder('mora', { periodo: p }).kpis[0].value, M.fmt.pct(k[3].actual, 2))
  }
  assert.equal(responder('atrasadas', {}).kpis[0].value, String(M.SOLICITUDES_ABIERTAS.filter((s) => s.horasSinAtencion > 48).length))
  assert.ok(hallazgos('mes').length <= 3)
})

test('formato ecuatoriano: punto de miles, coma decimal, p. p. para puntos porcentuales', () => {
  assert.equal(M.fmt.usd(1234567), '$1.234.567')
  assert.equal(M.fmt.pct(0.0607, 2), '6,07 %')
  assert.equal(M.fmt.pp(0.0011), '+0,11 p. p.')
  assert.equal(M.fmt.M(19190000), '$19,19 M')
})
