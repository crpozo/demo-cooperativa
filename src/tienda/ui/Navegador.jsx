import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, CircleCheck, ClipboardList, Download, Lock, RotateCw, Search } from 'lucide-react'
import Logo from '../../components/Logo.jsx'
import { pct, usd } from '../calc/finanzas.js'
import { calcular, registroSolicitud } from '../demo/escenario.js'
import { descargarComprobante, filasSolicitud } from '../demo/comprobante.js'
import Catalogo from './Catalogo.jsx'
import { Ventana } from './ventana.js'

/** Ancho al que se dibuja la tienda dentro del navegador simulado; luego se escala para caber. */
const ANCHO_PAGINA = 1200
const RUTAS = { vacia: '', inicio: 'tienda.coacpolitecnica.demo', producto: 'tienda.coacpolitecnica.demo/creditos/vehicular', solicitud: 'tienda.coacpolitecnica.demo/solicitud/credito-vehicular', enviada: 'tienda.coacpolitecnica.demo/solicitud/enviada' }

/* ───────── Cursor del agente (misma flecha que en Agentes inteligentes) ───────── */
export function CursorAgente({ c, etiqueta = 'Agente' }) {
  if (!c) return null
  return (
    <div className="pointer-events-none absolute left-0 top-0 z-40 transition-transform ease-[cubic-bezier(0.45,0,0.15,1)] will-change-transform" style={{ transform: `translate(${c.x}px, ${c.y}px)`, transitionDuration: `${c.ms}ms` }} aria-hidden data-cursor-agente>
      {c.clics > 0 && <span key={c.clics} className="ag-clic absolute -left-3 -top-3 h-6 w-6 rounded-full border-2 border-ty" />}
      <svg width="20" height="22" viewBox="0 0 20 22" className="drop-shadow-[0_2px_3px_rgba(9,9,11,0.3)]">
        <path d="M2 1.5 L2 17.5 L6.6 13.6 L9.6 20.4 L12.6 19.1 L9.7 12.4 L15.8 12.2 Z" fill="#073B63" stroke="#fff" strokeWidth="1.6" strokeLinejoin="round" />
      </svg>
      <span className="absolute left-4 top-5 whitespace-nowrap rounded-md rounded-tl-none bg-tn-deep px-1.5 py-[3px] text-[11.5px] font-semibold leading-none text-white shadow-md">{etiqueta}</span>
    </div>
  )
}

/**
 * Manos del agente sobre la tienda: mueve el cursor con aceleración natural, mantiene a la vista
 * el elemento activo dentro del navegador, hace clic y escribe. Cada espera pasa por `esperar`,
 * así que respeta la pausa, la velocidad y la cancelación de la secuencia.
 */
export function useManosAgente(factor, { desplazar = true } = {}) {
  const marco = useRef(null)
  const scroller = useRef(null)
  const [cursor, setCursor] = useState(null)
  const ultimo = useRef(null)
  const foco = useRef(null)

  const soltar = useCallback(() => {
    if (foco.current) delete foco.current.dataset.agFoco
    foco.current = null
  }, [])
  const ocultar = useCallback(() => {
    soltar()
    ultimo.current = null
    setCursor(null)
  }, [soltar])
  useEffect(() => ocultar, [ocultar])

  const manos = useCallback(
    (esperar) => {
      const buscar = async (sel) => {
        for (let i = 0; i < 30; i++) {
          const el = typeof sel === 'string' ? scroller.current?.querySelector(sel) : sel
          if (el && el.offsetParent !== null) return el
          await esperar(50)
        }
        return null
      }
      const enfocar = async (el, centro) => {
        const sc = scroller.current
        if (!sc || !desplazar) return
        const r = el.getBoundingClientRect()
        const rs = sc.getBoundingClientRect()
        const fuera = r.top < rs.top + 70 || r.bottom > rs.bottom - 24
        if (!fuera && !centro) return
        const dy = r.top - rs.top - rs.height * (centro ? 0.3 : 0.24)
        if (Math.abs(dy) < 6) return
        sc.scrollBy({ top: dy, behavior: 'smooth' })
        await esperar(Math.min(950, 320 + Math.abs(dy) * 0.45))
      }
      const ir = async (sel, { modo = 'observa', centro = false, pausa = 160 } = {}) => {
        const el = await buscar(sel)
        if (!el || !marco.current) return null
        await enfocar(el, centro)
        const rm = marco.current.getBoundingClientRect()
        const r = el.getBoundingClientRect()
        const x = r.left - rm.left + Math.min(Math.max(r.width * 0.3, 10), Math.max(10, r.width - 6), 110)
        const y = r.top - rm.top + Math.min(r.height * 0.6, 28)
        if (!ultimo.current) {
          // Aparece desde la parte baja del navegador, sin saltar.
          const inicio = { x: rm.width * 0.55, y: rm.height * 0.92, ms: 0, clics: 0 }
          setCursor(inicio)
          ultimo.current = inicio
          await esperar(80)
        }
        const d = Math.hypot(x - ultimo.current.x, y - ultimo.current.y)
        const ms = Math.round(Math.min(950, Math.max(300, 220 + d * 0.8)) * (factor.current ?? 1))
        const c = { x, y, ms, clics: 0 }
        ultimo.current = c
        setCursor(c)
        await esperar(ms / (factor.current ?? 1) + 60)
        soltar()
        el.dataset.agFoco = modo
        foco.current = el
        await esperar(pausa)
        return el
      }
      const clic = async () => {
        if (foco.current) foco.current.dataset.agFoco = 'actua'
        await esperar(140) // breve pausa antes de un clic importante
        setCursor((c) => (c ? { ...c, ms: 0, clics: c.clics + 1 } : c))
        await esperar(260)
      }
      const escribir = async (texto, poner) => {
        if (foco.current) foco.current.dataset.agFoco = 'actua'
        for (let i = 1; i <= texto.length; i++) {
          poner(texto.slice(0, i))
          await esperar(36 + ((i * 7) % 3) * 12)
        }
        await esperar(220)
      }
      const cambio = (sel) => {
        const el = typeof sel === 'string' ? scroller.current?.querySelector(sel) : sel
        if (!el) return
        el.dataset.agCambio = String(Date.now())
        const marca = el.dataset.agCambio
        setTimeout(() => el.dataset.agCambio === marca && delete el.dataset.agCambio, 1400)
      }
      const arriba = async () => {
        scroller.current?.scrollTo({ top: 0, behavior: 'smooth' })
        await esperar(380)
      }
      return { ir, clic, escribir, cambio, arriba, ocultar, esperar }
    },
    [factor, soltar, ocultar, desplazar],
  )
  return { marco, scroller, cursor, manos, ocultar }
}

/* ───────── Páginas de la tienda que no son el catálogo ───────── */
const Campo = ({ etiqueta, valor, k, ancho = '', calculado }) => (
  <label className={`block ${ancho}`} data-campo={k}>
    <span className="text-[14px] font-medium text-ink">{etiqueta}</span>
    <span className={`mt-1.5 flex h-12 items-center rounded-lg border px-3.5 text-[16px] ${calculado ? 'border-transparent bg-[#F1F5F9] font-semibold text-tn' : 'border-[#CBD5DF] bg-white text-ink'}`}>
      <span className="num truncate">{valor ?? ''}</span>
    </span>
  </label>
)

function Solicitud({ form, params, esperando, onEnviar }) {
  const c = calcular(params)
  const lleno = form.precio != null
  return (
    <div className="mx-auto max-w-[1100px] px-8 pb-14 pt-8">
      <p className="text-[14px] font-semibold text-tn">Crédito vehicular</p>
      <h1 className="mt-1 text-[34px] font-extrabold text-tn-deep">Solicitud de crédito</h1>
      <ol className="mt-4 flex gap-6 text-[14.5px] font-semibold">
        {['Datos del socio', 'Datos del crédito', 'Confirmación'].map((x, i) => (
          <li key={x} className={`flex items-center gap-2 ${i < 2 || esperando ? 'text-tn' : 'text-muted'}`}>
            <span className={`grid h-6 w-6 place-items-center rounded-full text-[12.5px] ${i < 2 || esperando ? 'bg-tn text-white' : 'bg-[#E9EEF4] text-muted'}`}>{i + 1}</span>
            {x}
          </li>
        ))}
      </ol>
      <div className="mt-7 grid grid-cols-[minmax(0,1fr)_340px] gap-8">
        <div className="space-y-6">
          <section className="rounded-xl border border-[#DCE3EA] bg-white p-6">
            <h2 className="text-[19px] font-bold text-ink">Datos del socio</h2>
            <div className="mt-4 grid grid-cols-2 gap-4">
              <Campo k="nombre" etiqueta="Nombre completo" valor={form.nombre} />
              <Campo k="codigo" etiqueta="Código de socio" valor={form.codigo} />
              <Campo k="celular" etiqueta="Celular (WhatsApp)" valor={form.celular} />
              <Campo k="ciudad" etiqueta="Ciudad" valor={form.ciudad} />
            </div>
          </section>
          <section className="rounded-xl border border-[#DCE3EA] bg-white p-6">
            <h2 className="text-[19px] font-bold text-ink">Datos del crédito</h2>
            <p className="mt-0.5 text-[14px] text-muted">Tomados de la simulación que hizo el socio.</p>
            <div className="mt-4 grid grid-cols-3 gap-4">
              <Campo k="precio" etiqueta="Valor del vehículo" valor={form.precio != null ? usd(form.precio) : ''} />
              <Campo k="entrada" etiqueta="Entrada" valor={form.entrada != null ? usd(form.entrada) : ''} />
              <Campo k="monto" etiqueta="Monto a financiar" valor={lleno ? usd(c.financiado) : ''} calculado />
              <Campo k="plazo" etiqueta="Plazo" valor={form.plazo ? `${form.plazo} meses` : 'Seleccione'} />
              <Campo k="cuota" etiqueta="Cuota estimada" valor={form.plazo ? usd(c.cuota, 2) : ''} calculado />
              <Campo k="origen" etiqueta="Origen" valor={form.origen} />
            </div>
          </section>
        </div>
        <aside className="self-start rounded-xl border border-[#DCE3EA] bg-[#F5F7FA] p-6">
          <h2 className="text-[17px] font-bold text-ink">Resumen</h2>
          <dl className="mt-3 space-y-2 text-[15px]">
            {[['Financiamiento', lleno ? usd(c.financiado) : '—'], ['Plazo', form.plazo ? `${form.plazo} meses` : '—'], ['Tasa referencial', pct(c.tasa)], ['Cuota estimada', form.plazo ? usd(c.cuota, 2) : '—']].map(([k, v]) => (
              <div key={k} className="flex justify-between gap-3">
                <dt className="text-muted">{k}</dt>
                <dd className="num font-semibold text-ink">{v}</dd>
              </div>
            ))}
          </dl>
          {esperando && <p className="mt-4 rounded-lg bg-[#FFF1C2] px-3 py-2.5 text-[14px] font-semibold text-[#6B4E00]" data-esperando>Esperando la confirmación de Andrés por WhatsApp</p>}
          <button type="button" onClick={onEnviar} disabled={!esperando} className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-tn text-[16px] font-semibold text-white disabled:opacity-50" data-ag="enviar">
            <ClipboardList size={18} aria-hidden /> Enviar solicitud
          </button>
          <p className="mt-3 text-[13px] leading-relaxed text-muted">Solo se envía con la confirmación expresa del socio. Enviarla no significa que el crédito esté aprobado.</p>
        </aside>
      </div>
    </div>
  )
}

function Enviada({ params, comprobante }) {
  const r = registroSolicitud(params)
  return (
    <div className="mx-auto max-w-[760px] px-8 pb-14 pt-10 text-center">
      <CircleCheck size={56} className="mx-auto text-[#0B6B3A]" aria-hidden />
      <h1 className="mt-3 text-[32px] font-extrabold text-tn-deep">Solicitud registrada</h1>
      <p className="mt-1 text-[17px] text-muted">Un asesor de la Cooperativa revisará la información y continuará con el socio.</p>
      <p className="num mt-5 inline-block rounded-lg bg-[#E7F6EC] px-5 py-2.5 text-[22px] font-bold text-[#0B6B3A]" data-ag="referencia">{r.ref}</p>
      <dl className="mx-auto mt-6 max-w-[520px] divide-y divide-[#E6EBF0] rounded-xl border border-[#DCE3EA] bg-white text-left text-[15px]">
        {filasSolicitud(r).slice(1, 9).map(([k, v]) => (
          <div key={k} className="flex justify-between gap-4 px-4 py-2">
            <dt className="text-muted">{k}</dt>
            <dd className="num font-semibold text-ink">{v}</dd>
          </div>
        ))}
      </dl>
      <button type="button" onClick={() => descargarComprobante(r)} className="mx-auto mt-6 flex h-12 items-center gap-2 rounded-lg border border-[#CBD5DF] bg-white px-5 text-[16px] font-semibold text-tn" data-ag="comprobante">
        <Download size={18} aria-hidden /> Descargar comprobante
      </button>
      {comprobante && <p className="mt-3 text-[14.5px] font-semibold text-[#0B6B3A]">Comprobante generado y enviado al socio por WhatsApp.</p>}
      <p className="mt-4 text-[13px] text-muted">Demostración con datos ficticios. No es una aprobación ni un desembolso de crédito.</p>
    </div>
  )
}

/** Cabecera del sitio de la Cooperativa dentro del navegador simulado. */
const CabeceraSitio = () => (
  <header className="sticky top-0 z-30 flex h-14 items-center gap-8 bg-tn-deep px-8 text-white">
    <Logo />
    <nav className="flex gap-6 text-[15px] font-semibold text-white/85" aria-hidden>
      {['Créditos', 'Ahorros', 'Inversiones', 'Seguros', 'Beneficios'].map((x) => <span key={x}>{x}</span>)}
    </nav>
    <span className="ml-auto rounded-lg border border-white/30 px-3 py-1.5 text-[14px] font-semibold">Banca en línea</span>
  </header>
)

/**
 * Navegador de escritorio con la tienda en línea real de la demostración (los mismos componentes del
 * Catálogo). Lo maneja el agente; el presentador solo puede usarlo cuando la reproducción está detenida.
 */
export default function Navegador({ nav, params, agente, interactivo, cargando, control }) {
  const { marco, scroller, cursor } = agente
  const [zoom, setZoom] = useState(0.75)
  useLayoutEffect(() => {
    const el = scroller.current
    if (!el) return
    // En pantallas grandes la página crece con el navegador, como al acercar el zoom.
    const medir = () => setZoom(Math.min(1.45, el.clientWidth / ANCHO_PAGINA))
    medir()
    const ro = new ResizeObserver(medir)
    ro.observe(el)
    return () => ro.disconnect()
  }, [scroller])
  const ventana = useMemo(() => ({ embebido: true, arriba: () => scroller.current?.scrollTo({ top: 0 }) }), [scroller])
  const ctl = {
    q: nav.q,
    setQ: control?.setQ,
    productoId: nav.pagina === 'producto' ? 'cred-vehicular' : null,
    abrir: control?.abrir,
    sim: nav.sim,
    setSim: control?.setSim,
    solicitar: control?.solicitar ?? (() => {}),
  }
  const url = RUTAS[nav.pagina] ?? ''

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden rounded-xl border border-[#CBD5DF] bg-white shadow-[0_18px_40px_-28px_rgba(8,43,73,0.5)]" data-navegador>
      <div className="flex h-11 shrink-0 items-center gap-3 border-b border-[#DCE3EA] bg-[#EEF1F4] px-3">
        <span className="flex gap-1.5" aria-hidden>
          <i className="h-3 w-3 rounded-full bg-[#FF5F57]" />
          <i className="h-3 w-3 rounded-full bg-[#FEBC2E]" />
          <i className="h-3 w-3 rounded-full bg-[#28C840]" />
        </span>
        <span className="flex items-center gap-2 text-[#5B6B79]" aria-hidden>
          <ArrowLeft size={16} />
          <ArrowRight size={16} />
          <RotateCw size={15} />
        </span>
        <span className="flex h-7 min-w-0 flex-1 items-center gap-2 rounded-full bg-white px-3 text-[13px] text-[#3D5468]" data-ag="url">
          {url ? <Lock size={12} className="shrink-0 text-[#0B6B3A]" aria-hidden /> : <Search size={12} className="shrink-0" aria-hidden />}
          <span className="truncate">{url || 'Nueva pestaña'}</span>
        </span>
      </div>
      <div ref={marco} className="relative min-h-0 flex-1">
        {cargando && <span className="ag-carga absolute inset-x-0 top-0 z-30 h-[3px] bg-ty" aria-hidden />}
        <div ref={scroller} className={`no-scrollbar absolute inset-0 overflow-y-auto overflow-x-hidden bg-white ${interactivo ? '' : 'pointer-events-none'}`} data-ventana>
          {nav.pagina === 'vacia' ? (
            <div className="grid h-full place-items-center px-8 text-center">
              <div>
                <p className="text-[15px] font-semibold text-ink">El agente abrirá aquí la tienda en línea</p>
                <p className="mt-1 text-[14px] text-muted">cuando Andrés responda la campaña.</p>
              </div>
            </div>
          ) : (
            <div className="tienda" style={{ zoom, width: ANCHO_PAGINA, '--chrome': '56px' }}>
              <Ventana.Provider value={ventana}>
                <CabeceraSitio />
                {(nav.pagina === 'inicio' || nav.pagina === 'producto') && <Catalogo control={ctl} />}
                {nav.pagina === 'solicitud' && <Solicitud form={nav.form} params={params} esperando={nav.esperando} onEnviar={() => {}} />}
                {nav.pagina === 'enviada' && <Enviada params={params} comprobante={nav.comprobante} />}
              </Ventana.Provider>
            </div>
          )}
        </div>
        <CursorAgente c={cursor} />
      </div>
    </div>
  )
}
