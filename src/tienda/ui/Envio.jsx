import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeft, BarChart3, FastForward, MessageCircle, Pause, Play, RotateCcw } from 'lucide-react'
import { miles, usd } from '../calc/finanzas.js'
import { producto } from '../datos/catalogo.js'
import { nombreAudiencia, nombreCompleto } from '../datos/socios.js'
import { actividad, conversacionesVisibles, guionDe, personalizar, resultado, simulacionEnvio } from '../motor/campana.js'
import { enVivoDe } from '../motor/oportunidades.js'
import * as E from '../estado/estado.js'
import { useTienda } from '../estado/TiendaContext.jsx'
import { Btn, Dialogo, Etiqueta, Foto, Nota } from './base.jsx'
import Telefono from './Telefono.jsx'

const POR_SEGUNDO = 100 / 26 // el envío completo dura unos 26 segundos a velocidad normal
const COLOR = { pendiente: '#D5DDE5', enviado: '#9FB6CB', leido: '#073B63', respondio: '#F4B400', autorizo: '#0E7A5F', baja: '#C8102E' }
const LEYENDA = [['enviado', 'Enviado'], ['leido', 'Leído'], ['respondio', 'En conversación'], ['autorizo', 'Oportunidad'], ['baja', 'Baja']]

const estadoDe = (d, reloj) => {
  const t = d.t
  const ya = (e) => t[e] != null && t[e] <= reloj
  return ya('baja') ? 'baja' : ya('autorizo') ? 'autorizo' : ya('respondio') ? 'respondio' : ya('leido') ? 'leido' : ya('enviado') ? 'enviado' : 'pendiente'
}

/** Cada punto es un socio de la audiencia (muestra representativa) y cambia de color con lo que le ocurre. */
function Malla({ c, reloj }) {
  const ref = useRef(null)
  const sim = useMemo(() => simulacionEnvio(c), [c.id, c.productoId, c.audiencia])
  const muestra = useMemo(() => {
    const cada = Math.max(1, Math.ceil(sim.N / 2400))
    return sim.dest.filter((_, i) => i % cada === 0)
  }, [sim])
  useEffect(() => {
    const cv = ref.current
    if (!cv) return
    const dibujar = () => {
      const w = cv.clientWidth
      const h = cv.clientHeight
      if (!w || !h) return
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      cv.width = w * dpr
      cv.height = h * dpr
      const g = cv.getContext('2d')
      g.scale(dpr, dpr)
      const n = muestra.length
      const cols = Math.max(1, Math.ceil(Math.sqrt((n * w) / h)))
      const filas = Math.ceil(n / cols)
      const paso = Math.min(w / cols, h / filas)
      const r = Math.max(1.2, paso * 0.32)
      const ox = (w - cols * paso) / 2 + paso / 2
      const oy = (h - filas * paso) / 2 + paso / 2
      muestra.forEach((d, i) => {
        g.fillStyle = COLOR[estadoDe(d, reloj)]
        g.beginPath()
        g.arc(ox + (i % cols) * paso, oy + Math.floor(i / cols) * paso, r, 0, 6.2832)
        g.fill()
      })
    }
    dibujar()
    const ro = new ResizeObserver(dibujar)
    ro.observe(cv)
    return () => ro.disconnect()
  }, [muestra, reloj])
  return <canvas ref={ref} className="h-full w-full" role="img" aria-label={`Estado de ${miles(sim.N)} socios de la audiencia`} data-malla />
}

function MiniChat({ c, d, reloj, onAbrir }) {
  const g = guionDe(c, d).filter((m) => m.t <= reloj)
  const ultimo = g[g.length - 1]
  return (
    <button type="button" onClick={onAbrir} className="block w-full rounded-lg border border-[#DCE3EA] bg-white px-3 py-2.5 text-left transition-colors hover:border-tn/60" data-minichat>
      <span className="flex items-center justify-between gap-2">
        <span className="truncate text-[14.5px] font-semibold text-ink">{nombreCompleto(d.s)}</span>
        <span className="shrink-0 text-[12.5px] text-muted">{g.length ? `${g.length} mensajes` : estadoDe(d, reloj) === 'pendiente' ? 'En cola' : 'Mensaje recibido'}</span>
      </span>
      <span className={`mt-1 block truncate rounded-md px-2 py-1 text-[13px] ${ultimo ? (ultimo.de === 'socio' ? 'bg-[#D9FDD3] text-[#111B21]' : 'bg-[#F0F2F5] text-[#111B21]') : 'text-muted'}`}>{ultimo ? ultimo.texto : 'Aún no responde.'}</span>
    </button>
  )
}

export default function Envio({ c }) {
  const { s, set, hacer, recorrido } = useTienda()
  const p = producto(c.productoId)
  const [pausa, setPausa] = useState(false)
  const [rapido, setRapido] = useState(false)
  const [ver, setVer] = useState(null)
  const reloj = c.reloj ?? 0
  const corriendo = reloj > 0 && reloj < 100
  const enPausa = pausa || !!recorrido?.pausado
  const veloz = rapido || !!recorrido?.rapido

  useEffect(() => {
    if (reloj <= 0) hacer(E.relojCampana, c.id, 0.01)
  }, [reloj, c.id, hacer])
  useEffect(() => {
    if (!corriendo || enPausa) return
    let antes = performance.now()
    const id = setInterval(() => {
      const ahora = performance.now()
      const dt = Math.min(0.5, (ahora - antes) / 1000)
      antes = ahora
      set((x) => {
        const y = E.campana(x, c.id)
        return y && y.reloj < 100 ? E.relojCampana(x, c.id, y.reloj + dt * POR_SEGUNDO * (veloz ? 5 : 1)) : x
      })
    }, 160)
    return () => clearInterval(id)
  }, [corriendo, enPausa, veloz, c.id, set])

  const vivo = enVivoDe(c, s.convs)
  const r = resultado(c, reloj, vivo)
  const feed = actividad(c, reloj, 8)
  const chats = useMemo(() => conversacionesVisibles(c, 3), [c.id, c.productoId, c.audiencia])
  const andres = p.id === 'cred-vehicular' && reloj >= 6
  const cifras = [['Enviados', r.enviado], ['Entregados', r.entregado], ['Leídos', r.leido], ['Respuestas', r.respondio], ['Conversaciones activas', r.activas], ['Simulaciones', r.simulo], ['Oportunidades', r.oportunidades]]
  const cerrar = () => set((x) => ({ ...x, ui: { ...x.ui, envioId: null } }))

  return (
    <div className="mx-auto max-w-[1600px] px-5 py-4 sm:px-8" data-envio={c.id}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <button type="button" onClick={cerrar} className="inline-flex items-center gap-1.5 text-[14.5px] font-semibold text-tn hover:underline"><ArrowLeft size={15} aria-hidden /> Campañas</button>
          <h1 className="mt-0.5 flex flex-wrap items-center gap-3 text-[24px] font-extrabold text-tn-deep">
            {c.nombre}
            <Etiqueta tono={reloj >= 100 ? 'verde' : enPausa ? 'amarillo' : 'azul'}>{reloj >= 100 ? 'Envío completado' : enPausa ? 'En pausa' : 'Enviando'}</Etiqueta>
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2" data-controles-envio>
          {corriendo && <Btn variante="linea" tam="sm" icono={enPausa ? Play : Pause} onClick={() => setPausa((v) => !v)} data-pausa>{enPausa ? 'Reanudar' : 'Pausar'}</Btn>}
          {corriendo && <Btn variante={veloz ? 'suave' : 'linea'} tam="sm" icono={FastForward} onClick={() => setRapido((v) => !v)} aria-pressed={veloz} data-rapido>Avance rápido</Btn>}
          <Btn variante="linea" tam="sm" icono={RotateCcw} onClick={() => { setPausa(false); hacer(E.relojCampana, c.id, 0.01) }} data-reiniciar>Reiniciar</Btn>
          <Btn variante="primario" tam="sm" icono={BarChart3} onClick={() => set((x) => E.ir(x, 'resultados', { envioId: null }))} data-ver-resultados>Ver resultados</Btn>
        </div>
      </div>

      <div className="mt-3 h-2 overflow-hidden rounded-full bg-[#DCE3EA]" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(r.avance * 100)} aria-label="Avance del envío">
        <div className="h-full rounded-full bg-tn transition-[width] duration-200" style={{ width: `${r.avance * 100}%` }} />
      </div>

      <dl className="mt-3 grid grid-cols-2 gap-x-6 gap-y-2 sm:grid-cols-4 xl:grid-cols-7" data-cifras>
        {cifras.map(([k, v], i) => (
          <div key={k} className={i >= 3 ? 'border-l-2 border-ty pl-3' : 'border-l-2 border-[#CBD5DF] pl-3'}>
            <dt className="text-[13px] text-muted">{k}</dt>
            <dd className="titulo num text-[26px] font-extrabold leading-tight text-ink">{miles(v)}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-4 grid gap-5 lg:grid-cols-[250px_minmax(0,1fr)_340px]">
        <aside className="space-y-3">
          <div className="overflow-hidden rounded-xl border border-[#DCE3EA] bg-white">
            <Foto img={c.img} alt={p.nombre} className="aspect-[16/10] w-full" />
            <div className="p-4">
              <p className="text-[13px] font-semibold text-tn">{p.nombre}</p>
              <p className="titulo mt-0.5 text-[17px] font-bold leading-snug text-ink">{c.titular}</p>
              <p className="mt-2 text-[14px] text-muted">{nombreAudiencia(c.audiencia)}</p>
              <p className="titulo num text-[22px] font-extrabold text-tn">{miles(r.audiencia)} <span className="text-[14px] font-semibold text-muted">socios</span></p>
            </div>
          </div>
          {(r.volCredito > 0 || r.volInversion > 0) && (
            <div className="rounded-xl border border-[#DCE3EA] bg-white p-4">
              <p className="text-[13px] text-muted">{r.volCredito > 0 ? 'Financiamiento de interés simulado' : 'Inversión de interés simulada'}</p>
              <p className="titulo num text-[22px] font-extrabold text-ink">{usd(r.volCredito || r.volInversion)}</p>
              <Nota className="mt-1">Suma de lo que los socios simularon. No son créditos aprobados, desembolsos ni ingresos.</Nota>
            </div>
          )}
          <Nota>Simulación local con socios ficticios. No se envía ningún mensaje real.</Nota>
        </aside>

        <section className="flex min-h-[320px] flex-col rounded-xl border border-[#DCE3EA] bg-white p-4 lg:h-[calc(100dvh-var(--tn-alto,170px)-150px)] lg:min-h-[360px]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-[16px] font-bold text-ink">Cada punto es un socio de la audiencia</h2>
            <p className="flex flex-wrap gap-x-3 gap-y-1 text-[12.5px] text-muted">
              {LEYENDA.map(([k, t]) => (
                <span key={k} className="inline-flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-full" style={{ background: COLOR[k] }} />{t}</span>
              ))}
            </p>
          </div>
          <div className="mt-3 min-h-0 flex-1"><Malla c={c} reloj={reloj} /></div>
        </section>

        <aside className="flex min-h-0 flex-col gap-4">
          <div>
            <h2 className="text-[13px] font-bold uppercase tracking-[0.06em] text-muted">Conversaciones en curso</h2>
            <div className="mt-2 space-y-2">
              {andres && (
                <button type="button" onClick={() => hacer(E.abrirConvCampana, c.id, 0)} data-abrir-andres className="tn-entra flex w-full items-center gap-3 rounded-lg border-2 border-ty bg-[#FFF8E1] px-3 py-2.5 text-left transition-colors hover:bg-[#FFF1C2]">
                  <MessageCircle size={20} className="shrink-0 text-[#0E7A5F]" aria-hidden />
                  <span className="min-w-0 flex-1">
                    <span className="block text-[15px] font-bold text-ink">Andrés Torres</span>
                    <span className="block truncate text-[13px] text-[#5C4300]">{vivo?.mensajes.some((m) => m.de === 'socio') ? 'Conversación en curso' : 'Abrió el mensaje · responda como él'}</span>
                  </span>
                  <span className="shrink-0 text-[13.5px] font-bold text-tn">Abrir conversación</span>
                </button>
              )}
              {chats.map((d) => <MiniChat key={d.s.n} c={c} d={d} reloj={reloj} onAbrir={() => setVer(d)} />)}
            </div>
          </div>
          <div className="min-h-0">
            <h2 className="text-[13px] font-bold uppercase tracking-[0.06em] text-muted">Actividad en vivo</h2>
            <ul className="mt-2 space-y-1.5" aria-live="off" data-actividad>
              {feed.length === 0 && <li className="text-[14px] text-muted">El envío está por comenzar.</li>}
              {feed.map((e, i) => (
                <li key={`${e.n}-${e.e}`} className={`flex items-start gap-2 text-[14px] leading-snug ${i === 0 ? 'text-ink' : 'text-muted'}`}>
                  <i className="mt-[6px] h-2 w-2 shrink-0 rounded-full" style={{ background: COLOR[e.e === 'simulo' || e.e === 'asesor' ? 'respondio' : e.e] ?? COLOR.enviado }} aria-hidden />
                  {e.texto}
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>

      {ver && (
        <Dialogo titulo={`Conversación de ${nombreCompleto(ver.s)}`} onClose={() => setVer(null)} ancho="max-w-[420px]">
          <Telefono
            compacto
            inactivo
            className="mx-auto h-[540px] w-full max-w-[340px]"
            mensajes={[
              ...(ver.t.enviado <= reloj ? [{ de: 'agente', tipo: 'campana', img: c.img, titular: c.titular, texto: personalizar(c.mensaje, ver.s), hora: '10:14' }] : []),
              ...guionDe(c, ver).filter((m) => m.t <= reloj).map((m) => ({ de: m.de, tipo: 'texto', texto: m.texto, hora: '10:2' + Math.min(9, Math.floor(m.t % 10)) })),
            ]}
          />
          <Nota className="mt-3 text-center">Socio ficticio. La conversación avanza con el envío.</Nota>
        </Dialogo>
      )}
    </div>
  )
}
