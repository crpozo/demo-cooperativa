// Cálculos del asistente gerencial. Cada respuesta (indicadores, gráfico, tabla y resumen) sale del
// mismo escenario financiero que muestra el tablero de Gerencia (`ecosistema/datos/modelo.js`).

import { CORTE, OFICIALES, oficial } from '../ecosistema/datos/institucion.js'
import { EN_PERIODO, ULTIMOS_MESES, atrasadas48, colocacionMensual, crecimientoProductos, nombreOficial, tablero } from '../ecosistema/datos/indicadores.js'
import { CATEGORIAS } from '../ecosistema/datos/marketplace.js'
import {
  ACTUAL,
  ESTADOS_ABIERTOS,
  PERIODOS,
  POLIMARKET,
  PRODUCTOS,
  QUINCENAS,
  REFERENCIAS,
  SOLICITUDES_ABIERTAS,
  cartera,
  colocado,
  fmt,
  metaEn,
  operacionesEn,
  periodo as periodoDe,
  polimarket,
  producto,
  rendimientoOficiales,
  textoVentana,
  ventana,
} from '../ecosistema/datos/modelo.js'

export { fmt }
export const nombreProducto = (id) => producto(id)?.nombre

export const FILTROS_BASE = { periodo: 'quincena', producto: 'todos', oficial: 'todos', por: 'tiempo' }

/** Qué filtros tienen sentido en cada tema (los demás no se muestran). */
export const TEMAS = {
  meta: { reporte: 'Meta de colocación', pregunta: '¿Cómo estamos frente a la meta de colocación?', usa: ['periodo', 'oficial', 'por'], por: ['tiempo', 'oficial', 'producto'], base: {} },
  productos: { reporte: 'Crecimiento por producto', pregunta: '¿Qué productos presentan mayor crecimiento?', usa: ['periodo'], base: { periodo: 'anio', por: 'producto' } },
  oficiales: { reporte: 'Solicitudes por oficial', pregunta: '¿Qué oficiales tienen más solicitudes pendientes?', usa: ['oficial', 'por'], por: ['oficial', 'estado'], base: { por: 'oficial' } },
  mora: { reporte: 'Morosidad', pregunta: '¿Cómo evolucionó la morosidad este trimestre?', usa: ['periodo', 'producto', 'por'], por: ['tiempo', 'producto'], base: { periodo: 'trimestre' } },
  polimarket: { reporte: 'Crédito desde PoliMarket', pregunta: '¿Cuánto crédito se originó desde PoliMarket?', usa: ['periodo', 'por'], por: ['categoria', 'tiempo'], base: { periodo: 'anio', por: 'categoria' } },
  ahorro: { reporte: 'Ahorro de los socios', pregunta: '¿Cuánto han ahorrado los socios con los convenios?', usa: ['periodo'], base: { periodo: 'anio', por: 'proveedor' } },
  atrasadas: { reporte: 'Solicitudes sin atención', pregunta: '¿Qué solicitudes llevan más de 48 horas sin atención?', usa: ['oficial'], base: { por: 'oficial' } },
  informe: { reporte: 'Informe al consejo', pregunta: 'Prepara un informe para el consejo de administración.', usa: [], base: {} },
}
export const ORDEN = ['meta', 'productos', 'oficiales', 'mora', 'polimarket', 'ahorro', 'atrasadas', 'informe']
export const POR = { tiempo: 'Por mes', oficial: 'Por oficial', producto: 'Por producto', estado: 'Por estado', categoria: 'Por categoría' }
export const OPCIONES_PERIODO = PERIODOS.map((p) => ({ id: p.id, label: p.nombre }))

/** Deja los filtros en valores válidos para el tema. */
export function normalizar(tema, filtros) {
  const t = TEMAS[tema]
  const f = { ...FILTROS_BASE, ...t.base, ...filtros }
  if (!PERIODOS.some((p) => p.id === f.periodo)) f.periodo = 'quincena'
  if (!t.usa.includes('producto') || !PRODUCTOS.some((p) => p.id === f.producto)) f.producto = 'todos'
  if (!t.usa.includes('oficial') || !OFICIALES.some((o) => o.id === f.oficial)) f.oficial = 'todos'
  if (t.por && !t.por.includes(f.por)) f.por = t.por[0]
  if (!t.por) f.por = t.base.por ?? 'tiempo'
  if (f.por === 'oficial' && tema === 'meta') f.oficial = 'todos'
  if (f.por === 'producto' && tema === 'mora') f.producto = 'todos'
  return f
}

const FUENTE = {
  colocacion: 'Desembolsos de crédito y plan de colocación (escenario financiero simulado)',
  cartera: 'Saldos de cartera por producto y tramo de atraso (escenario financiero simulado)',
  solicitudes: 'Solicitudes de crédito en trámite (escenario financiero simulado)',
  polimarket: 'Uso de PoliMarket y convenios hipotéticos (escenario simulado)',
}
const rotulo = (f) => `${periodoDe(f.periodo).nombre.toLowerCase()} · ${textoVentana(f.periodo)}`

function meta(f) {
  const v = ventana(f.periodo)
  const of = f.oficial !== 'todos' ? f.oficial : undefined
  const real = colocado(v.actual, { oficial: of })
  const objetivo = metaEn(v.actual, of)
  const x = real / objetivo
  const anterior = colocado(v.previo, { oficial: of })
  const ofs = rendimientoOficiales(f.periodo)
  const quien = of ? ` de ${nombreOficial(of)}` : ''
  let chart
  let tabla
  if (f.por === 'oficial') {
    const xs = [...ofs].sort((a, b) => b.cumplimiento - a.cumplimiento)
    chart = { tipo: 'barras', unidad: 'pct', serie: 'Cumplimiento de meta', datos: xs.map((o) => ({ x: o.nombre, y: o.cumplimiento })) }
    tabla = { cols: ['Oficial', 'Colocado', 'Meta', 'Cumplimiento'], filas: xs.map((o) => [o.nombre, fmt.M(o.monto), fmt.M(o.meta), fmt.pct(o.cumplimiento, 0)]) }
  } else if (f.por === 'producto') {
    const xs = PRODUCTOS.map((p) => ({ x: p.nombre, y: colocado(v.actual, { producto: p.id, oficial: of }) })).sort((a, b) => b.y - a.y)
    chart = { tipo: 'barras', unidad: 'M', serie: 'Colocado', datos: xs }
    tabla = { cols: ['Producto', 'Colocado', 'Participación'], filas: xs.map((p) => [p.x, fmt.M(p.y), fmt.pct(p.y / (real || 1), 1)]) }
  } else {
    const ms = of
      ? ULTIMOS_MESES.map((m) => { const real = colocado(m.qs, { oficial: of }); const objetivo = metaEn(m.qs, of); return { mes: m.corto + (m.parcial ? '*' : ''), largo: m.largo, real, meta: objetivo, cumplimiento: real / objetivo } })
      : colocacionMensual()
    chart = { tipo: 'linea', unidad: 'pct', serie: 'Cumplimiento mensual de la meta', datos: ms.map((m) => ({ x: m.mes, y: m.cumplimiento })) }
    tabla = { cols: ['Mes', 'Colocado', 'Meta', 'Cumplimiento'], filas: ms.map((m) => [m.largo, fmt.M(m.real), fmt.M(m.meta), fmt.pct(m.cumplimiento, 0)]) }
  }
  const mejor = [...ofs].sort((a, b) => b.cumplimiento - a.cumplimiento)[0]
  const peor = [...ofs].sort((a, b) => a.cumplimiento - b.cumplimiento)[0]
  return {
    titulo: `Colocación frente a la meta${quien}`,
    periodo: rotulo(f),
    kpis: [
      { label: 'Colocado', value: fmt.M(real), note: `${operacionesEn(v.actual, { oficial: of }).length} operaciones` },
      { label: 'Meta del periodo', value: fmt.M(objetivo), note: 'Plan interno simulado' },
      { label: 'Cumplimiento', value: fmt.pct(x, 0), note: x >= 1 ? 'Meta alcanzada' : `Faltan ${fmt.M(objetivo - real)}`, tone: x >= 1 ? 'green' : x < 0.9 ? 'red' : undefined },
      { label: 'Frente al periodo anterior', value: fmt.var(real / anterior - 1), note: `Antes ${fmt.M(anterior)}`, tone: real >= anterior ? 'green' : 'red' },
    ],
    chart,
    tabla,
    resumen: `${of ? `${nombreOficial(of)} colocó` : 'La Cooperativa colocó'} ${fmt.M(real)} ${EN_PERIODO[f.periodo]}, el ${fmt.pct(x, 0)} de la meta de ${fmt.M(objetivo)} y ${fmt.var(real / anterior - 1)} frente al periodo anterior.${of ? '' : ` Por oficial, el mayor cumplimiento es de ${mejor.nombre} (${fmt.pct(mejor.cumplimiento, 0)}) y el menor, de ${peor.nombre} (${fmt.pct(peor.cumplimiento, 0)}).`}`,
    observaciones: [x < 1 ? `Para cerrar la brecha faltan ${fmt.M(objetivo - real)} en desembolsos.` : 'La meta del periodo está cubierta.', !of && peor.cumplimiento < 0.9 ? `${peor.nombre} está por debajo del 90 % de su meta: conviene revisar su cartera de solicitudes pendientes.` : null].filter(Boolean),
    fuentes: [FUENTE.colocacion],
  }
}

function productos(f) {
  const xs = crecimientoProductos(f.periodo)
  const masUsd = [...xs].sort((a, b) => b.aumento - a.aumento)[0]
  return {
    titulo: 'Crecimiento de la cartera por producto',
    periodo: rotulo(f),
    kpis: [
      { label: 'Mayor crecimiento', value: xs[0].nombre, note: fmt.var(xs[0].crecimiento), tone: 'green' },
      { label: 'Mayor aumento en dólares', value: masUsd.nombre, note: `+${fmt.M(masUsd.aumento)}` },
      { label: 'Menor crecimiento', value: xs.at(-1).nombre, note: fmt.var(xs.at(-1).crecimiento) },
      { label: 'Cartera total', value: fmt.M(cartera().saldo), note: fmt.var(cartera().saldo / cartera(ventana(f.periodo).inicio).saldo - 1) },
    ],
    chart: { tipo: 'barras', unidad: 'var', serie: `Crecimiento del saldo ${EN_PERIODO[f.periodo]}`, datos: xs.map((p) => ({ x: p.nombre, y: p.crecimiento })) },
    tabla: { cols: ['Producto', 'Saldo inicial', 'Saldo al corte', 'Aumento', 'Crecimiento', 'Colocado'], filas: xs.map((p) => [p.nombre, fmt.M(p.antes), fmt.M(p.hoy), fmt.M(p.aumento), fmt.var(p.crecimiento), fmt.M(p.colocado)]) },
    resumen: `${EN_PERIODO[f.periodo].replace(/^en/, 'En')}, el producto que más creció es ${xs[0].nombre.toLowerCase()} (${fmt.var(xs[0].crecimiento)}), seguido de ${xs[1].nombre.toLowerCase()} (${fmt.var(xs[1].crecimiento)}). En dólares, el mayor aumento es de ${masUsd.nombre.toLowerCase()}: ${fmt.M(masUsd.aumento)}. El de menor crecimiento es ${xs.at(-1).nombre.toLowerCase()} (${fmt.var(xs.at(-1).crecimiento)}).`,
    observaciones: [`${masUsd.nombre} explica la mayor parte del aumento de la cartera.`],
    fuentes: [FUENTE.cartera, FUENTE.colocacion],
  }
}

function oficiales(f) {
  const of = f.oficial !== 'todos' ? f.oficial : null
  const xs = SOLICITUDES_ABIERTAS.filter((s) => !of || s.oficial === of)
  const atr = xs.filter((s) => s.horasSinAtencion > 48)
  const grupos =
    f.por === 'estado'
      ? ESTADOS_ABIERTOS.map((e) => { const g = xs.filter((s) => s.estado === e); return { x: e, y: g.length, atr: g.filter((s) => s.horasSinAtencion > 48).length } })
      : [...OFICIALES.map((o) => ({ id: o.id, x: o.nombre })), ...(of ? [] : [{ id: null, x: 'Sin asignar' }])].filter((o) => !of || o.id === of).map((o) => { const g = xs.filter((s) => s.oficial === o.id); return { x: o.x, y: g.length, atr: g.filter((s) => s.horasSinAtencion > 48).length } }).sort((a, b) => b.y - a.y)
  const top = grupos[0]
  return {
    titulo: of ? `Solicitudes pendientes de ${nombreOficial(of)}` : 'Solicitudes pendientes por oficial',
    periodo: `Al corte del ${CORTE.texto}`,
    kpis: [
      { label: 'Solicitudes en trámite', value: fmt.n(xs.length), note: fmt.M(xs.reduce((s, x) => s + x.monto, 0)) },
      { label: 'Más de 48 h sin atención', value: fmt.n(atr.length), note: xs.length ? `${fmt.pct(atr.length / xs.length, 0)} del total` : '—', tone: atr.length ? 'red' : 'green' },
      { label: f.por === 'estado' ? 'Estado con más casos' : 'Con más pendientes', value: top?.x ?? '—', note: top ? `${top.y} solicitudes` : '' },
      { label: 'Sin oficial asignado', value: fmt.n(xs.filter((s) => !s.oficial).length), note: 'Pendientes de revisión' },
    ],
    chart: { tipo: 'barras', unidad: 'n', serie: 'Solicitudes en trámite', datos: grupos.map((g) => ({ x: g.x, y: g.y })) },
    tabla: { cols: [f.por === 'estado' ? 'Estado' : 'Oficial', 'En trámite', 'Más de 48 h'], filas: grupos.map((g) => [g.x, fmt.n(g.y), fmt.n(g.atr)]) },
    resumen: of
      ? `${nombreOficial(of)} tiene ${xs.length} solicitudes en trámite; ${atr.length} llevan más de 48 horas sin atención.`
      : `Hay ${xs.length} solicitudes en trámite. ${top.x === 'Sin asignar' ? 'El grupo más grande está sin oficial asignado' : `${top.x} tiene más pendientes`} (${top.y}). ${atr.length} superan las 48 horas sin atención.`,
    observaciones: [atr.length ? `Priorizar las ${atr.length} solicitudes con más de 48 horas sin atención.` : null].filter(Boolean),
    fuentes: [FUENTE.solicitudes],
  }
}

function mora(f) {
  const v = ventana(f.periodo)
  const prods = f.producto !== 'todos' ? [f.producto] : undefined
  const hoy = cartera(ACTUAL, prods)
  const ini = cartera(v.inicio, prods)
  const desde = Math.min(v.inicio, ACTUAL - 6)
  const qs = Array.from({ length: ACTUAL - desde + 1 }, (_, i) => desde + i)
  const porProducto = PRODUCTOS.map((p) => ({ x: p.nombre, hoy: cartera(ACTUAL, [p.id]).morosidad, antes: cartera(v.inicio, [p.id]).morosidad })).sort((a, b) => b.hoy - b.antes - (a.hoy - a.antes))
  const dif = hoy.morosidad - ini.morosidad
  const quien = f.producto !== 'todos' ? ` ${producto(f.producto).del}` : ''
  return {
    titulo: `Morosidad${quien}`,
    periodo: rotulo(f),
    kpis: [
      { label: 'Morosidad al corte', value: fmt.pct(hoy.morosidad, 2), note: `Tolerancia interna ${fmt.pct(REFERENCIAS.morosidad, 1)}`, tone: hoy.morosidad > REFERENCIAS.morosidad ? 'red' : 'green' },
      { label: `Cambio ${EN_PERIODO[f.periodo]}`, value: fmt.pp(dif), note: `Era ${fmt.pct(ini.morosidad, 2)}`, tone: dif > 0 ? 'red' : 'green' },
      { label: 'Cartera improductiva', value: fmt.M(hoy.improductiva), note: `De ${fmt.M(hoy.saldo)} de cartera` },
      { label: 'Cobertura', value: fmt.pct(hoy.cobertura, 1), note: `Provisiones ${fmt.M(hoy.provisiones)}`, tone: hoy.cobertura >= REFERENCIAS.cobertura ? 'green' : 'red' },
    ],
    chart:
      f.por === 'producto'
        ? { tipo: 'barras', unidad: 'pct', serie: 'Morosidad al corte', datos: [...porProducto].sort((a, b) => b.hoy - a.hoy).map((p) => ({ x: p.x, y: p.hoy })) }
        : { tipo: 'linea', unidad: 'pct', serie: 'Morosidad por quincena', datos: qs.map((q) => ({ x: QUINCENAS[q].corto, y: cartera(q, prods).morosidad })) },
    tabla: f.por === 'producto' ? { cols: ['Producto', 'Al inicio', 'Al corte', 'Cambio'], filas: porProducto.map((p) => [p.x, fmt.pct(p.antes, 2), fmt.pct(p.hoy, 2), fmt.pp(p.hoy - p.antes)]) } : { cols: ['Quincena', 'Cartera', 'Improductiva', 'Morosidad'], filas: qs.map((q) => { const c = cartera(q, prods); return [QUINCENAS[q].largo, fmt.M(c.saldo), fmt.M(c.improductiva), fmt.pct(c.morosidad, 2)] }) },
    resumen: `La morosidad${quien} está en ${fmt.pct(hoy.morosidad, 2)}: ${fmt.M(hoy.improductiva)} improductivos sobre ${fmt.M(hoy.saldo)} de cartera. ${Math.abs(dif) < 0.0003 ? `Se mantiene estable ${EN_PERIODO[f.periodo]}` : `${dif > 0 ? 'Subió' : 'Bajó'} ${fmt.pp(Math.abs(dif)).replace('+', '')} ${EN_PERIODO[f.periodo]}`}.${f.producto === 'todos' ? ` El mayor aumento es ${producto(PRODUCTOS.find((p) => p.nombre === porProducto[0].x).id).del} (${fmt.pp(porProducto[0].hoy - porProducto[0].antes)}).` : ''} La cobertura es de ${fmt.pct(hoy.cobertura, 1)}.`,
    observaciones: [hoy.morosidad > REFERENCIAS.morosidad ? `La morosidad supera la tolerancia interna en ${fmt.pp(hoy.morosidad - REFERENCIAS.morosidad)}.` : 'La morosidad está dentro de la tolerancia interna.', dif > 0.001 ? 'Conviene reforzar la cobranza preventiva en las operaciones de 1 a 30 días.' : null].filter(Boolean),
    fuentes: [FUENTE.cartera],
  }
}

function pmCredito(f) {
  const pm = polimarket(f.periodo)
  const v = ventana(f.periodo)
  const total = colocado(v.actual)
  const porCat = CATEGORIAS.map((c) => ({ x: c.nombre, y: pm.ops.filter((o) => o.categoria === c.id).reduce((s, o) => s + o.monto, 0), n: pm.ops.filter((o) => o.categoria === c.id).length })).filter((c) => c.y > 0).sort((a, b) => b.y - a.y)
  const porQ = POLIMARKET.filter((x) => v.actual.includes(x.q)).map((x) => ({ x: QUINCENAS[x.q].corto, y: operacionesEn([x.q], { canal: 'polimarket' }).reduce((s, o) => s + o.monto, 0) }))
  return {
    titulo: 'Crédito originado en PoliMarket',
    periodo: rotulo(f),
    kpis: [
      { label: 'Colocación originada', value: fmt.M(pm.colocacion), note: `${fmt.pct(pm.colocacion / (total || 1), 1)} de la colocación total` },
      { label: 'Créditos desembolsados', value: fmt.n(pm.creditos), note: `De ${fmt.n(pm.solicitudes)} solicitudes` },
      { label: 'Conversión', value: fmt.pct(pm.conversion, 0), note: 'Créditos ÷ solicitudes' },
      { label: 'Frente al periodo anterior', value: pm.colocacionPrevio ? fmt.var(pm.colocacion / pm.colocacionPrevio - 1) : '—', note: pm.colocacionPrevio ? `Antes ${fmt.M(pm.colocacionPrevio)}` : 'Sin actividad previa' },
    ],
    chart: f.por === 'tiempo' ? { tipo: 'linea', unidad: 'M', serie: 'Colocación originada por quincena', datos: porQ } : { tipo: 'barras', unidad: 'M', serie: 'Colocación originada', datos: porCat.map((c) => ({ x: c.x, y: c.y })) },
    tabla: f.por === 'tiempo' ? { cols: ['Quincena', 'Colocado'], filas: porQ.map((q) => [q.x, fmt.M(q.y)]) } : { cols: ['Categoría', 'Créditos', 'Colocado'], filas: porCat.map((c) => [c.x, fmt.n(c.n), fmt.M(c.y)]) },
    resumen: `PoliMarket originó ${fmt.n(pm.creditos)} créditos por ${fmt.M(pm.colocacion)} ${EN_PERIODO[f.periodo]}, el ${fmt.pct(pm.colocacion / (total || 1), 1)} de la colocación de la Cooperativa (ya incluido en el total). ${porCat.length ? `La categoría con más financiamiento es ${porCat[0].x.toLowerCase()} (${fmt.M(porCat[0].y)}).` : ''} Los convenios son hipotéticos.`,
    observaciones: ['La colocación de PoliMarket no se suma por separado: forma parte de la colocación total.'],
    fuentes: [FUENTE.polimarket, FUENTE.colocacion],
  }
}

function ahorro(f) {
  const pm = polimarket(f.periodo)
  const xs = [...pm.porAliado].sort((a, b) => b.ahorro - a.ahorro)
  return {
    titulo: 'Ahorro de los socios con los convenios',
    periodo: rotulo(f),
    kpis: [
      { label: 'Ahorro estimado', value: fmt.usd(pm.ahorro), note: 'Frente al precio comercial', tone: 'green' },
      { label: 'Beneficios utilizados', value: fmt.n(pm.beneficios), note: `${fmt.n(pm.usuarios)} socios usuarios` },
      { label: 'Ahorro por socio usuario', value: fmt.usd(pm.ahorro / (pm.usuarios || 1)), note: 'Promedio' },
      { label: 'Proveedor con más ahorro', value: xs[0]?.aliado.nombre ?? '—', note: xs[0] ? fmt.usd(xs[0].ahorro) : '' },
    ],
    chart: { tipo: 'barras', unidad: 'M', serie: 'Ahorro generado', datos: xs.map((a) => ({ x: a.aliado.nombre, y: a.ahorro })) },
    tabla: { cols: ['Proveedor', 'Beneficios', 'Financiamientos', 'Ahorro'], filas: xs.map((a) => [a.aliado.nombre, fmt.n(a.beneficios), fmt.n(a.financiamientos), fmt.usd(a.ahorro)]) },
    resumen: `Los socios ahorraron ${fmt.usd(pm.ahorro)} ${EN_PERIODO[f.periodo]} con ${fmt.n(pm.beneficios)} beneficios y ${fmt.n(pm.creditos)} compras financiadas. El proveedor con más ahorro es ${xs[0]?.aliado.nombre}. Los planes mensuales se valoran por 12 meses; los convenios son hipotéticos.`,
    observaciones: ['El ahorro es la diferencia entre precio comercial y precio para socios (supuesto de la demostración).'],
    fuentes: [FUENTE.polimarket],
  }
}

function atrasadas(f) {
  const of = f.oficial !== 'todos' ? f.oficial : null
  const xs = atrasadas48().filter((s) => !of || s.oficial === of)
  const porOf = [...OFICIALES.map((o) => ({ id: o.id, x: o.nombre })), { id: null, x: 'Sin asignar' }].map((o) => ({ x: o.x, y: xs.filter((s) => s.oficial === o.id).length })).filter((o) => o.y > 0).sort((a, b) => b.y - a.y)
  return {
    titulo: `Solicitudes con más de 48 horas sin atención${of ? ` · ${nombreOficial(of)}` : ''}`,
    periodo: `Al corte del ${CORTE.texto}`,
    kpis: [
      { label: 'Solicitudes', value: fmt.n(xs.length), note: fmt.M(xs.reduce((s, x) => s + x.monto, 0)), tone: xs.length ? 'red' : 'green' },
      { label: 'La más antigua', value: xs[0] ? `${xs[0].horasSinAtencion} h` : '—', note: xs[0] ? xs[0].ref : '' },
      { label: 'Esperan documentos', value: fmt.n(xs.filter((s) => s.estado === 'Documentos incompletos').length), note: 'Del socio' },
      { label: 'Sin oficial asignado', value: fmt.n(xs.filter((s) => !s.oficial).length), note: 'Pendientes de revisión' },
    ],
    chart: { tipo: 'barras', unidad: 'n', serie: 'Solicitudes con más de 48 h', datos: porOf },
    tabla: { cols: ['Referencia', 'Socio', 'Oficial', 'Estado', 'Horas'], filas: xs.map((s) => [s.ref, s.socio, nombreOficial(s.oficial), s.estado, `${s.horasSinAtencion} h`]) },
    resumen: xs.length ? `${xs.length} solicitudes llevan más de 48 horas sin atención; la más antigua, ${xs[0].ref}, suma ${xs[0].horasSinAtencion} horas. ${porOf[0] ? `${porOf[0].x} concentra ${porOf[0].y}.` : ''}` : 'No hay solicitudes con más de 48 horas sin atención.',
    observaciones: [xs.some((s) => !s.oficial) ? 'Asignar oficial a las solicitudes pendientes de revisión.' : null, xs.some((s) => s.estado === 'Documentos incompletos') ? 'Enviar recordatorio de documentos a los socios.' : null].filter(Boolean),
    fuentes: [FUENTE.solicitudes],
  }
}

function informe(f) {
  const k = tablero(f.periodo)
  const m = mora({ ...f, periodo: 'anio', por: 'tiempo', producto: 'todos' })
  const a = meta({ ...f, por: 'oficial', oficial: 'todos' })
  const pm = polimarket(f.periodo)
  const s = oficiales(normalizar('oficiales', {}))
  return {
    titulo: 'Informe al consejo de administración',
    periodo: rotulo(f),
    kpis: k.slice(0, 4).map((x) => ({ label: x.nombre, value: x.unidad === 'pct' ? fmt.pct(x.actual, 2) : x.unidad === 'usd' ? fmt.M(x.actual) : fmt.n(x.actual), note: x.referencia.etiqueta, tone: x.referencia.estado === 'cumple' ? 'green' : x.referencia.estado === 'riesgo' ? 'red' : undefined })),
    chart: m.chart,
    tabla: a.tabla,
    resumen: `Al ${CORTE.texto}, la Cooperativa tiene ${fmt.n(k[1].actual)} socios y una cartera de ${fmt.M(cartera().saldo)} con morosidad de ${fmt.pct(k[3].actual, 2)} y cobertura de ${fmt.pct(k[4].actual, 1)}. La colocación ${periodoDe(f.periodo).titulo} fue de ${fmt.M(k[0].actual)} (${k[0].referencia.etiqueta}). PoliMarket originó ${fmt.M(pm.colocacion)} y generó ${fmt.usd(pm.ahorro)} de ahorro para los socios. Hay ${s.kpis[0].value} solicitudes en trámite, ${s.kpis[1].value} con más de 48 horas sin atención.`,
    observaciones: [...m.observaciones, ...a.observaciones.slice(0, 1), ...s.observaciones],
    fuentes: Object.values(FUENTE),
  }
}

const CALCULO = { meta, productos, oficiales, mora, polimarket: pmCredito, ahorro, atrasadas, informe }
export const responder = (tema, filtros) => CALCULO[tema](normalizar(tema, filtros))

/** Preguntas de seguimiento que mantienen el contexto de la respuesta actual. */
export function seguimientos(tema, f) {
  const s = []
  if (tema === 'meta') {
    if (f.por !== 'oficial') s.push({ texto: '¿Y por oficial?', filtros: { por: 'oficial' } })
    if (f.por !== 'producto') s.push({ texto: '¿Qué productos aportan más?', filtros: { por: 'producto' } })
    if (f.periodo !== 'trimestre') s.push({ texto: '¿Y en el trimestre?', filtros: { periodo: 'trimestre' } })
  }
  if (tema === 'productos' && f.periodo !== 'trimestre') s.push({ texto: '¿Y solo en el trimestre?', filtros: { periodo: 'trimestre' } })
  if (tema === 'oficiales') {
    if (f.por !== 'estado') s.push({ texto: '¿En qué estado están?', filtros: { por: 'estado' } })
    s.push({ texto: `¿Y las de ${OFICIALES[0].nombre}?`, filtros: { oficial: OFICIALES[0].id } })
  }
  if (tema === 'mora') {
    if (f.por !== 'producto') s.push({ texto: '¿Y por producto?', filtros: { por: 'producto' } })
    if (f.producto !== 'vehicular') s.push({ texto: '¿Y solo en vehicular?', filtros: { producto: 'vehicular', por: 'tiempo' } })
    if (f.periodo !== 'anio') s.push({ texto: 'Muéstreme los últimos 12 meses.', filtros: { periodo: 'anio' } })
  }
  if (tema === 'polimarket' && f.por !== 'tiempo') s.push({ texto: '¿Cómo evolucionó por quincena?', filtros: { por: 'tiempo' } })
  if (f.oficial && f.oficial !== 'todos') s.push({ texto: 'Vuelva a todos los oficiales.', filtros: { oficial: 'todos' } })
  return s.slice(0, 4)
}

const sinTildes = (t) => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
const CLAVES = {
  informe: /informe|consejo|reporte para/,
  atrasadas: /48|sin atencion|demorad|retras/,
  oficiales: /oficial|pendiente/,
  ahorro: /ahorr|convenio/,
  polimarket: /polimarket|marketplace/,
  mora: /vencid|mora|morosidad|improductiv|cobertura/,
  productos: /producto|crecimiento|crecio|crecieron/,
  meta: /meta|coloca|desembols/,
}

/**
 * Consulta guiada: reconoce el tema y los filtros por palabras clave. Si la frase no nombra un
 * tema, se toma como seguimiento de la respuesta actual. No es un asistente de texto libre.
 */
export function interpretar(texto, actual) {
  const t = sinTildes(texto)
  const tema = Object.keys(CLAVES).find((k) => CLAVES[k].test(t))
  const f = {}
  if (/quincena/.test(t)) f.periodo = 'quincena'
  else if (/trimestre|tres meses/.test(t)) f.periodo = 'trimestre'
  else if (/12 meses|doce meses|ano|anual/.test(t)) f.periodo = 'anio'
  else if (/\bmes\b|este mes/.test(t)) f.periodo = 'mes'
  const p = [['micro', /microcredito|micro\b/], ['consumo', /consumo/], ['vehicular', /vehicul|auto|carro/], ['inmobiliario', /inmobiliari|vivienda|hipotec/]].find(([, re]) => re.test(t))
  if (p && tema !== 'productos') f.producto = p[0]
  const o = OFICIALES.find((x) => t.includes(sinTildes(x.nombre)) || t.includes(sinTildes(x.nombre.split(' ')[0]).toLowerCase()) && t.includes(sinTildes(x.nombre.split(' ')[1]).toLowerCase()))
  if (o) f.oficial = o.id
  if (/por oficial|que oficiales|cada oficial/.test(t)) f.por = 'oficial'
  else if (/por producto/.test(t)) f.por = 'producto'
  else if (/por estado/.test(t)) f.por = 'estado'
  else if (/por categoria/.test(t)) f.por = 'categoria'
  else if (/evolucion|por mes|tendencia|por quincena/.test(t)) f.por = 'tiempo'
  if (tema) return { tema, filtros: f, seguimiento: false }
  if (actual && Object.keys(f).length) return { tema: actual.tema === 'informe' ? 'meta' : actual.tema, filtros: { ...actual.filtros, ...f }, seguimiento: true }
  return null
}

/** Pregunta en lenguaje natural para una consulta que llega con contexto desde el tablero. */
export function preguntaCon(tema, f = {}) {
  const per = f.periodo ? EN_PERIODO[f.periodo] : null
  if (tema === 'mora' && f.producto && f.producto !== 'todos') return `¿Cómo evolucionó la morosidad ${producto(f.producto).del} ${per ?? 'este trimestre'}?`
  if (tema === 'mora' && per) return `¿Cómo evolucionó la morosidad ${per}?`
  if (tema === 'oficiales' && f.oficial && f.oficial !== 'todos') return `¿Qué solicitudes pendientes tiene ${nombreOficial(f.oficial)}?`
  if (tema === 'meta' && f.oficial && f.oficial !== 'todos') return `¿Cómo va ${nombreOficial(f.oficial)} frente a su meta ${per ?? ''}?`.replace(' ?', '?')
  if (tema === 'meta' && per) return `¿Cómo estamos frente a la meta de colocación ${per}?`
  return TEMAS[tema].pregunta
}

export const nombreOficialDe = (id) => (id === 'todos' ? 'Todos los oficiales' : oficial(id)?.nombre)
