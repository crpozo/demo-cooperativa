import { useCallback, useEffect, useRef } from 'react'
import { ChevronLeft, ChevronRight, FastForward, Maximize, Pause, Play, RotateCcw, SkipForward, Store, X } from 'lucide-react'
import { miles, usd } from '../calc/finanzas.js'
import { resultado } from '../motor/campana.js'
import { enVivoDe } from '../motor/oportunidades.js'
import * as E from '../estado/estado.js'
import { ESCENAS, ID_CAMPANA, estadoEscena } from '../estado/recorrido.js'
import { useTienda } from '../estado/TiendaContext.jsx'
import { Btn, Dato, Dialogo, Nota } from './base.jsx'

export const NUEVO_RECORRIDO = { escena: 0, t: 0, hechos: 0, pausado: false, rapido: false, esperando: false, fin: false }
// «Saltar»: lleva al siguiente momento clave (conversación, oportunidad, resultados).
const CLAVES = [5, 9, 11]

/** Recorrido «De una campaña a una oportunidad»: barra de control, teclado y resumen final. */
export default function Recorrido() {
  const { s, set, recorrido: r, setRecorrido } = useTienda()
  const ref = useRef(r)
  ref.current = r
  const poner = useCallback((x) => {
    ref.current = x
    setRecorrido(x)
  }, [setRecorrido])

  const ir = useCallback((i) => {
    const n = Math.max(0, Math.min(ESCENAS.length - 1, i))
    set(estadoEscena(n))
    poner({ ...ref.current, escena: n, t: 0, hechos: 0, esperando: false, fin: false })
    window.scrollTo({ top: 0 })
  }, [set, poner])
  const siguiente = useCallback(() => {
    const x = ref.current
    if (x.escena >= ESCENAS.length - 1) return poner({ ...x, fin: true, esperando: false })
    const esc = ESCENAS[x.escena]
    const desde = x.hechos
    set((st) => {
      try {
        let y = st
        for (const p of esc.pasos.slice(desde)) y = p.hacer(y)
        return ESCENAS[x.escena + 1].entrar(y)
      } catch {
        return estadoEscena(x.escena + 1)
      }
    })
    poner({ ...x, escena: x.escena + 1, t: 0, hechos: 0, esperando: false })
    window.scrollTo({ top: 0 })
  }, [set, poner])
  const salir = useCallback(() => poner(null), [poner])
  const saltar = useCallback(() => {
    const destino = CLAVES.find((k) => k > ref.current.escena)
    if (destino == null) poner({ ...ref.current, fin: true })
    else ir(destino)
  }, [ir, poner])
  const pantalla = () => (document.fullscreenElement ? document.exitFullscreen?.() : document.documentElement.requestFullscreen?.().catch(() => {}))

  const activo = !!r && !r.pausado && !r.esperando && !r.fin
  useEffect(() => {
    if (!activo) return
    const id = setInterval(() => {
      const x = ref.current
      if (!x) return
      const esc = ESCENAS[x.escena]
      const t = x.t + 0.1 * (x.rapido ? 3 : 1)
      let hechos = x.hechos
      while (hechos < esc.pasos.length && esc.pasos[hechos].t <= t) {
        const paso = esc.pasos[hechos]
        set((st) => {
          try {
            return paso.hacer(st)
          } catch {
            return st
          }
        })
        hechos++
      }
      if (t >= esc.dur) {
        ref.current = { ...x, t: esc.dur, hechos }
        if (esc.espera && !x.rapido) poner({ ...ref.current, esperando: true })
        else siguiente()
      } else poner({ ...x, t, hechos })
    }, 100)
    return () => clearInterval(id)
  }, [activo, set, poner, siguiente])

  useEffect(() => {
    if (!r) return
    const k = (e) => {
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.metaKey || e.ctrlKey || e.altKey) return
      const x = ref.current
      const tecla = e.key.toLowerCase()
      if (e.key === 'ArrowRight') siguiente()
      else if (e.key === 'ArrowLeft') ir(x.escena - 1)
      else if (e.key === ' ') poner({ ...x, pausado: !x.pausado })
      else if (tecla === 'r') ir(0)
      else if (tecla === 'v') poner({ ...x, rapido: !x.rapido })
      else if (tecla === 'f') pantalla()
      else if (tecla === 's') saltar()
      else if (e.key === 'Escape' && !document.querySelector('.tienda [role="dialog"]')) salir()
      else return
      e.preventDefault()
    }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [!!r, siguiente, ir, poner, saltar, salir])

  if (!r) return null
  const esc = ESCENAS[r.escena]
  const c = E.campana(s, ID_CAMPANA)
  const res = r.fin && c ? resultado(c, c.reloj, enVivoDe(c, s.convs)) : null
  const icono = 'grid h-10 w-10 shrink-0 place-items-center rounded-lg text-white/85 transition-colors hover:bg-white/10 hover:text-white disabled:opacity-35'

  return (
    <>
      <div className="fixed inset-x-0 bottom-0 z-[60] bg-tn-deep text-white shadow-[0_-8px_24px_-12px_rgba(8,43,73,0.6)]" role="region" aria-label="Recorrido comercial" data-recorrido={r.escena}>
        <div className="h-1 bg-white/15"><div className="h-full bg-ty transition-[width] duration-150" style={{ width: `${((r.escena + Math.min(1, r.t / esc.dur)) / ESCENAS.length) * 100}%` }} /></div>
        <div className="mx-auto flex max-w-[1720px] items-center gap-3 px-3 py-2 sm:px-6">
          <span className="num hidden shrink-0 rounded-md bg-white/10 px-2.5 py-1 text-[14px] font-bold sm:block">{r.escena + 1} / {ESCENAS.length}</span>
          <div className="min-w-0 flex-1">
            <p className="titulo truncate text-[17px] font-bold leading-tight">{esc.titulo}</p>
            <p className="hidden truncate text-[14.5px] text-white/80 md:block">{r.esperando ? 'Es su turno: pruebe los cambios y pulse Siguiente cuando quiera continuar.' : esc.texto}</p>
          </div>
          <div className="flex shrink-0 items-center gap-0.5">
            <button type="button" className={icono} onClick={() => ir(r.escena - 1)} disabled={r.escena === 0} aria-label="Escena anterior (flecha izquierda)" title="Anterior (←)"><ChevronLeft size={20} aria-hidden /></button>
            <button type="button" className={icono} onClick={() => poner({ ...r, pausado: !r.pausado })} aria-label={r.pausado ? 'Reanudar (espacio)' : 'Pausar (espacio)'} title={r.pausado ? 'Reanudar (espacio)' : 'Pausar (espacio)'} data-recorrido-pausa>{r.pausado ? <Play size={18} aria-hidden /> : <Pause size={18} aria-hidden />}</button>
            <button type="button" onClick={siguiente} data-recorrido-siguiente className={`inline-flex h-10 items-center gap-1.5 rounded-lg px-3 text-[14.5px] font-bold transition-colors ${r.esperando ? 'bg-ty text-tn-deep' : 'bg-white/10 hover:bg-white/20'}`} title="Siguiente (→)">Siguiente <ChevronRight size={17} aria-hidden /></button>
            <button type="button" className={`${icono} ${r.rapido ? '!bg-ty !text-tn-deep' : ''} hidden sm:grid`} onClick={() => poner({ ...r, rapido: !r.rapido })} aria-pressed={r.rapido} aria-label="Modo rápido (V)" title="Modo rápido (V)"><FastForward size={18} aria-hidden /></button>
            <button type="button" className={`${icono} hidden sm:grid`} onClick={saltar} aria-label="Saltar al siguiente momento clave (S)" title="Saltar al siguiente momento clave (S)"><SkipForward size={18} aria-hidden /></button>
            <button type="button" className={`${icono} hidden md:grid`} onClick={() => ir(0)} aria-label="Reiniciar (R)" title="Reiniciar (R)"><RotateCcw size={17} aria-hidden /></button>
            <button type="button" className={`${icono} hidden md:grid`} onClick={pantalla} aria-label="Pantalla completa (F)" title="Pantalla completa (F)"><Maximize size={17} aria-hidden /></button>
            <button type="button" className={`${icono} hidden lg:grid`} onClick={() => { salir(); set((x) => E.ir(x, 'catalogo')) }} aria-label="Volver al catálogo" title="Volver al catálogo"><Store size={17} aria-hidden /></button>
            <button type="button" className={icono} onClick={salir} aria-label="Salir del recorrido (Esc)" title="Salir del recorrido (Esc)" data-recorrido-salir><X size={19} aria-hidden /></button>
          </div>
        </div>
      </div>

      {r.fin && (
        <Dialogo
          titulo="De una campaña a una oportunidad"
          onClose={salir}
          ancho="max-w-[620px]"
          pie={
            <>
              <Btn variante="linea" icono={RotateCcw} onClick={() => ir(0)}>Repetir</Btn>
              <Btn variante="linea" icono={Store} onClick={() => { salir(); set((x) => E.ir(x, 'catalogo')) }}>Volver al catálogo</Btn>
              <Btn onClick={() => { salir(); set((x) => E.ir(x, 'resultados')) }}>Ver los resultados</Btn>
            </>
          }
        >
          <div data-resumen-final>
            <p className="text-[16px] leading-relaxed text-ink">Una persona del equipo comercial describió la campaña con sus palabras. Los agentes conversaron con cada socio, calcularon las simulaciones y entregaron a los asesores solo los casos con autorización.</p>
            {res && (
              <div className="mt-4">
                <Dato k="Socios que recibieron la campaña" v={miles(res.enviado)} />
                <Dato k="Respondieron por WhatsApp" v={miles(res.respondio)} />
                <Dato k="Simularon su cuota" v={miles(res.simulo)} />
                <Dato k="Oportunidades con contacto autorizado" v={miles(res.oportunidades)} fuerte />
                <Dato k="Financiamiento de interés simulado" v={usd(res.volCredito)} />
              </div>
            )}
            <Nota className="mt-4">Datos simulados con socios ficticios. No se envió ningún mensaje real; los montos no son créditos aprobados ni desembolsos, y la decisión de crédito es siempre de la Cooperativa.</Nota>
          </div>
        </Dialogo>
      )}
    </>
  )
}
