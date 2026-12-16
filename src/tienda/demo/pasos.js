import { usd } from '../calc/finanzas.js'
import { calcular } from './escenario.js'
import { formularioCompleto, navTras } from './guion.js'

/**
 * Lo que el público ve hacer al agente en la tienda en línea, paso a paso. Cada paso parte del
 * estado confirmado del navegador (`x.nav`), lo cambia poco a poco con `x.poner` mientras el cursor
 * actúa y termina exactamente en `navTras(...)`: si se interrumpe, se puede repetir desde el inicio.
 *
 * `m`: manos del agente (ir, clic, escribir, cambio, arriba) · `x`: { nav, params, poner, esperar, cargar }
 */
export const PASOS = {
  async abrir(m, x) {
    x.poner({ ...x.nav, pagina: x.nav.pagina === 'vacia' ? 'vacia' : x.nav.pagina })
    await m.ir('[data-ag="url"]', { pausa: 200 })
    await m.clic()
    x.cargar(true)
    await x.esperar(450)
    x.poner({ ...x.nav, pagina: 'inicio', q: '' })
    await m.arriba()
    x.cargar(false)
    await x.esperar(500)
  },
  async buscar(m, x) {
    let n = { ...x.nav, pagina: 'inicio', q: '' }
    x.poner(n)
    await m.ir('[data-buscar]')
    await m.clic()
    await m.escribir('Crédito vehicular', (q) => x.poner((n = { ...n, q })))
    await x.esperar(350)
    await m.ir('[data-producto="cred-vehicular"]', { centro: true, pausa: 500 })
  },
  async abrirProducto(m, x) {
    x.poner({ ...x.nav, pagina: 'inicio', q: 'Crédito vehicular' })
    await m.ir('[data-producto="cred-vehicular"] [data-ag-abrir]', { centro: true })
    await m.clic()
    x.cargar(true)
    await x.esperar(250)
    x.poner({ ...x.nav, pagina: 'producto' })
    x.cargar(false)
    await x.esperar(650)
  },
  async condiciones(m) {
    await m.ir('[data-ag="tasa"]', { pausa: 1100 })
    m.cambio('[data-ag="tasa"]')
  },
  async simulador(m) {
    await m.ir('[data-accion="simular"]')
    await m.clic()
    await m.ir('[data-simulador] h2', { centro: true, pausa: 300 })
  },
  async precio(m, x) {
    let n = { ...x.nav, sim: { ...x.nav.sim, precio: 0 } }
    x.poner(n)
    await m.ir('#sim-precio', { centro: true })
    await m.clic()
    await m.escribir(String(x.params.precio), (v) => x.poner((n = { ...n, sim: { ...n.sim, precio: Number(v) } })))
  },
  async entrada(m, x) {
    let n = { ...x.nav, pagina: 'producto', sim: { ...x.nav.sim, precio: x.params.precio, entrada: 0 } }
    x.poner(n)
    await m.ir('#sim-entrada', { centro: true })
    await m.clic()
    await m.escribir(String(x.params.entrada), (v) => x.poner((n = { ...n, sim: { ...n.sim, entrada: Number(v) } })))
  },
  async financiado(m) {
    await m.ir('[data-ag="financiado"]', { pausa: 200 })
    m.cambio('[data-ag="financiado"]')
    await m.ir('[data-cuota]', { pausa: 700 })
    m.cambio('[data-cuota]')
  },
  async plazos(m, x) {
    let n = x.nav
    for (const meses of calcular(x.params).plazos) {
      await m.ir(`[data-plazo="${meses}"]`, { pausa: 120 })
      await m.clic()
      x.poner((n = { ...n, sim: { ...n.sim, meses } }))
      await m.ir('[data-cuota]', { pausa: 650 })
      m.cambio('[data-cuota]')
    }
  },
  async elegir(m, x, t) {
    const meses = t.meses ?? calcular(x.params).plazo
    await m.ir(`[data-plazo="${meses}"]`, { pausa: 160 })
    await m.clic()
    x.poner({ ...x.nav, sim: { ...x.nav.sim, meses } })
    await m.ir('[data-cuota]', { pausa: 800 })
    m.cambio('[data-cuota]')
  },
  async volverSimulador(m, x) {
    if (x.nav.pagina !== 'producto') {
      await m.ir('[data-ag="url"]')
      await m.clic()
      x.cargar(true)
      await x.esperar(300)
      x.poner({ ...x.nav, pagina: 'producto', esperando: false })
      x.cargar(false)
      await x.esperar(500)
    }
    await m.ir('[data-simulador] h2', { centro: true, pausa: 300 })
  },
  async solicitar(m, x) {
    await m.ir('[data-accion="solicitar"]', { centro: true })
    await m.clic()
    x.cargar(true)
    await x.esperar(300)
    x.poner({ ...x.nav, pagina: 'solicitud', form: {}, esperando: false })
    await m.arriba()
    x.cargar(false)
    await x.esperar(400)
  },
  async completar(m, x) {
    const f = formularioCompleto(x.params)
    let n = { ...x.nav, pagina: 'solicitud', form: {}, esperando: false }
    x.poner(n)
    for (const k of ['nombre', 'codigo']) {
      await m.ir(`[data-campo="${k}"]`, { pausa: 60 })
      await m.clic()
      await m.escribir(f[k], (v) => x.poner((n = { ...n, form: { ...n.form, [k]: v } })))
    }
    // Lo que ya está en la ficha del socio y en la simulación se traslada sin volver a preguntarlo.
    for (const k of ['celular', 'ciudad', 'precio', 'entrada']) {
      await m.ir(`[data-campo="${k}"]`, { pausa: 80 })
      x.poner((n = { ...n, form: { ...n.form, [k]: f[k] } }))
      m.cambio(`[data-campo="${k}"]`)
      await x.esperar(220)
    }
    await m.ir('[data-campo="plazo"]', { pausa: 120 })
    await m.clic()
    x.poner((n = { ...n, form: { ...n.form, plazo: f.plazo } }))
    m.cambio('[data-campo="plazo"]')
    m.cambio('[data-campo="cuota"]')
    await x.esperar(450)
    await m.ir('[data-campo="origen"]', { pausa: 80 })
    x.poner((n = { ...n, form: { ...n.form, origen: f.origen } }))
    await x.esperar(300)
    // Se detiene frente a «Enviar solicitud»: no envía nada sin la confirmación del socio.
    x.poner((n = { ...n, esperando: true }))
    await m.ir('[data-ag="enviar"]', { pausa: 600 })
  },
  async enviar(m, x) {
    await m.ir('[data-ag="enviar"]')
    await m.clic()
    x.cargar(true)
    await x.esperar(500)
    x.poner({ ...x.nav, pagina: 'enviada', esperando: false })
    await m.arriba()
    x.cargar(false)
    await m.ir('[data-ag="referencia"]', { pausa: 700 })
    m.cambio('[data-ag="referencia"]')
  },
  async comprobante(m) {
    await m.ir('[data-ag="comprobante"]')
    await m.clic()
    await m.esperar(500)
  },
}

/** Ejecuta un paso de navegación y devuelve el estado final del navegador. */
export async function ejecutarPaso(t, m, x) {
  const fn = PASOS[t.paso]
  if (fn) await fn(m, x, t)
  return navTras(x.nav, t.paso, x.params, t)
}

export const describirMonto = (p) => `${usd(p.precio)} con ${usd(p.entrada)} de entrada`
