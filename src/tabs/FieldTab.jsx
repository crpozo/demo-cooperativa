import { useState } from 'react'
import { AlertTriangle, Check, MapPin } from 'lucide-react'
import AgentHeader from '../components/Pipeline.jsx'
import CoreWindow from '../components/CoreWindow.jsx'
import Phone from '../components/Phone.jsx'
import { Approval, Pill, Stamp, SubTabs } from '../components/ui.jsx'
import { useAgent } from '../agent/AgentContext.jsx'
import { COMITE as K, VISITA as V, VISTAS } from '../data/field.js'
import { fmtUSD } from '../lib/format.js'

export default function FieldTab({ view, onView }) {
  const selector = <SubTabs options={VISTAS} value={view} onChange={onView} />
  return (
    <>
      <div className={view === 'visita' ? 'animate-rise' : 'hidden'}>
        <Visita selector={selector} />
      </div>
      <div className={view === 'comite' ? 'animate-rise' : 'hidden'}>
        <Comite selector={selector} />
      </div>
    </>
  )
}

const CORE_VIS = [{ id: 'exp', label: 'Expediente' }, { id: 'ver', label: 'Verificación en campo' }, { id: 'flu', label: 'Flujo de caja' }]

function Visita({ selector }) {
  const [msgs, setMsgs] = useState([])
  const [fotos, setFotos] = useState({}) // id → 'scan' | 'ok'
  const [valores, setValores] = useState({})
  const [listos, setListos] = useState({})
  const [flujo, setFlujo] = useState(0)
  const [pidiendo, setPidiendo] = useState(false)
  const [decision, setDecision] = useState(null)
  const agent = useAgent('campo-visita', { needs: 'forms' })
  const voz = (patch) => setMsgs((m) => m.map((x) => (x.id === 'voz' ? { ...x, ...patch } : x)))

  const play = () => {
    setMsgs([])
    setFotos({})
    setValores({})
    setListos({})
    setFlujo(0)
    setPidiendo(false)
    setDecision(null)
    agent.start(async (a) => {
      a.stage(1, 'Transcribiendo la nota de voz dictada por el oficial…')
      setMsgs([{ id: 'voz', from: 'out', kind: 'voice', dur: '0:35', playing: true, transcript: '', time: '10:12' }])
      await a.go('telefono-campo', 'transcribiendo')
      await a.type(V.voz, (t) => voz({ transcript: t }), 2600)
      voz({ playing: false })

      a.stage(2, 'Analizando las fotos del negocio y del inventario…')
      for (const id of ['rotulo', 'inventario']) {
        await a.go(`foto-${id}`, 'analizando foto')
        setFotos((f) => ({ ...f, [id]: 'scan' }))
        await a.wait(900)
        setFotos((f) => ({ ...f, [id]: 'ok' }))
        await a.wait(250)
      }

      a.stage(3, 'Llenando la Ficha de Verificación en Campo…')
      for (const f of V.ficha) {
        await a.go(`ficha-${f.id}`, 'escribiendo')
        await a.click()
        await a.type(f.valor, (v) => setValores((s) => ({ ...s, [f.id]: v })), 340)
        setListos((s) => ({ ...s, [f.id]: true }))
      }

      a.stage(4, 'Calculando el flujo de caja mensual estimado…')
      await a.go('flujo', 'calculando')
      for (let i = 1; i <= V.flujo.length; i++) {
        setFlujo(i)
        await a.wait(380)
      }
      await a.wait(400)
      a.hide()
      if (a.perms().auto) {
        setDecision('auto')
        a.done('Ficha guardada en el expediente sin revisión humana')
      } else {
        setPidiendo(true)
        a.awaiting()
      }
    })
  }

  const decidir = (d) => {
    setDecision(d)
    agent.finish(d === 'approved' ? 'Ficha de campo guardada en el expediente SOL-2026-004817' : 'Ficha descartada · el oficial la llenará manualmente')
  }

  return (
    <div className="space-y-4">
      <AgentHeader agent={agent} onPlay={play} extra={selector} title="Visita de campo" description="Oficial de microcrédito en terreno · SOL-2026-004817 · Carlos Andrés Mendoza" stages={V.etapas} impact={V.impacto} />

      <div className="grid items-start gap-4 md:grid-cols-[236px_minmax(0,1fr)] xl:grid-cols-[236px_minmax(0,250px)_minmax(0,1fr)]">
        <div data-agent="telefono-campo" className={agent.on('telefono-campo') ? 'agent-focus !rounded-[36px]' : ''}>
          <Phone dark name="Visita de campo" initials="DN" status="D. Narváez · en terreno" messages={msgs} className="h-[468px] max-w-[236px]">
            {msgs.length ? (
              <p className="animate-rise mx-auto flex w-fit items-center gap-1 rounded-md bg-white/80 px-2 py-1 font-mono text-[9px] text-zinc-600">
                <MapPin size={10} aria-hidden /> GPS −0.2105, −78.4880 · La Floresta
              </p>
            ) : (
              <p className="mx-auto mt-6 max-w-[85%] text-center text-[10.5px] leading-snug text-zinc-500">El oficial dicta lo que ve. No llena formularios en el local.</p>
            )}
          </Phone>
        </div>

        <div className="grid grid-cols-2 gap-3 xl:grid-cols-1">
          <Foto id="rotulo" titulo="Fachada del negocio" etiqueta="Rótulo comercial verificado · 98%" caja="left-[14%] top-[10%] h-[24%] w-[72%]" estado={fotos.rotulo} agent={agent}>
            <rect width="240" height="150" fill="#DCE6F2" />
            <rect y="112" width="240" height="38" fill="#B8BEC7" />
            <rect x="18" y="14" width="204" height="100" fill="#EFE7DA" />
            <rect x="34" y="16" width="172" height="34" rx="3" fill="#0B3D91" />
            <text x="120" y="31" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#fff">PAPELERÍA</text>
            <text x="120" y="43" textAnchor="middle" fontSize="8.5" fontWeight="600" fill="#fff">EL POLITÉCNICO</text>
            <rect x="34" y="60" width="96" height="54" fill="#C9D8E8" stroke="#8A97A6" />
            {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
              <rect key={i} x={40 + (i % 4) * 22} y={66 + Math.floor(i / 4) * 22} width="16" height="16" rx="1.5" fill={['#F2C500', '#C8202F', '#1B4AA0', '#0F766E'][i % 4]} opacity="0.75" />
            ))}
            <rect x="150" y="60" width="46" height="54" fill="#7A5B3A" />
            <circle cx="188" cy="88" r="2" fill="#E8D9B5" />
          </Foto>
          <Foto id="inventario" titulo="Interior e inventario" etiqueta="Inventario activo · 96%" caja="left-[6%] top-[8%] h-[62%] w-[88%]" estado={fotos.inventario} agent={agent}>
            <rect width="240" height="150" fill="#F1ECE3" />
            {[18, 52, 86].map((y, r) => (
              <g key={y}>
                <rect x="16" y={y + 26} width="208" height="4" fill="#8B6B45" />
                {Array.from({ length: 11 }, (_, i) => (
                  <rect key={i} x={20 + i * 18.5} y={y + (i % 3) * 3} width="15" height={26 - (i % 3) * 3} rx="1.5" fill={['#1B4AA0', '#F2C500', '#C8202F', '#0F766E', '#7C3AED', '#A1A1AA'][(i + r * 2) % 6]} opacity="0.78" />
                ))}
              </g>
            ))}
            <rect x="0" y="122" width="240" height="28" fill="#B79A72" />
            <rect x="150" y="112" width="52" height="14" rx="2" fill="#3F3F46" />
          </Foto>
        </div>

        <CoreWindow className="md:col-span-2 xl:col-span-1" url="core.coacpolitecnica.fin.ec/credito/SOL-2026-004817/verificacion" tabs={CORE_VIS} active="ver">
          <p className="border-b border-zinc-200 px-3.5 py-2 text-[12.5px] font-semibold text-ink">Ficha de Verificación en Campo</p>
          <div className="grid grid-cols-6 gap-x-3 gap-y-2 p-3.5">
            {V.ficha.map((f) => (
              <div key={f.id} className={f.ancho === 2 ? 'col-span-3' : 'col-span-2'}>
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor={`ficha-${f.id}`} className="whitespace-nowrap text-[11.5px] font-medium text-muted">
                    {f.label}
                  </label>
                  {listos[f.id] && <span className="animate-rise whitespace-nowrap text-[10.5px] text-muted">{f.fuente}</span>}
                </div>
                <input
                  id={`ficha-${f.id}`}
                  data-agent={`ficha-${f.id}`}
                  value={valores[f.id] ?? ''}
                  onChange={(e) => setValores((s) => ({ ...s, [f.id]: e.target.value }))}
                  placeholder="—"
                  className={`mt-1 h-8 w-full rounded-md border px-2.5 text-[13px] text-ink placeholder:text-zinc-300 focus:border-zinc-400 focus:outline-none ${f.mono ? 'num' : ''} ${agent.on(`ficha-${f.id}`) ? 'agent-focus border-brand' : 'border-zinc-200'}`}
                />
              </div>
            ))}
          </div>

          <div data-agent="flujo" className={`mx-3.5 rounded-lg border border-zinc-200 ${agent.on('flujo') ? 'agent-focus border-brand' : ''}`}>
            <p className="border-b border-zinc-200 px-3 py-2 text-[12px] font-semibold text-ink">Flujo de caja mensual estimado</p>
            <table className="w-full text-[12.5px]">
              <tbody>
                {V.flujo.map((r, i) => (
                  <tr key={r.k} className={`border-b border-zinc-100 last:border-0 ${r.total ? 'bg-emerald-50/60' : ''}`}>
                    <td className={`px-3 py-1.5 ${r.total ? 'font-semibold text-ink' : 'text-zinc-600'}`}>{r.k}</td>
                    <td className="num px-3 py-1.5 text-right">{flujo > i ? <span className={`animate-rise inline-block ${r.total ? 'text-[15px] font-semibold text-emerald-700' : 'text-ink'}`}>{r.v}</span> : <span className="text-zinc-300">—</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {flujo >= V.flujo.length && (
              <p className="animate-rise border-t border-zinc-200 px-3 py-2 text-[11.5px] text-zinc-600">
                Cubre <span className="num font-semibold text-ink">3.7 veces</span> la cuota solicitada de <span className="num">$292.52</span>.
              </p>
            )}
          </div>

          <div className="p-3.5">
            {pidiendo || decision ? (
              <Approval description="Guardar la Ficha de Verificación en Campo en el expediente SOL-2026-004817." decision={decision} onApprove={() => decidir('approved')} onReject={() => decidir('rejected')} done="Ficha guardada. El oficial no tuvo que digitar nada." />
            ) : (
              <p className="rounded-lg border border-dashed border-zinc-200 px-3 py-2.5 text-center text-[12px] text-muted">La ficha se guarda solo con la aprobación del oficial.</p>
            )}
          </div>
        </CoreWindow>
      </div>
    </div>
  )
}

/** Tarjeta tipo fotografía (ilustración) con la caja delimitadora de lo detectado. */
function Foto({ id, titulo, etiqueta, caja, estado, agent, children }) {
  return (
    <figure data-agent={`foto-${id}`} className={`overflow-hidden rounded-xl border bg-white ${agent.on(`foto-${id}`) ? 'agent-focus border-brand' : 'border-zinc-200'}`}>
      <div className="relative overflow-hidden">
        <svg viewBox="0 0 240 150" className="block w-full" role="img" aria-label={`${titulo} (ilustración)`}>
          {children}
        </svg>
        {estado === 'scan' && <span className="scan-line" aria-hidden />}
        {estado === 'ok' && (
          <span className={`animate-rise absolute rounded-[4px] border-2 border-brand bg-brand/10 ${caja}`}>
            <span className="num absolute -top-[9px] left-1 whitespace-nowrap rounded-sm bg-brand px-1 text-[8.5px] font-semibold leading-[13px] text-white">{etiqueta}</span>
          </span>
        )}
        <span className="num absolute bottom-1 right-1.5 rounded bg-black/55 px-1 text-[8px] leading-[13px] text-white">14/12/2026 10:1{id === 'rotulo' ? 0 : 1}</span>
      </div>
      <figcaption className="flex items-center justify-between gap-2 px-2.5 py-1.5">
        <span className="truncate text-[11.5px] font-medium text-ink">{titulo}</span>
        {estado === 'ok' ? <Check size={13} strokeWidth={2.5} className="shrink-0 text-emerald-600" aria-label="Verificada" /> : <span className="shrink-0 text-[10.5px] text-zinc-400">Ilustración</span>}
      </figcaption>
    </figure>
  )
}

const COLS = 'grid grid-cols-[minmax(0,1.2fr)_80px_74px_minmax(0,1fr)_128px] items-center gap-x-3 px-3.5'
const CORE_COM = [{ id: 'ses', label: 'Sesión de hoy', count: 5 }, { id: 'gar', label: 'Garantías' }, { id: 'lim', label: 'Límites' }]
const TOTAL = K.solicitudes.reduce((a, s) => a + s.monto, 0)

function Comite({ selector }) {
  const [vistas, setVistas] = useState(0)
  const [garantias, setGarantias] = useState(false)
  const [concentracion, setConcentracion] = useState(false)
  const [acta, setActa] = useState(null) // { filas, observacion, citas, sello }
  const [pidiendo, setPidiendo] = useState(false)
  const [decision, setDecision] = useState(null)
  const agent = useAgent('campo-comite', { needs: 'tables' })

  const play = () => {
    setVistas(0)
    setGarantias(false)
    setConcentracion(false)
    setActa(null)
    setPidiendo(false)
    setDecision(null)
    agent.start(async (a) => {
      a.stage(1, `Revisando las 5 solicitudes del comité de hoy (${fmtUSD(TOTAL)})…`)
      for (const [i, s] of K.solicitudes.entries()) {
        await a.go(`sol-${s.id}`, 'revisando')
        setVistas(i + 1)
      }

      a.stage(2, 'Agrupando las garantías por tipo…')
      await a.go('garantias', 'agrupando')
      await a.wait(350)
      setGarantias(true)
      await a.wait(800)

      a.stage(3, 'Midiendo la concentración por sector…')
      await a.go('concentracion', 'midiendo')
      await a.wait(350)
      setConcentracion(true)
      await a.wait(1100)

      a.stage(4, 'Redactando el borrador del Acta de Comité…')
      setActa({ filas: 0, observacion: '', citas: 0 })
      await a.go('acta-tabla', 'redactando')
      for (let i = 1; i <= K.solicitudes.length; i++) {
        setActa((x) => ({ ...x, filas: i }))
        await a.wait(230)
      }
      await a.go('acta-obs', 'escribiendo')
      await a.type(K.observacion, (t) => setActa((x) => ({ ...x, observacion: t })), 1800)
      for (let i = 1; i <= K.citas.length; i++) {
        setActa((x) => ({ ...x, citas: i }))
        await a.wait(200)
      }
      setActa((x) => ({ ...x, sello: true }))
      a.hide()
      await a.wait(400)
      if (a.perms().auto) {
        setDecision('auto')
        a.done('Acta archivada sin revisión humana')
      } else {
        setPidiendo(true)
        a.awaiting()
      }
    })
  }

  const decidir = (d) => {
    setDecision(d)
    agent.finish(d === 'approved' ? 'Acta aprobada · lista para la firma de los miembros del comité' : 'Borrador de acta rechazado')
  }
  const aprobada = decision === 'approved' || decision === 'auto'

  return (
    <div className="space-y-4">
      <AgentHeader agent={agent} onPlay={play} extra={selector} title="Comité de crédito" description={`Sesión N.º ${K.sesion} · 5 solicitudes · ${fmtUSD(TOTAL)} en total`} stages={K.etapas} impact={K.impacto} />

      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,410px)]">
        <CoreWindow url={`core.coacpolitecnica.fin.ec/comite/sesion/${K.sesion}`} tabs={CORE_COM} active="ses">
          <div className="overflow-x-auto">
            <div className="min-w-[540px]" role="table" aria-label="Solicitudes del comité">
              <div className={`${COLS} border-b border-zinc-200/80 bg-subtle py-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.08em] text-muted`} role="row">
                <span>Solicitud</span>
                <span>Sector</span>
                <span className="text-right">Monto</span>
                <span>Garantía</span>
                <span>Propuesta</span>
              </div>
              {K.solicitudes.map((s, i) => {
                const vista = vistas > i
                const marcada = concentracion && s.sector === K.concentracion.sector
                return (
                  <div key={s.id} role="row" data-agent={`sol-${s.id}`} className={`${COLS} border-b border-zinc-100 py-2 text-[12.5px] transition-colors duration-200 last:border-0 ${agent.on(`sol-${s.id}`) ? 'agent-focus' : marcada ? 'bg-amber-50/60' : ''}`}>
                    <span className="min-w-0">
                      <span className="block font-medium leading-snug text-ink">{s.socio}</span>
                      <span className="num block text-[11px] text-muted">{s.id}</span>
                    </span>
                    <span className={marcada ? 'font-medium text-amber-800' : 'text-zinc-600'}>{s.sector}</span>
                    <span className="num text-right text-ink">{fmtUSD(s.monto)}</span>
                    <span className="text-zinc-600">{vista ? <span className="animate-rise block leading-snug">{s.garantia}</span> : <span className="text-zinc-300">—</span>}</span>
                    <span>
                      {!vista ? (
                        <span className="text-[12px] text-zinc-300">Sin revisar</span>
                      ) : s.alerta && concentracion ? (
                        <Pill tone="amber" icon={AlertTriangle} className="animate-rise">
                          Con observación
                        </Pill>
                      ) : (
                        <span className="animate-rise flex items-center gap-1 text-[12px] font-medium text-emerald-700">
                          <Check size={12} strokeWidth={3} aria-hidden /> Aprobar
                        </span>
                      )}
                    </span>
                  </div>
                )
              })}
              <div className={`${COLS} border-t border-zinc-200 bg-subtle py-2 text-[12.5px]`}>
                <span className="font-semibold text-ink">Total de la sesión</span>
                <span />
                <span className="num text-right font-semibold text-ink">{fmtUSD(TOTAL)}</span>
                <span />
                <span />
              </div>
            </div>
          </div>

          <div className="grid gap-3 border-t border-zinc-200 p-3.5 sm:grid-cols-2">
            <div data-agent="garantias" className={`rounded-lg border border-zinc-200 p-3 ${agent.on('garantias') ? 'agent-focus border-brand' : ''}`}>
              <p className="text-[12px] font-semibold text-ink">Garantías agrupadas</p>
              {garantias ? (
                <ul className="mt-2 space-y-2">
                  {K.garantias.map((g) => (
                    <li key={g.tipo} className="animate-rise">
                      <span className="flex items-baseline justify-between gap-2 text-[12px]">
                        <span className="text-zinc-700">
                          {g.tipo} · <span className="num">{g.n}</span>
                        </span>
                        <span className="num font-medium text-ink">{fmtUSD(g.monto)}</span>
                      </span>
                      <span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-zinc-100">
                        <span className="block h-full rounded-full bg-brand" style={{ width: `${(g.monto / TOTAL) * 100}%` }} />
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2 text-[12px] text-zinc-300">Sin agrupar</p>
              )}
            </div>
            <div data-agent="concentracion" className={`rounded-lg border p-3 ${agent.on('concentracion') ? 'agent-focus border-brand' : concentracion ? 'border-amber-300 bg-amber-50/50' : 'border-zinc-200'}`}>
              <p className="flex items-center gap-1.5 text-[12px] font-semibold text-ink">
                {concentracion && <AlertTriangle size={13} className="text-amber-600" aria-hidden />} Concentración sectorial
              </p>
              {concentracion ? (
                <div className="animate-rise mt-2">
                  <p className="text-[12px] text-zinc-700">
                    {K.concentracion.sector}: <span className="num font-semibold text-amber-800">{K.concentracion.pct}%</span> de la sesión · límite interno <span className="num">{K.concentracion.limite}%</span>
                  </p>
                  <div className="relative mt-2 h-1.5 rounded-full bg-white">
                    <span className="block h-full rounded-full bg-amber-500" style={{ width: `${K.concentracion.pct}%` }} />
                    <span className="absolute -top-1 h-3.5 w-px bg-ink" style={{ left: `${K.concentracion.limite}%` }} aria-hidden />
                  </div>
                  <p className="mt-1.5 text-[11px] text-zinc-600">1 alerta: SOL-4829 supera el límite.</p>
                </div>
              ) : (
                <p className="mt-2 text-[12px] text-zinc-300">Sin medir</p>
              )}
            </div>
          </div>
        </CoreWindow>

        <div className="space-y-3">
          <article className="overflow-hidden rounded-xl border border-zinc-300/80 bg-white shadow-[0_12px_32px_-18px_rgba(9,9,11,0.3)]">
            <header className="border-b-2 border-ink px-4 py-3">
              <p className="font-mono text-[9.5px] uppercase tracking-[0.12em] text-muted">COAC Politécnica · Formato simulado</p>
              <div className="flex items-start justify-between gap-3">
                <h2 className="text-[14px] font-semibold leading-tight text-ink">Acta de Comité de Crédito</h2>
                <p className="num whitespace-nowrap text-[12px] font-semibold text-ink">N.º {K.sesion}</p>
              </div>
              <p className="mt-0.5 text-[11.5px] text-muted">Quito, 14/12/2026 · Quórum: 3 de 3 miembros (Gerencia, Crédito, Riesgos)</p>
            </header>

            <div data-agent="acta-tabla" className={`px-4 py-3 ${agent.on('acta-tabla') ? 'agent-focus' : ''}`}>
              <p className="font-mono text-[9.5px] uppercase tracking-wider text-muted">Resoluciones propuestas</p>
              <table className="mt-1.5 w-full text-[12px]">
                <tbody>
                  {K.solicitudes.map((s, i) => (
                    <tr key={s.id} className="border-b border-zinc-100 last:border-0">
                      {acta && acta.filas > i ? (
                        <>
                          <td className="num animate-rise py-1.5 text-zinc-600">{s.id}</td>
                          <td className="num animate-rise py-1.5 text-right text-ink">{fmtUSD(s.monto)}</td>
                          <td className={`animate-rise py-1.5 pl-3 text-right font-medium ${s.alerta ? 'text-amber-700' : 'text-emerald-700'}`}>{s.alerta ? 'Aprobar con observación' : 'Aprobar'}</td>
                        </>
                      ) : (
                        <td colSpan={3} className="py-[9px]">
                          <span className="block h-2.5 rounded bg-zinc-100" />
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div data-agent="acta-obs" className={`border-t border-zinc-200 px-4 py-3 ${agent.on('acta-obs') ? 'agent-focus' : ''}`}>
              <p className="font-mono text-[9.5px] uppercase tracking-wider text-muted">Observaciones</p>
              <p className={`mt-1 min-h-[76px] text-[12.5px] leading-relaxed text-ink ${agent.on('acta-obs') ? 'caret' : ''}`}>{acta?.observacion}</p>
              <div className="mt-1.5 flex min-h-[22px] flex-wrap gap-1.5">
                {K.citas.slice(0, acta?.citas ?? 0).map((c) => (
                  <span key={c} className="animate-rise rounded-md border border-zinc-200 bg-brand-tint px-1.5 py-0.5 text-[11px] font-medium text-brand">
                    {c}
                  </span>
                ))}
              </div>
            </div>

            <footer className="flex min-h-[46px] items-center justify-between gap-3 border-t border-zinc-200 bg-subtle px-4 py-2">
              <p className="text-[11px] text-muted">Citas normativas ilustrativas</p>
              {acta?.sello ? <Stamp tone={aprobada ? 'green' : 'amber'}>{aprobada ? 'Aprobada · para firmas' : 'Listo para firma del comité'}</Stamp> : <p className="font-mono text-[10px] uppercase tracking-wider text-muted">Sin generar</p>}
            </footer>
          </article>

          {(pidiendo || decision) && (
            <Approval
              description={`Aprobar el borrador del Acta N.º ${K.sesion} y enviarlo a firma de los miembros del comité.`}
              approveLabel="Aprobar acta"
              decision={decision}
              onApprove={() => decidir('approved')}
              onReject={() => decidir('rejected')}
              done="Acta aprobada. Las resoluciones las toma el comité; el agente solo redacta."
            />
          )}
        </div>
      </div>
    </div>
  )
}
