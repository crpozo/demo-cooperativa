import { useEffect, useMemo, useState } from 'react'
import { Area, AreaChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { miles } from '../calc/finanzas.js'
import { CAMPANA } from '../demo/escenario.js'
import { millones, porcentaje, resultados } from '../demo/resultados.js'
import { useTienda } from '../estado/TiendaContext.jsx'

// Tema claro institucional: colores con contraste suficiente sobre blanco.
const C = { fondo: '#F5F7FA', panel: '#FFFFFF', superficie: '#EEF2F6', borde: '#DCE3EA', texto: '#172B3A', suave: '#5B6B79', azul: '#2F6FB8', amarillo: '#D49B00', verde: '#4D8B12', naranja: '#E0622F', marca: '#073B63' }

/** Cuenta desde cero al abrir el tablero, para que cada cifra se lea como un resultado. */
function useDesdeCero(objetivo, ms = 1100) {
  const [v, setV] = useState(0)
  useEffect(() => {
    if (document.documentElement.dataset.motion === 'reducido') return setV(objetivo)
    const t0 = performance.now()
    let raf
    const paso = (t) => {
      const p = Math.min(1, (t - t0) / ms)
      setV(objetivo * (1 - Math.pow(1 - p, 3)))
      if (p < 1) raf = requestAnimationFrame(paso)
    }
    raf = requestAnimationFrame(paso)
    return () => cancelAnimationFrame(raf)
  }, [objetivo, ms])
  return v
}

const Panel = ({ titulo, children, className = '', accion, ...rest }) => (
  <section className={`flex min-h-0 min-w-0 flex-col rounded-[14px] border p-4 shadow-[0_1px_2px_rgba(8,43,73,0.04)] 2xl:p-5 ${className}`} style={{ background: C.panel, borderColor: C.borde }} {...rest}>
    {titulo && (
      <header className="flex items-baseline justify-between gap-3">
        <h2 className="text-[14.5px] font-semibold" style={{ color: C.texto }}>{titulo}</h2>
        {accion}
      </header>
    )}
    {children}
  </section>
)

function Kpi({ titulo, valor, detalle, color = C.texto, dataKpi }) {
  const v = useDesdeCero(valor)
  return (
    <Panel titulo={titulo} data-kpi={dataKpi} className="[@media(max-height:760px)]:py-3">
      <p className="num mt-auto pt-1.5 font-semibold leading-none tracking-tight [@media(max-height:760px)]:!text-[36px]" style={{ color, fontSize: 'clamp(34px, 3vw, 52px)' }}>{miles(v)}</p>
      <p className="mt-1.5 text-[14px]" style={{ color: C.suave }}>{detalle}</p>
    </Panel>
  )
}

function TooltipPanel({ active, payload, label }) {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-lg border px-3 py-2 text-[13px] shadow-lg" style={{ background: C.panel, borderColor: C.borde, color: C.texto }}>
      <p className="font-semibold">{label}</p>
      {payload.map((p) => (
        <p key={p.dataKey} className="num mt-0.5" style={{ color: p.color }}>
          {p.dataKey === 'respuestas' ? 'Respuestas' : 'Solicitudes'}: {miles(p.value)}
        </p>
      ))}
    </div>
  )
}

/** Medidor radial de 240°: la conversión a solicitud entre quienes respondieron. */
function Medidor({ valor }) {
  const v = useDesdeCero(valor, 1300)
  const R = 78
  const cx = 100
  const cy = 96
  const ini = 150
  const barrido = 240
  const punto = (a) => [cx + R * Math.cos((a * Math.PI) / 180), cy + R * Math.sin((a * Math.PI) / 180)]
  const arco = (desde, hasta) => {
    const [x1, y1] = punto(desde)
    const [x2, y2] = punto(hasta)
    return `M${x1} ${y1} A${R} ${R} 0 ${hasta - desde > 180 ? 1 : 0} 1 ${x2} ${y2}`
  }
  // Escala de 0 a 30%: una conversión del 15% queda a media escala y se lee de un vistazo.
  const max = 0.3
  const fin = ini + barrido * Math.min(1, v / max)
  return (
    <svg viewBox="0 0 200 170" className="h-full max-h-[190px] w-full" role="img" aria-label={`Conversión a solicitud: ${porcentaje(valor)}`}>
      {Array.from({ length: 31 }, (_, i) => {
        const a = ini + (barrido * i) / 30
        const [x1, y1] = [cx + (R + 9) * Math.cos((a * Math.PI) / 180), cy + (R + 9) * Math.sin((a * Math.PI) / 180)]
        const [x2, y2] = [cx + (R + (i % 5 ? 12 : 15)) * Math.cos((a * Math.PI) / 180), cy + (R + (i % 5 ? 12 : 15)) * Math.sin((a * Math.PI) / 180)]
        return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke={a <= fin ? C.verde : C.borde} strokeWidth="1.4" />
      })}
      <path d={arco(ini, ini + barrido)} fill="none" stroke={C.superficie} strokeWidth="13" strokeLinecap="round" />
      {v > 0 && <path d={arco(ini, Math.max(ini + 0.5, fin))} fill="none" stroke={C.verde} strokeWidth="13" strokeLinecap="round" />}
      <text x={cx} y={cy + 6} textAnchor="middle" className="num" fill={C.texto} fontSize="34" fontWeight="650">{porcentaje(v)}</text>
      <text x={cx} y={cy + 28} textAnchor="middle" fill={C.suave} fontSize="10.5">de 0% a 30%</text>
    </svg>
  )
}

/**
 * Resultados: tablero ejecutivo en tema claro. Cada cifra sale del conjunto determinista de
 * demo/resultados.js; la solicitud de Andrés está incluida y nunca se cuenta dos veces.
 */
export default function ResultadosDemo() {
  const { s } = useTienda()
  const r = useMemo(() => resultados({ params: s.demo.params, andres: s.demo.solicitud }), [s.demo.params, s.demo.solicitud])
  const potencial = useDesdeCero(r.potencial, 1300)
  const max = r.embudo[0].n
  const ticks = r.actividad.filter((_, i) => i % 6 === 0).map((x) => x.etiqueta)

  return (
    <div className="flex flex-col gap-3 px-4 pb-4 pt-4 lg:h-[max(620px,calc(100dvh-var(--chrome,56px)))] lg:px-6" style={{ background: C.fondo, color: C.texto }} data-vista="resultados">
      <header className="flex flex-wrap items-end gap-x-6 gap-y-1">
        <div className="min-w-0">
          <p className="text-[13px] font-medium" style={{ color: C.suave }}>{CAMPANA.nombre} · Crédito vehicular</p>
          <h1 className="text-[24px] font-semibold leading-tight tracking-tight 2xl:text-[28px]" style={{ color: C.texto }}>Resultados de la campaña</h1>
        </div>
        <p className="text-[15px]" style={{ color: C.suave }} data-insight>
          <span style={{ color: C.texto }} className="font-semibold">{miles(r.solicitudes)} socios</span> solicitaron contacto después de recibir la campaña.
        </p>
        <span className="ml-auto rounded-full border px-3 py-1 text-[12.5px] font-semibold" style={{ borderColor: C.borde, color: C.suave }} data-simulados>Resultados simulados</span>
      </header>

      {/* Cada panel cabe en su fila: los gráficos se ajustan a la altura disponible y nada se encima. */}
      <div className="grid min-h-0 flex-1 gap-3 lg:grid-rows-[auto_minmax(0,1.3fr)_minmax(0,1fr)]">
        {/* Indicadores principales */}
        <div className="grid gap-3 sm:grid-cols-3">
          <Kpi titulo="Mensajes enviados" valor={r.enviados} detalle="Socios contactados" dataKpi="enviados" />
          <Kpi titulo="Socios interesados" valor={r.respuestas} detalle={`${porcentaje(r.tasaRespuesta)} de los envíos`} color={C.azul} dataKpi="interesados" />
          <Kpi titulo="Solicitudes generadas" valor={r.solicitudes} detalle="Solicitudes de contacto confirmadas" color={C.verde} dataKpi="solicitudes" />
        </div>

        <div className="grid min-h-0 gap-3 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
          <Panel
            titulo="Actividad de la campaña"
            accion={
              <span className="flex items-center gap-4 text-[12.5px]" style={{ color: C.suave }}>
                <span className="flex items-center gap-1.5"><i className="h-2 w-2 rounded-full" style={{ background: C.azul }} />Respuestas acumuladas</span>
                <span className="flex items-center gap-1.5"><i className="h-0.5 w-3" style={{ background: C.amarillo }} />Solicitudes</span>
              </span>
            }
          >
            <div className="mt-2 min-h-[160px] flex-1">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={r.actividad} margin={{ top: 8, right: 8, left: -6, bottom: 0 }}>
                  <CartesianGrid stroke={C.borde} strokeDasharray="0" vertical={false} />
                  <XAxis dataKey="etiqueta" ticks={ticks} tick={{ fill: C.suave, fontSize: 12 }} axisLine={{ stroke: C.borde }} tickLine={false} interval={0} />
                  <YAxis tick={{ fill: C.suave, fontSize: 12 }} axisLine={false} tickLine={false} width={48} tickFormatter={miles} />
                  <Tooltip content={<TooltipPanel />} cursor={{ stroke: C.suave, strokeDasharray: '3 3' }} />
                  <Area type="monotone" dataKey="respuestas" stroke={C.azul} strokeWidth={2.2} fill={C.azul} fillOpacity={0.16} animationDuration={1200} />
                  <Area type="monotone" dataKey="solicitudes" stroke={C.amarillo} strokeWidth={2} fill="transparent" animationDuration={1400} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </Panel>

          <Panel titulo="Del mensaje a la solicitud" data-embudo>
            <ul className="mt-2.5 flex flex-1 flex-col justify-between gap-0.5">
              {r.embudo.map((e, i) => {
                const fuerte = e.id === 'solicitudes' || e.id === 'derivadas'
                return (
                  <li key={e.id} className="grid grid-cols-[minmax(120px,0.9fr)_minmax(0,1.4fr)_64px] items-center gap-3" data-etapa={e.id}>
                    <span className="truncate text-[13.5px]" style={{ color: fuerte ? C.texto : C.suave }}>{e.nombre}</span>
                    <span className="h-3 overflow-hidden rounded-[4px]" style={{ background: C.superficie }}>
                      <span className="emb-barra block h-full rounded-[4px]" style={{ width: `${Math.max(1.5, (e.n / max) * 100)}%`, background: fuerte ? C.verde : C.azul, animationDelay: `${i * 70}ms` }} />
                    </span>
                    <span className="num text-right text-[14.5px] font-semibold">{miles(e.n)}</span>
                  </li>
                )
              })}
            </ul>
          </Panel>
        </div>

        <div className="grid min-h-0 gap-3 sm:grid-cols-3">
          <Panel titulo="Financiamiento potencial" data-potencial>
            <p className="num mt-auto font-semibold leading-none tracking-tight" style={{ color: C.marca, fontSize: 'clamp(36px, 3.3vw, 54px)' }}>{millones(potencial)}</p>
            <p className="mt-2 text-[14px]" style={{ color: C.texto }}>{miles(r.derivadas)} solicitudes derivadas a asesores</p>
            <p className="mt-1 text-[12.5px] leading-snug" style={{ color: C.suave }}>Monto que esos socios pidieron financiar. No son créditos aprobados ni desembolsados.</p>
          </Panel>

          <Panel titulo="Resultado de las conversaciones" data-distribucion>
            <div className="mt-1 grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] items-center gap-3">
              <div className="relative h-full max-h-[180px] min-h-[90px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={r.distribucion} dataKey="n" nameKey="nombre" innerRadius="66%" outerRadius="96%" paddingAngle={2} stroke="none" startAngle={90} endAngle={-270} animationDuration={1100}>
                      {r.distribucion.map((x) => <Cell key={x.id} fill={x.color} />)}
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>
                <span className="pointer-events-none absolute inset-0 grid place-items-center text-center">
                  <span>
                    <span className="num block text-[20px] font-semibold leading-none">{miles(r.respuestas)}</span>
                    <span className="block text-[11px]" style={{ color: C.suave }}>respuestas</span>
                  </span>
                </span>
              </div>
              <ul className="space-y-1.5 text-[13px]">
                {r.distribucion.map((x) => (
                  <li key={x.id} className="flex items-center gap-2">
                    <i className="h-2.5 w-2.5 shrink-0 rounded-[3px]" style={{ background: x.color }} />
                    <span className="min-w-0 flex-1 leading-tight" style={{ color: C.suave }}>{x.nombre}</span>
                    <span className="num font-semibold">{miles(x.n)}</span>
                  </li>
                ))}
              </ul>
            </div>
          </Panel>

          <Panel titulo="Conversión a solicitud" data-conversion>
            <div className="mt-1 flex min-h-0 flex-1 items-center justify-center">
              <Medidor valor={r.conversion} />
            </div>
            <p className="text-center text-[13.5px]" style={{ color: C.suave }}>De los socios que respondieron · {miles(r.solicitudes)} de {miles(r.respuestas)}</p>
          </Panel>
        </div>
      </div>
    </div>
  )
}
