// Cálculos del asistente gerencial. Cada respuesta (indicadores, gráfico, tabla y resumen)
// sale de aplicar los filtros al mismo conjunto de datos ficticio de `datos.js`.

import { AGENCIAS, CORTE, CREDITOS, DATOS, DEPOSITOS, ESTADOS_SOLICITUD, MESES, PRODUCTOS, ULTIMO } from './datos.js'

const suma = (filas, campo) => filas.reduce((s, f) => s + f[campo], 0)
const nombreAgencia = (id) => AGENCIAS.find((a) => a.id === id)?.nombre.replace('Agencia ', '') ?? 'Todas las agencias'
const nombreProducto = (id) => PRODUCTOS.find((p) => p.id === id)?.label
const esCredito = (id) => CREDITOS.some((p) => p.id === id)
const esDeposito = (id) => DEPOSITOS.some((p) => p.id === id)

export const fmt = {
  M: (v) => (Math.abs(v) < 1e6 ? `$${Math.round(v / 1000).toLocaleString('en-US')} mil` : `$${(v / 1e6).toFixed(2)} M`),
  usd: (v) => `$${Math.round(v).toLocaleString('en-US')}`,
  pct: (v, d = 2) => `${v.toFixed(d)}%`,
  pp: (v) => `${v >= 0 ? '+' : '−'}${Math.abs(v).toFixed(2)} pp`,
  var: (v) => `${v >= 0 ? '+' : '−'}${Math.abs(v).toFixed(1)}%`,
  n: (v) => Math.round(v).toLocaleString('en-US'),
}

/** Saldos de cartera de un mes con los filtros de agencia y producto. */
export function cartera(mes, { agencia = 'todas', producto = 'todos' } = {}) {
  const f = DATOS.cartera.filter((x) => x.mes === mes && (agencia === 'todas' || x.agencia === agencia) && (producto === 'todos' || x.producto === producto))
  const saldo = suma(f, 'saldo')
  const vencido = suma(f, 'vencido')
  return { saldo, vencido, operaciones: suma(f, 'operaciones'), mora: saldo ? (vencido / saldo) * 100 : 0 }
}
export function captado(mes, { agencia = 'todas', producto = 'todos' } = {}) {
  return suma(DATOS.captaciones.filter((x) => x.mes === mes && (agencia === 'todas' || x.agencia === agencia) && (producto === 'todos' || x.producto === producto)), 'saldo')
}
export const sociosDe = (mes, agencia = 'todas') => suma(DATOS.socios.filter((x) => x.mes === mes && (agencia === 'todas' || x.agencia === agencia)), 'socios')
const crecimiento = (ahora, antes) => (antes ? (ahora / antes - 1) * 100 : 0)

export const FILTROS_BASE = { meses: 6, agencia: 'todas', producto: 'todos', por: 'tiempo', medida: 'cartera' }

/** Qué filtros tienen sentido en cada tema (los demás se muestran desactivados). */
export const TEMAS = {
  mora: { reporte: 'Calidad de cartera', pregunta: '¿Cómo está la cartera vencida este mes?', usa: ['meses', 'agencia', 'producto', 'por'], productos: CREDITOS, por: ['tiempo', 'agencia', 'producto'], base: { meses: 6 } },
  agencias: { reporte: 'Resultados por agencia', pregunta: 'Compare los resultados de las agencias.', usa: ['meses', 'medida'], base: { meses: 12, por: 'agencia' } },
  productos: { reporte: 'Crecimiento por producto', pregunta: '¿Qué productos tuvieron mayor crecimiento?', usa: ['meses', 'agencia'], base: { meses: 12, por: 'producto' } },
  solicitudes: { reporte: 'Solicitudes de crédito', pregunta: '¿Cuántas solicitudes de crédito están pendientes?', usa: ['agencia', 'producto', 'por'], productos: CREDITOS, por: ['estado', 'agencia', 'producto'], base: { por: 'estado' } },
  captaciones: { reporte: 'Captaciones', pregunta: 'Muéstreme la evolución de las captaciones.', usa: ['meses', 'agencia', 'producto', 'por'], productos: DEPOSITOS, por: ['tiempo', 'agencia', 'producto'], base: { meses: 12 } },
  informe: { reporte: 'Informe al consejo', pregunta: 'Prepare un informe para el consejo de administración.', usa: [], base: {} },
}
export const MEDIDAS = [
  { id: 'cartera', label: 'Cartera' },
  { id: 'captaciones', label: 'Captaciones' },
  { id: 'morosidad', label: 'Morosidad' },
  { id: 'crecimiento', label: 'Crecimiento' },
]
export const POR = { tiempo: 'Por mes', agencia: 'Por agencia', producto: 'Por producto', estado: 'Por estado' }

/** Deja los filtros en valores válidos para el tema (por ejemplo, un producto de crédito en un informe de crédito). */
export function normalizar(tema, filtros) {
  const t = TEMAS[tema]
  const f = { ...FILTROS_BASE, ...t.base, ...filtros }
  if (t.productos && f.producto !== 'todos' && !t.productos.some((p) => p.id === f.producto)) f.producto = 'todos'
  if (!t.usa.includes('producto')) f.producto = 'todos'
  if (!t.usa.includes('agencia')) f.agencia = 'todas'
  if (t.por && !t.por.includes(f.por)) f.por = t.por[0]
  if (!t.por) f.por = t.base.por ?? 'tiempo'
  if (f.por === 'agencia' && t.usa.includes('agencia')) f.agencia = 'todas'
  if (f.por === 'producto') f.producto = 'todos'
  return f
}

const alcance = (f) => `${f.agencia === 'todas' ? 'todas las agencias' : `la agencia ${nombreAgencia(f.agencia)}`}${f.producto !== 'todos' ? `, ${nombreProducto(f.producto).toLowerCase()}` : ''}`
const rango = (f) => `${MESES[ULTIMO - f.meses].largo} a ${MESES[ULTIMO].largo}`
const mesesDe = (f) => MESES.slice(ULTIMO - f.meses)
const FUENTE = {
  cartera: 'Saldos de cartera por agencia y producto (sistema central simulado)',
  captaciones: 'Saldos de captaciones por agencia y producto (sistema central simulado)',
  solicitudes: 'Registro de solicitudes de crédito en trámite (sistema central simulado)',
  socios: 'Padrón de socios por agencia (sistema central simulado)',
}

function mora(f) {
  const hoy = cartera(ULTIMO, f)
  const previo = cartera(ULTIMO - 1, f)
  const inicio = cartera(ULTIMO - f.meses, f)
  const porAgencia = AGENCIAS.map((a) => ({ x: nombreAgencia(a.id), id: a.id, ...cartera(ULTIMO, { ...f, agencia: a.id }) })).sort((a, b) => b.mora - a.mora)
  const porProducto = CREDITOS.map((p) => ({ x: p.label, ...cartera(ULTIMO, { ...f, producto: p.id }) })).sort((a, b) => b.mora - a.mora)
  const chart =
    f.por === 'agencia'
      ? { tipo: 'barras', unidad: 'pct', serie: 'Morosidad', datos: porAgencia.map((a) => ({ x: a.x, y: a.mora })) }
      : f.por === 'producto'
        ? { tipo: 'barras', unidad: 'pct', serie: 'Morosidad', datos: porProducto.map((p) => ({ x: p.x, y: p.mora })) }
        : { tipo: 'linea', unidad: 'pct', serie: 'Morosidad', datos: mesesDe(f).map((m) => ({ x: m.corto, y: cartera(m.i, f).mora })) }
  const peor = porAgencia[0]
  const dif = hoy.mora - inicio.mora
  return {
    titulo: `Cartera vencida · ${alcance(f).replace(/^la /, '')}`,
    periodo: f.por === 'tiempo' ? rango(f) : `Corte al ${CORTE}`,
    kpis: [
      { label: 'Morosidad actual', value: fmt.pct(hoy.mora), note: `Cartera vencida sobre cartera total` },
      { label: 'Cambio frente a noviembre', value: fmt.pp(hoy.mora - previo.mora), note: `Era ${fmt.pct(previo.mora)}`, tone: hoy.mora > previo.mora ? 'red' : 'green' },
      { label: 'Saldo vencido', value: fmt.M(hoy.vencido), note: `De ${fmt.M(hoy.saldo)} de cartera` },
      f.agencia === 'todas' ? { label: 'Agencia con más morosidad', value: peor.x, note: fmt.pct(peor.mora) } : { label: 'Operaciones vigentes', value: fmt.n(hoy.operaciones), note: nombreAgencia(f.agencia) },
    ],
    chart,
    tabla: f.por === 'agencia' ? { cols: ['Agencia', 'Cartera', 'Vencido', 'Morosidad'], filas: porAgencia.map((a) => [a.x, fmt.M(a.saldo), fmt.M(a.vencido), fmt.pct(a.mora)]) } : f.por === 'producto' ? { cols: ['Producto', 'Cartera', 'Vencido', 'Morosidad'], filas: porProducto.map((p) => [p.x, fmt.M(p.saldo), fmt.M(p.vencido), fmt.pct(p.mora)]) } : { cols: ['Mes', 'Cartera', 'Vencido', 'Morosidad'], filas: mesesDe(f).map((m) => { const c = cartera(m.i, f); return [m.largo, fmt.M(c.saldo), fmt.M(c.vencido), fmt.pct(c.mora)] }) },
    resumen: `La morosidad de ${alcance(f)} está en ${fmt.pct(hoy.mora)}: ${fmt.M(hoy.vencido)} vencidos sobre ${fmt.M(hoy.saldo)} de cartera. ${Math.abs(dif) < 0.05 ? `Se mantiene estable desde ${MESES[ULTIMO - f.meses].largo}` : `${dif > 0 ? 'Subió' : 'Bajó'} ${Math.abs(dif).toFixed(2)} puntos desde ${MESES[ULTIMO - f.meses].largo} (${fmt.pct(inicio.mora)})`}.${f.agencia === 'todas' ? ` La agencia con mayor morosidad es ${peor.x}, con ${fmt.pct(peor.mora)}; la de menor, ${porAgencia.at(-1).x}, con ${fmt.pct(porAgencia.at(-1).mora)}.` : ''}${f.producto === 'todos' ? ` Por producto, el más alto es ${porProducto[0].x.toLowerCase()} (${fmt.pct(porProducto[0].mora)}).` : ''}`,
    observaciones: [dif > 0.15 ? `La morosidad subió ${dif.toFixed(2)} puntos en ${f.meses} meses: conviene revisar la gestión temprana de cobranza.` : 'La morosidad no muestra un deterioro marcado en el periodo.', f.agencia === 'todas' ? `${peor.x} concentra ${fmt.pct((peor.vencido / hoy.vencido) * 100, 1)} del saldo vencido.` : null].filter(Boolean),
    fuentes: [FUENTE.cartera],
  }
}

function agencias(f) {
  const filas = AGENCIAS.map((a) => {
    const c = cartera(ULTIMO, { agencia: a.id })
    const c0 = cartera(ULTIMO - f.meses, { agencia: a.id })
    const d = captado(ULTIMO, { agencia: a.id })
    return { id: a.id, x: nombreAgencia(a.id), cartera: c.saldo, captaciones: d, morosidad: c.mora, crecimiento: crecimiento(c.saldo, c0.saldo), socios: sociosDe(ULTIMO, a.id) }
  })
  const orden = [...filas].sort((a, b) => b[f.medida] - a[f.medida])
  const max = (k) => [...filas].sort((a, b) => b[k] - a[k])[0]
  const min = (k) => [...filas].sort((a, b) => a[k] - b[k])[0]
  const medida = MEDIDAS.find((m) => m.id === f.medida)
  const unidad = f.medida === 'morosidad' ? 'pct' : f.medida === 'crecimiento' ? 'var' : 'M'
  return {
    titulo: `Resultados por agencia · ${medida.label.toLowerCase()}`,
    periodo: f.medida === 'crecimiento' ? rango(f) : `Corte al ${CORTE}`,
    kpis: [
      { label: 'Mayor cartera', value: max('cartera').x, note: fmt.M(max('cartera').cartera) },
      { label: `Mayor crecimiento (${f.meses} m)`, value: max('crecimiento').x, note: `${fmt.var(max('crecimiento').crecimiento)} de cartera`, tone: 'green' },
      { label: 'Menor morosidad', value: min('morosidad').x, note: fmt.pct(min('morosidad').morosidad), tone: 'green' },
      { label: 'Mayor morosidad', value: max('morosidad').x, note: fmt.pct(max('morosidad').morosidad), tone: 'red' },
    ],
    chart: { tipo: 'barras', unidad, serie: medida.label, datos: orden.map((a) => ({ x: a.x, y: a[f.medida] })) },
    tabla: { cols: ['Agencia', 'Socios', 'Cartera', 'Captaciones', 'Morosidad', `Crecimiento ${f.meses} m`], filas: orden.map((a) => [a.x, fmt.n(a.socios), fmt.M(a.cartera), fmt.M(a.captaciones), fmt.pct(a.morosidad), fmt.var(a.crecimiento)]) },
    resumen: `${max('cartera').x} tiene la mayor cartera (${fmt.M(max('cartera').cartera)}) y ${max('captaciones').id === max('cartera').id ? 'también' : max('captaciones').x} las mayores captaciones (${fmt.M(max('captaciones').captaciones)}). La que más creció en ${f.meses} meses es ${max('crecimiento').x} (${fmt.var(max('crecimiento').crecimiento)}). En calidad de cartera, ${min('morosidad').x} tiene la menor morosidad (${fmt.pct(min('morosidad').morosidad)}) y ${max('morosidad').x} la mayor (${fmt.pct(max('morosidad').morosidad)}).`,
    observaciones: [`${max('morosidad').x} combina morosidad alta (${fmt.pct(max('morosidad').morosidad)}) con una cartera de ${fmt.M(max('morosidad').cartera)}: es la primera candidata a un plan de cobranza.`, `La diferencia de morosidad entre la mejor y la peor agencia es de ${(max('morosidad').morosidad - min('morosidad').morosidad).toFixed(2)} puntos.`],
    fuentes: [FUENTE.cartera, FUENTE.captaciones, FUENTE.socios],
  }
}

function productos(f) {
  const filas = PRODUCTOS.map((p) => {
    const de = (mes) => (p.clase === 'credito' ? cartera(mes, { agencia: f.agencia, producto: p.id }).saldo : captado(mes, { agencia: f.agencia, producto: p.id }))
    const ahora = de(ULTIMO)
    const antes = de(ULTIMO - f.meses)
    return { x: p.label, clase: p.clase, ahora, antes, crece: crecimiento(ahora, antes), aumento: ahora - antes }
  }).sort((a, b) => b.crece - a.crece)
  const masDolares = [...filas].sort((a, b) => b.aumento - a.aumento)[0]
  return {
    titulo: `Crecimiento por producto · ${alcance({ ...f, producto: 'todos' })}`,
    periodo: rango(f),
    kpis: [
      { label: 'Mayor crecimiento', value: filas[0].x, note: fmt.var(filas[0].crece), tone: 'green' },
      { label: 'Mayor aumento en dólares', value: masDolares.x, note: `+${fmt.M(masDolares.aumento)}` },
      { label: 'Menor crecimiento', value: filas.at(-1).x, note: fmt.var(filas.at(-1).crece) },
      { label: 'Productos comparados', value: String(filas.length), note: '3 de crédito y 3 de captación' },
    ],
    chart: { tipo: 'barras', unidad: 'var', serie: `Crecimiento en ${f.meses} meses`, datos: filas.map((p) => ({ x: p.x, y: p.crece })) },
    tabla: { cols: ['Producto', 'Tipo', `Saldo ${MESES[ULTIMO - f.meses].corto}`, `Saldo ${MESES[ULTIMO].corto}`, 'Aumento', 'Crecimiento'], filas: filas.map((p) => [p.x, p.clase === 'credito' ? 'Crédito' : 'Captación', fmt.M(p.antes), fmt.M(p.ahora), fmt.M(p.aumento), fmt.var(p.crece)]) },
    resumen: `En ${f.meses} meses, el producto que más creció en porcentaje es ${filas[0].x.toLowerCase()} (${fmt.var(filas[0].crece)}), seguido de ${filas[1].x.toLowerCase()} (${fmt.var(filas[1].crece)}). En dólares, el mayor aumento es de ${masDolares.x.toLowerCase()}: ${fmt.M(masDolares.aumento)} más. El de menor crecimiento es ${filas.at(-1).x.toLowerCase()} (${fmt.var(filas.at(-1).crece)}).`,
    observaciones: [filas[0].ahora < masDolares.ahora / 5 ? `${filas[0].x} crece rápido pero desde una base pequeña (${fmt.M(filas[0].ahora)}): su peso en el total aún es bajo.` : `${filas[0].x} lidera tanto en ritmo como en tamaño.`],
    fuentes: [FUENTE.cartera, FUENTE.captaciones],
  }
}

function solicitudes(f) {
  const lista = DATOS.solicitudes.filter((s) => (f.agencia === 'todas' || s.agencia === f.agencia) && (f.producto === 'todos' || s.producto === f.producto))
  const grupo = (clave, etiquetas) => etiquetas.map(([id, x]) => { const g = lista.filter((s) => s[clave] === id); return { x, n: g.length, monto: suma(g, 'monto'), dias: g.length ? suma(g, 'dias') / g.length : 0 } })
  const porEstado = grupo('estado', ESTADOS_SOLICITUD.map((e) => [e, e]))
  const filas = f.por === 'agencia' ? grupo('agencia', AGENCIAS.map((a) => [a.id, nombreAgencia(a.id)])).sort((a, b) => b.n - a.n) : f.por === 'producto' ? grupo('producto', CREDITOS.map((p) => [p.id, p.label])) : porEstado
  const monto = suma(lista, 'monto')
  const dias = lista.length ? suma(lista, 'dias') / lista.length : 0
  const incompletas = porEstado[1]
  const viejas = lista.filter((s) => s.dias > 15).length
  return {
    titulo: `Solicitudes de crédito pendientes · ${alcance(f).replace(/^la /, '')}`,
    periodo: `Corte al ${CORTE}`,
    kpis: [
      { label: 'Solicitudes pendientes', value: fmt.n(lista.length), note: 'En trámite, sin decisión' },
      { label: 'Monto solicitado', value: fmt.M(monto), note: lista.length ? `Promedio ${fmt.usd(monto / lista.length)}` : 'Sin solicitudes' },
      { label: 'Días promedio en trámite', value: dias.toFixed(1), note: `${viejas} llevan más de 15 días`, tone: viejas ? 'red' : undefined },
      { label: 'Con documentos incompletos', value: fmt.n(incompletas.n), note: lista.length ? `${fmt.pct((incompletas.n / lista.length) * 100, 0)} del total` : '—' },
    ],
    chart: { tipo: 'barras', unidad: 'n', serie: 'Solicitudes pendientes', datos: filas.map((g) => ({ x: g.x, y: g.n })) },
    tabla: { cols: [POR[f.por].replace('Por ', '').replace(/^./, (c) => c.toUpperCase()), 'Solicitudes', 'Monto solicitado', 'Días promedio'], filas: filas.map((g) => [g.x, fmt.n(g.n), fmt.M(g.monto), g.dias.toFixed(1)]) },
    resumen: lista.length ? `Hay ${fmt.n(lista.length)} solicitudes de crédito pendientes en ${alcance(f)}, por ${fmt.M(monto)}. ${porEstado[0].n} están en análisis, ${incompletas.n} esperan documentos del socio y ${porEstado[2].n} están en comité. En promedio llevan ${dias.toFixed(1)} días en trámite; las que esperan documentos, ${incompletas.dias.toFixed(1)} días.` : `No hay solicitudes pendientes en ${alcance(f)}.`,
    observaciones: [incompletas.n ? `Las solicitudes con documentos incompletos son las más lentas (${incompletas.dias.toFixed(1)} días en promedio): es donde más ayuda un recordatorio al socio.` : null, viejas ? `${viejas} solicitudes superan los 15 días en trámite.` : null].filter(Boolean),
    fuentes: [FUENTE.solicitudes],
  }
}

function captaciones(f) {
  const hoy = captado(ULTIMO, f)
  const previo = captado(ULTIMO - 1, f)
  const inicio = captado(ULTIMO - f.meses, f)
  const porAgencia = AGENCIAS.map((a) => ({ x: nombreAgencia(a.id), y: captado(ULTIMO, { ...f, agencia: a.id }), antes: captado(ULTIMO - f.meses, { ...f, agencia: a.id }) })).sort((a, b) => b.y - a.y)
  const porProducto = DEPOSITOS.map((p) => ({ x: p.label, y: captado(ULTIMO, { ...f, producto: p.id }), antes: captado(ULTIMO - f.meses, { ...f, producto: p.id }) })).sort((a, b) => b.y - a.y)
  const plazo = captado(ULTIMO, { ...f, producto: 'plazo' })
  const total = captado(ULTIMO, { ...f, producto: 'todos' })
  const grupos = f.por === 'agencia' ? porAgencia : porProducto
  return {
    titulo: `Captaciones · ${alcance(f).replace(/^la /, '')}`,
    periodo: f.por === 'tiempo' ? rango(f) : `Corte al ${CORTE}`,
    kpis: [
      { label: 'Saldo de captaciones', value: fmt.M(hoy), note: `Corte al 11 de diciembre` },
      { label: `Cambio en ${f.meses} meses`, value: fmt.var(crecimiento(hoy, inicio)), note: `${hoy >= inicio ? '+' : '−'}${fmt.M(Math.abs(hoy - inicio))}`, tone: hoy >= inicio ? 'green' : 'red' },
      { label: 'Cambio frente a noviembre', value: fmt.var(crecimiento(hoy, previo)), note: `${hoy >= previo ? '+' : '−'}${fmt.M(Math.abs(hoy - previo))}` },
      f.producto === 'todos' ? { label: 'Parte en plazo fijo', value: fmt.pct((plazo / total) * 100, 1), note: fmt.M(plazo) } : { label: 'Parte del total captado', value: fmt.pct((hoy / total) * 100, 1), note: `Total ${fmt.M(total)}` },
    ],
    chart: f.por === 'tiempo' ? { tipo: 'linea', unidad: 'M', serie: 'Saldo de captaciones', datos: mesesDe(f).map((m) => ({ x: m.corto, y: captado(m.i, f) })) } : { tipo: 'barras', unidad: 'M', serie: 'Saldo de captaciones', datos: grupos.map((g) => ({ x: g.x, y: g.y })) },
    tabla: f.por === 'tiempo' ? { cols: ['Mes', 'Saldo', 'Cambio mensual'], filas: mesesDe(f).map((m) => [m.largo, fmt.M(captado(m.i, f)), m.i ? fmt.var(crecimiento(captado(m.i, f), captado(m.i - 1, f))) : '—']) } : { cols: [f.por === 'agencia' ? 'Agencia' : 'Producto', 'Saldo', `Cambio ${f.meses} m`], filas: grupos.map((g) => [g.x, fmt.M(g.y), fmt.var(crecimiento(g.y, g.antes))]) },
    resumen: `Las captaciones de ${alcance(f)} suman ${fmt.M(hoy)}. En ${f.meses} meses ${hoy >= inicio ? 'crecieron' : 'bajaron'} ${Math.abs(crecimiento(hoy, inicio)).toFixed(1)}% (${fmt.M(Math.abs(hoy - inicio))}); frente a noviembre, ${fmt.var(crecimiento(hoy, previo))}.${f.producto === 'todos' ? ` El plazo fijo representa ${fmt.pct((plazo / total) * 100, 1)} del total y es el que más aporta al crecimiento: ${fmt.var(crecimiento(porProducto.find((p) => p.x.includes('plazo')).y, porProducto.find((p) => p.x.includes('plazo')).antes))}.` : ''}${f.agencia === 'todas' ? ` ${porAgencia[0].x} es la agencia con más captaciones (${fmt.M(porAgencia[0].y)}).` : ''}`,
    observaciones: [f.producto === 'todos' ? `El plazo fijo pesa ${fmt.pct((plazo / total) * 100, 1)} de las captaciones: su renovación al vencimiento sostiene la liquidez.` : null, crecimiento(hoy, previo) > 1 ? 'Diciembre muestra un aumento mayor al habitual en ahorros a la vista, coherente con el inicio de los pagos del décimo tercer sueldo.' : null].filter(Boolean),
    fuentes: [FUENTE.captaciones],
  }
}

function informe() {
  const c = cartera(ULTIMO)
  const c12 = cartera(ULTIMO - 12)
  const d = captado(ULTIMO)
  const d12 = captado(ULTIMO - 12)
  const s = solicitudes(normalizar('solicitudes', {}))
  const m = mora(normalizar('mora', { meses: 12 }))
  const a = agencias(normalizar('agencias', {}))
  return {
    titulo: 'Informe al consejo de administración',
    periodo: `Diciembre de 2025 a diciembre de 2026 · corte al ${CORTE}`,
    kpis: [
      { label: 'Cartera total', value: fmt.M(c.saldo), note: `${fmt.var(crecimiento(c.saldo, c12.saldo))} en 12 meses` },
      { label: 'Morosidad', value: fmt.pct(c.mora), note: `${fmt.pp(c.mora - c12.mora)} en 12 meses`, tone: c.mora > c12.mora ? 'red' : 'green' },
      { label: 'Captaciones', value: fmt.M(d), note: `${fmt.var(crecimiento(d, d12))} en 12 meses` },
      { label: 'Solicitudes pendientes', value: s.kpis[0].value, note: s.kpis[1].value },
    ],
    chart: m.chart,
    tabla: a.tabla,
    resumen: `Al ${CORTE}, la Cooperativa tiene ${fmt.n(sociosDe(ULTIMO))} socios, una cartera de ${fmt.M(c.saldo)} (${fmt.var(crecimiento(c.saldo, c12.saldo))} en doce meses) y captaciones por ${fmt.M(d)} (${fmt.var(crecimiento(d, d12))}). La morosidad cierra en ${fmt.pct(c.mora)}, ${Math.abs(c.mora - c12.mora).toFixed(2)} puntos ${c.mora > c12.mora ? 'más' : 'menos'} que hace un año. Hay ${s.kpis[0].value} solicitudes de crédito pendientes por ${s.kpis[1].value}.`,
    observaciones: [...m.observaciones, ...a.observaciones.slice(0, 1), ...s.observaciones.slice(0, 1)],
    fuentes: Object.values(FUENTE),
  }
}

const CALCULO = { mora, agencias, productos, solicitudes, captaciones, informe }
export const responder = (tema, filtros) => CALCULO[tema](normalizar(tema, filtros))

/** Preguntas de seguimiento que mantienen el contexto de la respuesta actual. */
export function seguimientos(tema, f) {
  const s = []
  const otra = (id) => ({ texto: `¿Y solo en ${nombreAgencia(id)}?`, filtros: { agencia: id, por: f.por === 'agencia' ? TEMAS[tema].por?.[0] : f.por } })
  if (tema === 'mora') {
    if (f.por !== 'agencia') s.push({ texto: '¿Qué agencias están peor?', filtros: { por: 'agencia', agencia: 'todas' } })
    if (f.producto !== 'micro') s.push({ texto: '¿Y solo en microcrédito?', filtros: { producto: 'micro', por: f.por === 'producto' ? 'tiempo' : f.por } })
    if (f.meses !== 12 && f.por === 'tiempo') s.push({ texto: 'Muéstreme los últimos 12 meses.', filtros: { meses: 12 } })
    if (f.agencia === 'todas') s.push(otra('guayaquil'))
  }
  if (tema === 'agencias') MEDIDAS.filter((m) => m.id !== f.medida).slice(0, 3).forEach((m) => s.push({ texto: `Ordénelas por ${m.label.toLowerCase()}.`, filtros: { medida: m.id } }))
  if (tema === 'productos') {
    if (f.meses !== 6) s.push({ texto: '¿Y en los últimos 6 meses?', filtros: { meses: 6 } })
    if (f.agencia === 'todas') s.push(otra('matriz'))
  }
  if (tema === 'solicitudes') {
    if (f.por !== 'agencia') s.push({ texto: '¿En qué agencias están?', filtros: { por: 'agencia', agencia: 'todas' } })
    if (f.producto !== 'micro') s.push({ texto: '¿Cuántas son de microcrédito?', filtros: { producto: 'micro', por: 'estado' } })
    if (f.agencia === 'todas') s.push(otra('sur'))
  }
  if (tema === 'captaciones') {
    if (f.producto !== 'plazo') s.push({ texto: '¿Y solo el plazo fijo?', filtros: { producto: 'plazo', por: 'tiempo' } })
    if (f.por !== 'agencia') s.push({ texto: '¿Cómo se reparten por agencia?', filtros: { por: 'agencia', agencia: 'todas' } })
    if (f.meses !== 6 && f.por === 'tiempo') s.push({ texto: 'Solo los últimos 6 meses.', filtros: { meses: 6 } })
  }
  if (f.agencia !== 'todas') s.push({ texto: 'Vuelva a todas las agencias.', filtros: { agencia: 'todas' } })
  return s.slice(0, 4)
}

const sinTildes = (t) => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
const CLAVES = {
  informe: /informe|consejo|reporte para/,
  solicitudes: /solicitud|pendiente|tramite/,
  captaciones: /captacion|deposit|ahorro|plazo fijo|inversion/,
  productos: /producto|crecimiento|crecio|crecieron/,
  agencias: /compar|agencias|sucursal|ranking/,
  mora: /vencid|mora|morosidad|atras|calidad de cartera/,
}

/**
 * Consulta guiada: reconoce el tema y los filtros por palabras clave. Si la frase no nombra
 * un tema, se toma como seguimiento de la respuesta actual. No es un asistente de texto libre.
 */
export function interpretar(texto, actual) {
  const t = sinTildes(texto)
  const tema = Object.keys(CLAVES).find((k) => CLAVES[k].test(t))
  const f = {}
  const ag = AGENCIAS.find((a) => t.includes(sinTildes(nombreAgencia(a.id))) || t.includes(sinTildes(a.ciudad)) || t.includes(a.id))
  if (/todas las agencias/.test(t)) f.agencia = 'todas'
  else if (ag) f.agencia = ag.id
  const m = t.match(/(\d+|tres|seis|doce) mes/)
  if (m) f.meses = { tres: 3, seis: 6, doce: 12 }[m[1]] ?? ([3, 6, 12].includes(+m[1]) ? +m[1] : undefined)
  if (/ultimo ano|doce meses|anual/.test(t)) f.meses = 12
  if (/trimestre/.test(t)) f.meses = 3
  if (f.meses === undefined) delete f.meses
  const p = [['micro', /microcredito|micro\b/], ['consumo', /consumo/], ['vivienda', /vivienda|hipotec/], ['plazo', /plazo fijo|inversion/], ['vista', /a la vista/], ['programado', /programado/]].find(([, re]) => re.test(t))
  if (p && !(tema === 'productos')) f.producto = p[0]
  if (/por agencia|que agencias|cada agencia|en que agencias/.test(t)) Object.assign(f, { por: 'agencia', agencia: 'todas' })
  else if (/por producto/.test(t)) f.por = 'producto'
  else if (/por estado/.test(t)) f.por = 'estado'
  else if (/evolucion|por mes|tendencia/.test(t)) f.por = 'tiempo'
  const med = MEDIDAS.find((x) => t.includes(`por ${sinTildes(x.label)}`))
  if (med) f.medida = med.id
  if (tema) return { tema, filtros: f, seguimiento: false }
  if (actual && Object.keys(f).length) return { tema: actual.tema === 'informe' ? 'mora' : actual.tema, filtros: { ...actual.filtros, ...f }, seguimiento: true }
  return null
}

export { nombreAgencia, nombreProducto, esCredito, esDeposito }
