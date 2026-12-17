import { cuotaFrancesa, pct, simularAhorro, simularInversion, usd } from '../calc/finanzas.js'
import { producto } from '../datos/catalogo.js'
import { VIGENCIA } from '../datos/tasas.js'
import { audiencia, mulberry32, nombreCompleto, primerNombre, semilla } from '../datos/socios.js'
import { OFICIALES } from '../../ecosistema/datos/institucion.js'

/**
 * Motor de campañas. Todo es simulación local: no se envía ningún mensaje real.
 * El resultado de cada socio se decide una sola vez, de forma determinista, y de ahí salen
 * el avance del envío, las conversaciones, las oportunidades y los indicadores.
 */
/** Oficiales de cuenta que reciben los casos: la misma lista de toda la demostración. */
export const ASESORES = OFICIALES.map((o) => o.nombre)
export const EVENTOS = ['enviado', 'entregado', 'leido', 'respondio', 'simulo', 'autorizo', 'asesor', 'baja']
export const NOMBRE_EVENTO = {
  enviado: 'Mensajes enviados',
  entregado: 'Mensajes entregados',
  leido: 'Mensajes leídos',
  respondio: 'Respuestas de socios',
  simulo: 'Simulaciones realizadas',
  autorizo: 'Autorizaciones de contacto',
  asesor: 'Derivaciones a un asesor',
  baja: 'Bajas de promociones',
}

/* ───────── Redacción asistida por plantillas ───────── */
const tasaFrase = (p) => (p.tasa != null && p.categoria === 'creditos' ? `una tasa nominal anual referencial del ${pct(p.tasa)}` : p.tasa != null ? `una tasa referencial de hasta el ${pct(p.tasa)} anual` : null)

const PLANTILLAS = {
  credito: (p) => [
    {
      titular: p.activo === 'vehículo' ? 'Tu próximo vehículo, más cerca' : p.activo === 'inmueble' ? 'Tu vivienda propia, más cerca' : `${p.nombre}: calcula tu cuota`,
      mensaje: `Hola, {nombre}.\n\n${p.activo === 'vehículo' ? '¿Estás pensando en comprar un vehículo?' : p.activo === 'inmueble' ? '¿Estás pensando en comprar tu vivienda?' : p.familia === 'Negocios' ? '¿Tu negocio necesita un impulso?' : '¿Tienes un plan en mente?'}\n\nEn Cooperativa Politécnica contamos con ${p.id === 'cred-vehicular' ? 'un crédito vehicular' : `nuestro ${p.nombre.toLowerCase()}`} con ${tasaFrase(p) ?? 'condiciones que un asesor puede explicarte'}.\n\nPodemos ayudarte a calcular una cuota estimada en pocos segundos.\n\n¿Te gustaría conocer las opciones?`,
      respuestas: ['Simular mi cuota', 'Conocer otros productos', 'No recibir promociones'],
    },
    {
      titular: `Calcula hoy la cuota de tu ${p.activo ?? 'crédito'}`,
      mensaje: `Hola, {nombre}. Te escribe la Cooperativa Politécnica.\n\nSi estás evaluando ${p.activo === 'vehículo' ? 'cambiar o comprar tu vehículo' : p.activo === 'inmueble' ? 'comprar casa o departamento' : 'un financiamiento'}, podemos mostrarte cuánto pagarías al mes con ${tasaFrase(p) ?? 'nuestras condiciones vigentes'}.\n\nSolo necesitas decirnos ${p.activo ? 'el precio aproximado y tu entrada' : 'el monto que necesitas'}. ¿Empezamos?`,
      respuestas: ['Simular mi cuota', 'Hablar con un asesor', 'No recibir promociones'],
    },
  ],
  ahorro: (p) => [
    {
      titular: `${p.nombre}: tu meta empieza hoy`,
      mensaje: `Hola, {nombre}.\n\n${p.id === 'aho-escolar' ? '¿Ya pensaste en el próximo regreso a clases?' : p.id === 'aho-navidad' ? '¿Quieres llegar a diciembre con tranquilidad?' : p.id === 'aho-jubilacion' ? '¿Has pensado en tu retiro?' : '¿Tienes una meta para este año?'}\n\nCon ${p.nombre} de la Cooperativa Politécnica ahorras mes a mes con ${tasaFrase(p)}${p.apertura != null ? ` y abres tu cuenta con ${usd(p.apertura)}` : ''}.\n\n¿Te muestro cuánto podrías reunir?`,
      respuestas: ['Calcular mi ahorro', 'Conocer otros productos', 'No recibir promociones'],
    },
    {
      titular: `Ahorra a tu ritmo con ${p.nombre}`,
      mensaje: `Hola, {nombre}. Te escribe la Cooperativa Politécnica.\n\nUn pequeño aporte mensual hace la diferencia. ${p.nombre} paga ${tasaFrase(p)}${p.aporteMin ? ` con aportes desde ${usd(p.aporteMin, Number.isInteger(p.aporteMin) ? 0 : 2)} al mes` : ''}.\n\nDinos cuánto podrías aportar y calculamos tu saldo estimado.`,
      respuestas: ['Calcular mi ahorro', 'Hablar con un asesor', 'No recibir promociones'],
    },
  ],
  inversion: (p) => [
    {
      titular: 'Haz crecer el dinero que no vas a usar',
      mensaje: `Hola, {nombre}.\n\n¿Tienes un dinero que no vas a utilizar por un tiempo?\n\nCon el depósito a plazo fijo de la Cooperativa Politécnica inviertes desde $100 y la tasa referencial depende del monto y del plazo (${p.tasaTexto.toLowerCase()}).\n\n¿Te calculo cuánto podrías ganar?`,
      respuestas: ['Calcular mi inversión', 'Conocer otros productos', 'No recibir promociones'],
    },
    {
      titular: 'Tu plazo fijo, a tu medida',
      mensaje: `Hola, {nombre}. Te escribe la Cooperativa Politécnica.\n\nDinos cuánto quieres invertir y por cuánto tiempo, y te mostramos el interés estimado con la tasa referencial de ${VIGENCIA.periodo}.\n\n¿Empezamos?`,
      respuestas: ['Calcular mi inversión', 'Hablar con un asesor', 'No recibir promociones'],
    },
  ],
  seguro: (p) => [
    {
      titular: `${p.nombre}: protege lo que más valoras`,
      mensaje: `Hola, {nombre}.\n\nLa Cooperativa Politécnica te acerca el ${p.nombre.toLowerCase()}${p.proveedor ? ` de nuestro aliado ${p.proveedor}` : ''}.\n\nEs un servicio opcional. Si te interesa, podemos pedir que te envíen una cotización sin compromiso.\n\n¿Deseas recibirla?`,
      respuestas: ['Pedir una cotización', 'Conocer otros productos', 'No recibir promociones'],
    },
    {
      titular: `¿Ya tienes tu ${p.nombre.toLowerCase()}?`,
      mensaje: `Hola, {nombre}. Te escribe la Cooperativa Politécnica.\n\n${p.util} ${p.proveedor ? `El servicio lo presta ${p.proveedor}.` : ''}\n\n¿Quieres que un asesor te explique las opciones?`,
      respuestas: ['Pedir una cotización', 'Hablar con un asesor', 'No recibir promociones'],
    },
  ],
}

/** Nombre, titular, mensaje y respuestas rápidas a partir del producto y de la instrucción del empleado. */
export function redactar(p, instruccion = '', variante = 0) {
  const lista = (PLANTILLAS[p.flujo] ?? PLANTILLAS.seguro)(p)
  const base = lista[variante % lista.length]
  const i = instruccion.toLowerCase()
  let mensaje = base.mensaje
  if (/asesor/.test(i) && !/asesor/.test(mensaje)) mensaje += '\n\nSi prefieres, un asesor puede atenderte.'
  return {
    nombre: `${p.nombre} · ${VIGENCIA.periodo.replace(' de ', ' ')}`,
    titular: base.titular,
    mensaje,
    respuestas: base.respuestas,
    img: p.img,
    variante: variante % lista.length,
    condiciones: p.condiciones.slice(0, 3),
  }
}
export const personalizar = (mensaje, s) => mensaje.replaceAll('{nombre}', primerNombre(s))

/* ───────── Resultado determinista de cada socio ───────── */
const DURACION_ENVIO = 60 // el envío ocupa las primeras 60 unidades del reloj (0–100)

function detalleSimulacion(p, r) {
  if (p.flujo === 'credito') {
    const plazo = p.plazos[Math.floor(r() * p.plazos.length)]
    if (p.activo) {
      const [min, max, paso] = p.activo === 'inmueble' ? [60000, 140000, 5000] : [12000, 34000, 500]
      const precio = min + Math.round((r() * (max - min)) / paso) * paso
      const entrada = Math.round((precio * (0.15 + r() * 0.2)) / 500) * 500
      const monto = precio - entrada
      return { tipo: 'credito', precio, entrada, monto, plazo, tasa: p.tasa, cuota: cuotaFrancesa(monto, p.tasa, plazo) }
    }
    const tope = p.ejemplo.monto * 2.5
    const monto = Math.max(500, Math.round((p.ejemplo.monto * 0.4 + r() * (tope - p.ejemplo.monto * 0.4)) / 100) * 100)
    const tasa = p.tasa ?? 8.82 // Back to Back: plazo fijo de referencia + margen
    return { tipo: 'credito', monto, plazo, tasa, cuota: cuotaFrancesa(monto, tasa, plazo) }
  }
  if (p.flujo === 'ahorro') {
    const aporte = Math.max(p.aporteMin ?? 10, [10, 20, 25, 40, 50, 80, 100, 150][Math.floor(r() * 8)])
    const meses = p.plazo ?? 12
    const s = simularAhorro({ inicial: p.apertura ?? 0, aporte, meses, tasa: p.tasa })
    return { tipo: 'ahorro', aporte, meses, tasa: p.tasa, saldo: s.saldoFinal }
  }
  if (p.flujo === 'inversion') {
    const monto = [1000, 2000, 3000, 5000, 8000, 10000, 15000, 20000, 30000, 40000][Math.floor(r() * 10)]
    const dias = [91, 181, 181, 361][Math.floor(r() * 4)]
    const s = simularInversion({ monto, dias })
    return { tipo: 'inversion', monto, dias, tasa: s.tasa, interes: s.interes }
  }
  return { tipo: 'cotizacion' }
}

const memo = new Map()
/**
 * Simula el envío completo de una campaña. Devuelve los destinatarios con sus eventos (en unidades
 * de reloj 0–100) y los tiempos ordenados para contar en cualquier instante sin recorrer la lista.
 */
export function simulacionEnvio(c) {
  const clave = `${c.id}|${c.productoId}|${c.audiencia.tipo}|${c.audiencia.interes ?? ''}`
  if (memo.has(clave)) return memo.get(clave)
  const p = producto(c.productoId)
  const lista = audiencia(c.audiencia)
  const N = lista.length
  const orden = lista.map((s) => ({ s, k: mulberry32(semilla(c.id, 'orden', s.n))() })).sort((a, b) => (a.s.n === 0 ? -1 : b.s.n === 0 ? 1 : a.k - b.k))
  const dest = orden.map(({ s }, i) => {
    const r = mulberry32(semilla(c.id, s.n))
    const t = { enviado: ((i + 1) / N) * DURACION_ENVIO }
    const interesado = (p.objetivos ?? []).some((o) => s.intereses.includes(o))
    const paso = (clave, prob, min, max) => {
      const ok = r() < prob
      const dt = min + r() * (max - min)
      if (ok) t[clave] = Math.min(99.4, (t._ultimo ?? t.enviado) + dt)
      if (ok) t._ultimo = t[clave]
      return ok
    }
    const d = { s, t, interesado }
    // Andrés Torres protagoniza la conversación en vivo: abre el mensaje y espera al presentador.
    if (s.n === 0 && p.id === 'cred-vehicular') {
      t.enviado = 1.2
      t.entregado = 2.2
      t.leido = 6
      d.enVivo = true
      delete t._ultimo
      return d
    }
    if (paso('entregado', 0.965, 0.4, 3) && paso('leido', 0.813, 2, 24)) {
      if (paso('respondio', interesado ? 0.34 : 0.14, 1, 10)) {
        if (paso('simulo', 0.61, 2, 8)) {
          d.sim = detalleSimulacion(p, r)
          if (paso('autorizo', 0.25, 1.5, 6) && paso('asesor', 0.69, 1, 5)) d.asesor = ASESORES[Math.floor(r() * ASESORES.length)]
        }
      } else if (r() < 0.009) {
        t.baja = Math.min(99.4, t.leido + 1 + r() * 6)
      }
    }
    t.fin = (t._ultimo ?? t.enviado) + 5
    delete t._ultimo
    return d
  })
  const orden_t = {}
  for (const e of EVENTOS) orden_t[e] = Float32Array.from(dest.filter((d) => d.t[e] != null).map((d) => d.t[e])).sort()
  orden_t.fin = Float32Array.from(dest.filter((d) => d.t.respondio != null).map((d) => d.t.fin)).sort()
  // Montos de interés, ordenados por el momento en que ocurren, con suma acumulada.
  const acumulado = (ev, campo, tipo) => {
    const xs = dest.filter((d) => d.t[ev] != null && d.sim?.tipo === tipo && d.sim[campo]).map((d) => [d.t[ev], d.sim[campo]]).sort((a, b) => a[0] - b[0])
    let s = 0
    return { t: Float32Array.from(xs.map((x) => x[0])), suma: xs.map((x) => (s += x[1])) }
  }
  const res = {
    p,
    dest,
    N,
    orden: orden_t,
    vol: {
      creditoSim: acumulado('simulo', 'monto', 'credito'),
      creditoAut: acumulado('autorizo', 'monto', 'credito'),
      inversionSim: acumulado('simulo', 'monto', 'inversion'),
      inversionAut: acumulado('autorizo', 'monto', 'inversion'),
    },
  }
  memo.set(clave, res)
  return res
}

function contar(arr, t) {
  let a = 0
  let b = arr.length
  while (a < b) {
    const m = (a + b) >> 1
    if (arr[m] <= t) a = m + 1
    else b = m
  }
  return a
}
const sumaHasta = (v, t) => {
  const n = contar(v.t, t)
  return n ? v.suma[n - 1] : 0
}

/** Lo que registró la conversación en vivo de una campaña (Andrés), para sumarlo a los indicadores. */
export function aporteEnVivo(conv) {
  if (!conv) return { respondio: 0, simulo: 0, autorizo: 0, asesor: 0, baja: 0, monto: 0, montoAut: 0 }
  const respondio = conv.mensajes.some((m) => m.de === 'socio') ? 1 : 0
  const sim = conv.sim ?? conv.guardadas[0]?.sim
  const autorizo = conv.autorizacion === 'si' ? 1 : 0
  return { respondio, simulo: sim ? 1 : 0, autorizo, asesor: conv.oportunidad ? 1 : 0, baja: conv.baja ? 1 : 0, monto: sim?.financiado ?? 0, montoAut: autorizo ? sim?.financiado ?? 0 : 0 }
}

/** Indicadores de la campaña en el instante `reloj`. `enVivo`: la conversación interactiva asociada. */
export function resultado(c, reloj = c.reloj ?? 0, enVivo) {
  if (!(reloj > 0)) return { ...Object.fromEntries(EVENTOS.map((e) => [e, 0])), activas: 0, oportunidades: 0, audiencia: audiencia(c.audiencia).length, volCredito: 0, volCreditoAut: 0, volInversion: 0, volInversionAut: 0, avance: 0 }
  const sim = simulacionEnvio(c)
  const v = aporteEnVivo(sim.p.id === 'cred-vehicular' ? enVivo : null)
  const r = Object.fromEntries(EVENTOS.map((e) => [e, contar(sim.orden[e], reloj)]))
  for (const e of ['respondio', 'simulo', 'autorizo', 'asesor', 'baja']) r[e] += v[e]
  const esCredito = sim.p.flujo === 'credito'
  return {
    ...r,
    audiencia: sim.N,
    avance: Math.min(1, r.enviado / sim.N),
    activas: r.respondio - v.respondio - contar(sim.orden.fin, reloj) + (v.respondio && !v.autorizo && !v.baja ? 1 : 0),
    oportunidades: r.autorizo,
    volCredito: sumaHasta(sim.vol.creditoSim, reloj) + (esCredito ? v.monto : 0),
    volCreditoAut: sumaHasta(sim.vol.creditoAut, reloj) + (esCredito ? v.montoAut : 0),
    volInversion: sumaHasta(sim.vol.inversionSim, reloj),
    volInversionAut: sumaHasta(sim.vol.inversionAut, reloj),
  }
}

/** Socios que ya alcanzaron un evento en el instante `reloj` (para inspeccionar un indicador). */
export function registros(c, evento, reloj = c.reloj ?? 0) {
  return simulacionEnvio(c).dest.filter((d) => d.t[evento] != null && d.t[evento] <= reloj)
}

const FRASE = {
  enviado: 'recibió la campaña.',
  leido: 'abrió el mensaje.',
  respondio: 'respondió al mensaje.',
  simulo: 'solicitó una simulación.',
  autorizo: 'autorizó que un asesor le contacte.',
  asesor: 'pidió hablar con un asesor.',
  baja: 'decidió no recibir promociones.',
}
const memoFeed = new Map()
/** Actividad reciente: una muestra de socios con nombre, ordenada en el tiempo. */
export function actividad(c, reloj, max = 9) {
  const sim = simulacionEnvio(c)
  if (!memoFeed.has(sim)) {
    const cada = Math.max(1, Math.ceil(sim.N / 420))
    const ev = []
    sim.dest.forEach((d, i) => {
      const completo = d.t.respondio != null || d.t.baja != null
      if (i % cada !== 0 && !completo && d.s.n >= 8) return
      for (const e of Object.keys(FRASE)) if (d.t[e] != null && (e !== 'enviado' || i % (cada * 3) === 0 || d.s.n < 8)) ev.push({ t: d.t[e], e, n: d.s.n, texto: `${nombreCompleto(d.s)} ${FRASE[e]}` })
    })
    memoFeed.set(sim, ev.sort((a, b) => a.t - b.t))
  }
  const ev = memoFeed.get(sim)
  let i = 0
  let j = ev.length
  while (i < j) {
    const m = (i + j) >> 1
    if (ev[m].t <= reloj) i = m + 1
    else j = m
  }
  return ev.slice(Math.max(0, i - max), i).reverse()
}

/** Guion breve de la conversación de un socio simulado, a partir de su resultado. */
export function guionDe(c, d) {
  const p = simulacionEnvio(c).p
  const nombre = primerNombre(d.s)
  const g = []
  const di = (dt, de, texto) => g.push({ t: (d.t.respondio ?? 0) + dt, de, texto })
  if (d.t.respondio == null) return g
  const x = d.sim
  if (!x) {
    di(0, 'socio', '¿Me pueden dar más información?')
    di(1.2, 'agente', `Con gusto, ${nombre}. ${p.util}`)
    return g
  }
  const hastaSim = (d.t.simulo - d.t.respondio) * 0.9
  if (x.tipo === 'credito') {
    di(0, 'socio', x.precio ? `Me interesa. Estoy viendo uno de ${usd(x.precio)} y tengo ${usd(x.entrada)} de entrada.` : `Me interesa. Necesito ${usd(x.monto)}.`)
    di(hastaSim * 0.4, 'agente', `Perfecto, ${nombre}. Necesitarías financiar ${usd(x.monto)}. ¿En cuánto tiempo te gustaría pagarlo?`)
    di(hastaSim * 0.75, 'socio', `En ${x.plazo} meses.`)
    di(hastaSim, 'agente', `A ${x.plazo} meses la cuota estimada es de ${usd(x.cuota, 2)}, con la tasa referencial del ${pct(x.tasa)}. No incluye seguros ni otros cargos.`)
  } else if (x.tipo === 'ahorro') {
    di(0, 'socio', `Me interesa. Podría aportar ${usd(x.aporte)} al mes.`)
    di(hastaSim, 'agente', `Con ${usd(x.aporte)} al mes durante ${x.meses} meses reunirías cerca de ${usd(x.saldo, 2)}, con la tasa referencial del ${pct(x.tasa)}.`)
  } else if (x.tipo === 'inversion') {
    di(0, 'socio', `Tengo ${usd(x.monto)} para invertir a ${x.dias} días.`)
    di(hastaSim, 'agente', `Con la tasa referencial del ${pct(x.tasa)} ganarías un interés estimado de ${usd(x.interes, 2)} antes de impuestos.`)
  } else {
    di(0, 'socio', 'Me interesa recibir una cotización.')
    di(hastaSim, 'agente', `Con gusto, ${nombre}. ${p.proveedor ? `La cotización la prepara ${p.proveedor}.` : ''} ¿Me autorizas a compartir tus datos de contacto?`)
  }
  if (d.t.autorizo != null) {
    const base = d.t.autorizo - d.t.respondio
    di(base - 0.8, 'agente', '¿Me autorizas a compartir esta simulación con un asesor para que te contacte?')
    di(base, 'socio', 'Sí, autorizo.')
    if (d.asesor) di(d.t.asesor - d.t.respondio, 'agente', `Listo. ${d.asesor} te contactará. Esta simulación no es una aprobación.`)
  }
  return g
}

/** Conversaciones que se muestran avanzando durante el envío: las primeras que llegan a simular. */
export function conversacionesVisibles(c, n = 3) {
  const sim = simulacionEnvio(c)
  return sim.dest
    .filter((d) => d.t.simulo != null && d.s.n !== 0)
    .sort((a, b) => a.t.respondio - b.t.respondio)
    .slice(0, n)
}

let consecutivo = 0
/** Crea una campaña lista para guardar, programar o simular. */
export function nuevaCampana({ productoId, audiencia: aud, borrador, estado = 'borrador', id }) {
  return { id: id ?? `cmp-${Date.now().toString(36)}-${++consecutivo}`, productoId, audiencia: aud, ...borrador, estado, reloj: 0 }
}

/** Campaña anterior ya enviada: da contexto a los resultados y permite comparar. */
export function campanaInicial() {
  const p = producto('inv-dpf')
  return { ...nuevaCampana({ id: 'cmp-plazo-fijo-octubre', productoId: p.id, audiencia: { tipo: 'interes', interes: 'invertir' }, borrador: redactar(p) }), nombre: 'Plazo fijo · octubre 2026', estado: 'enviada', reloj: 100, fecha: '20 de octubre de 2026' }
}
