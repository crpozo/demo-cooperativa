import { useState } from 'react'
import { Check, MapPin } from 'lucide-react'
import AgentHeader from '../components/Pipeline.jsx'
import CoreWindow from '../components/CoreWindow.jsx'
import Phone from '../components/Phone.jsx'
import { Approval, Card, PageHeader, Pill, SubTabs } from '../components/ui.jsx'
import { useAgent } from '../agent/AgentContext.jsx'
import { INDICADORES as I, VISITA as V, VISTAS } from '../data/field.js'
import { fmtPct, fmtUSD } from '../lib/format.js'

export default function FieldTab({ view, onView }) {
  const selector = <SubTabs options={VISTAS} value={view} onChange={onView} />
  return (
    <>
      <div className={view === 'visita' ? 'animate-rise' : 'hidden'}>
        <Visita selector={selector} />
      </div>
      <div className={view === 'indicadores' ? 'animate-rise' : 'hidden'}>
        <Indicadores selector={selector} />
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

function Spark({ serie, color = 'var(--brand-primary)', label }) {
  const W = 120
  const H = 34
  const min = Math.min(...serie)
  const max = Math.max(...serie)
  const pts = serie.map((v, i) => [4 + (i / (serie.length - 1)) * (W - 8), H - 5 - ((v - min) / (max - min || 1)) * (H - 10)])
  const [lx, ly] = pts[pts.length - 1]
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-[34px] w-[120px] shrink-0" role="img" aria-label={label}>
      <polyline points={pts.map((p) => p.join(',')).join(' ')} fill="none" stroke={color} strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={lx} cy={ly} r="3" fill={color} stroke="#fff" strokeWidth="1.5" />
    </svg>
  )
}

const Simulado = () => <span className="whitespace-nowrap rounded border border-zinc-200 bg-subtle px-1 font-mono text-[9px] uppercase leading-[15px] tracking-wider text-muted">Simulado</span>

/** Dashboard de indicadores financieros: una tarjeta por indicador, con valores simulados. */
function Indicadores({ selector }) {
  const c = I.colocacion
  const pctMeta = (c.monto / c.meta) * 100
  const rango = `${I.meses[0]}–${I.meses[I.meses.length - 1]}`
  return (
    <div className="space-y-4">
      <PageHeader
        title="Indicadores financieros"
        description={`Corte al ${I.corte} · Todos los valores son datos simulados`}
        right={
          <div className="flex max-w-full flex-wrap items-center gap-2 lg:shrink-0">
            {selector}
            <Pill tone="amber">Datos simulados</Pill>
          </div>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Card className="p-4 sm:col-span-2">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-[13px] font-semibold text-ink">Colocación del mes</h2>
              <p className="mt-0.5 text-[11.5px] leading-snug text-muted">Crédito desembolsado en noviembre · {c.operaciones} operaciones</p>
            </div>
            <Simulado />
          </div>
          <div className="mt-3 flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
            <div className="flex flex-wrap items-baseline gap-x-5 gap-y-1">
              <p>
                <span className="num text-[28px] font-semibold leading-none tracking-tight text-brand">{fmtUSD(c.monto)}</span>
                <span className="ml-1.5 text-[11.5px] text-muted">USD</span>
              </p>
              <p>
                <span className="num text-[28px] font-semibold leading-none tracking-tight text-ink">{fmtPct(pctMeta, 1)}</span>
                <span className="ml-1.5 text-[11.5px] text-muted">de la meta mensual</span>
              </p>
            </div>
            <Spark serie={c.serie} label={`Tendencia de colocación ${rango}`} />
          </div>
          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-zinc-100">
            <div className="h-full rounded-full bg-brand" style={{ width: `${Math.min(pctMeta, 100)}%` }} />
          </div>
          <p className="mt-1.5 flex justify-between gap-3 text-[11px] text-muted">
            <span>
              Meta del mes <span className="num text-zinc-700">{fmtUSD(c.meta)}</span>
            </span>
            <span>Tendencia {rango}</span>
          </p>
        </Card>

        {I.lista.map((k) => {
          const ok = k.menorEsMejor ? k.valor <= k.limite : k.valor >= k.limite
          return (
            <Card key={k.id} className="flex flex-col p-4">
              <div className="flex items-start justify-between gap-3">
                <h2 className="text-[13px] font-semibold text-ink">{k.label}</h2>
                <Simulado />
              </div>
              <p className="mt-0.5 min-h-[30px] text-[11.5px] leading-snug text-muted">{k.detalle}</p>
              <div className="mt-2 flex items-end justify-between gap-3">
                <p>
                  <span className="num text-[28px] font-semibold leading-none tracking-tight text-ink">{k.valor.toFixed(k.d ?? 2)}</span>
                  <span className="ml-0.5 text-[16px] font-semibold text-muted">%</span>
                </p>
                <Spark serie={k.serie} color={ok ? '#059669' : '#B91C1C'} label={`Tendencia de ${k.label} ${rango}`} />
              </div>
              <p className="mt-3 flex items-center justify-between gap-2 border-t border-zinc-200/80 pt-2.5 text-[11px] text-muted">
                <span className="num">{k.ref}</span>
                <Pill tone={ok ? 'green' : 'red'}>{ok ? 'En rango' : 'Fuera de rango'}</Pill>
              </p>
            </Card>
          )
        })}
      </div>

      <p className="text-[11.5px] text-muted">Valores ilustrativos generados para la demostración; no corresponden a cifras reales de la Cooperativa.</p>
    </div>
  )
}
