import { useMemo, useState } from 'react'
import { ArrowRight, Bot, CircleAlert, CircleCheck, TriangleAlert } from 'lucide-react'
import { Bar, CartesianGrid, Cell, ComposedChart, Line, LineChart, Pie, PieChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { colocacionMensual, composicion, hallazgos, serieMorosidad, tablero, tituloResumen } from '../datos/indicadores.js'
import { PRODUCTOS, REFERENCIAS, cartera, colocado, fmt, periodo, rendimientoOficiales, ventana } from '../datos/modelo.js'
import { ir } from '../rutas.js'
import DrawerOficial from './DrawerOficial.jsx'
import { Accion, C, Drawer, Indicador, Orden, Progreso, Seccion, eje, estadoCumplimiento, ordenar, tooltipEstilo } from './ui.jsx'

const ICONO_TONO = { bien: CircleCheck, alerta: TriangleAlert, mal: CircleAlert }
const CLASE_TONO = { bien: 'text-[#0B6B3A]', alerta: 'text-[#B54708]', mal: 'text-[#B42318]' }

function TipColocacion({ active, payload }) {
  if (!active || !payload?.length) return null
  const d = payload[0].payload
  return (
    <div style={tooltipEstilo} className="bg-white text-[13px]">
      <p className="font-semibold text-ink">{d.largo}</p>
      <p className="num mt-1 text-ink">Colocado: <strong>{fmt.usd(d.real)}</strong> · {d.operaciones} operaciones</p>
      <p className="num text-muted">Meta: {fmt.usd(d.meta)} · cumplimiento {fmt.pct(d.cumplimiento, 0)}</p>
      {d.anterior != null && <p className="num text-muted">Mismo periodo del año anterior: {fmt.usd(d.anterior)} ({fmt.var(d.real / d.anterior - 1)})</p>}
    </div>
  )
}

/** Detalle de una línea de producto (al elegirla en la composición de cartera). */
function DrawerProducto({ id, periodoId, onClose, irAsistente }) {
  const p = PRODUCTOS.find((x) => x.id === id)
  const c = cartera(undefined, [id])
  const v = ventana(periodoId)
  const total = cartera().saldo
  return (
    <Drawer
      titulo={`Cartera ${p.nombre.toLowerCase()}`}
      sub={`Saldo al corte · ${fmt.pct(c.saldo / total, 1)} de la cartera`}
      onClose={onClose}
      pie={
        <>
          <button type="button" onClick={() => ir('/gerencia/cartera', { periodo: periodoId, producto: id })} className="inline-flex h-9 items-center gap-1.5 rounded-md bg-brand px-3 text-[14px] font-semibold text-white hover:bg-brand-dark">
            Analizar en Cartera y riesgos <ArrowRight size={15} aria-hidden />
          </button>
          <button type="button" onClick={() => irAsistente({ tema: 'mora', producto: id })} className="inline-flex h-9 items-center gap-1.5 rounded-md border border-line px-3 text-[14px] font-semibold text-ink hover:bg-subtle">
            <Bot size={15} aria-hidden /> Consultar al asistente
          </button>
        </>
      }
    >
      <dl className="divide-y divide-line text-[14.5px]" data-drawer-producto={id}>
        {[
          ['Cartera bruta', fmt.usd(c.saldo)],
          ['Cartera improductiva', fmt.usd(c.improductiva)],
          ['Morosidad', fmt.pct(c.morosidad, 2)],
          ['Provisiones', fmt.usd(c.provisiones)],
          ['Cobertura', fmt.pct(c.cobertura, 1)],
          [`Colocado ${periodo(periodoId).titulo}`, fmt.usd(colocado(v.actual, { producto: id }))],
        ].map(([k, x]) => (
          <div key={k} className="flex justify-between gap-4 py-2">
            <dt className="text-muted">{k}</dt>
            <dd className="num font-semibold text-ink">{x}</dd>
          </div>
        ))}
      </dl>
    </Drawer>
  )
}

export default function Resumen({ periodoId, ruta, irAsistente }) {
  const p = periodo(periodoId)
  const datos = useMemo(() => tablero(periodoId), [periodoId])
  const mensual = useMemo(() => colocacionMensual(), [])
  const comp = useMemo(() => composicion(), [])
  const mora = useMemo(() => serieMorosidad(), [])
  const ofs = useMemo(() => rendimientoOficiales(periodoId), [periodoId])
  const hall = useMemo(() => hallazgos(periodoId), [periodoId])
  const [orden, setOrden] = useState({ col: 'cumplimiento', dir: 'desc' })
  const [ver, setVer] = useState(null) // { tipo: 'oficial' | 'producto', id }
  const [linea, setLinea] = useState('total')
  const seleccionado = ruta.params.indicador ?? 'colocacion'
  const elegir = (id) => ir('/gerencia', { periodo: periodoId, indicador: id }, { reemplazar: true })
  const totalCartera = comp.reduce((s, x) => s + x.saldo, 0)
  const ultMora = mora.at(-1)[linea]
  const mora3 = mora.at(-4)[linea]
  // El eje incluye la tolerancia interna y deja margen: no exagera variaciones de décimas.
  const valoresMora = mora.map((x) => x[linea])
  const dominioMora = [Math.max(0, Math.min(...valoresMora, linea === 'total' ? REFERENCIAS.morosidad : Infinity) - 0.01), Math.max(...valoresMora) + 0.01]
  const accionIndicador = { colocacion: '/gerencia/comercial', socios: '/gerencia/comercial', provisiones: '/gerencia/cartera', morosidad: '/gerencia/cartera', cobertura: '/gerencia/cartera' }

  return (
    <div className="mx-auto max-w-[1680px] space-y-4 px-4 py-4 sm:px-5" data-vista-gerencia="resumen">
      {/* 1 · Indicadores estratégicos */}
      <div className="grid grid-cols-1 overflow-hidden rounded-lg border border-line bg-line sm:grid-cols-2 lg:grid-cols-5" style={{ gap: 1 }} role="group" aria-label="Indicadores estratégicos">
        {datos.map((k) => (
          <Indicador key={k.id} k={k} activo={seleccionado === k.id} onClick={() => elegir(k.id)} contra={k.tipo === 'flujo' ? `vs. ${p.anterior}` : 'vs. inicio del periodo'} />
        ))}
      </div>
      <div className="-mt-2 flex flex-wrap items-center justify-between gap-2 px-1 text-[13px] text-muted">
        <span>
          {datos.find((k) => k.id === seleccionado).tipo === 'flujo' ? 'Indicador de flujo: total del periodo.' : 'Indicador de saldo: valor al corte.'}{' '}
          <span className="text-ink">{datos.find((k) => k.id === seleccionado).nombre}</span> seleccionado.
        </span>
        <span className="flex gap-1">
          <Accion icono={ArrowRight} onClick={() => ir(accionIndicador[seleccionado], { periodo: periodoId })}>Analizar</Accion>
          <Accion icono={Bot} onClick={() => irAsistente({ tema: seleccionado === 'colocacion' ? 'meta' : seleccionado === 'morosidad' || seleccionado === 'cobertura' || seleccionado === 'provisiones' ? 'mora' : 'informe' })}>Consultar al asistente</Accion>
        </span>
      </div>

      {/* 2 · Evolución financiera */}
      <div className="grid gap-4 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <Seccion
          titulo="Evolución de colocaciones"
          sub="Mensual, últimos 12 meses"
          accion={
            <span className="hidden items-center gap-3 text-[12.5px] text-muted md:flex" aria-hidden>
              <span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-sm" style={{ background: C.azul }} /> Colocado</span>
              <span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-sm" style={{ background: C.azul4 }} /> Año anterior</span>
              <span className="flex items-center gap-1.5"><i className="h-0.5 w-4" style={{ background: C.ambar }} /> Meta</span>
            </span>
          }
        >
          <div className="h-[250px]" data-grafico="colocacion">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={mensual} margin={{ top: 8, right: 6, bottom: 0, left: 0 }} barGap={2}>
                <CartesianGrid vertical={false} stroke={C.rejilla} />
                <XAxis dataKey="mes" tick={eje} tickLine={false} axisLine={{ stroke: C.linea }} />
                <YAxis tick={eje} tickLine={false} axisLine={false} width={72} tickFormatter={(v) => fmt.M(v)} />
                <Tooltip content={<TipColocacion />} cursor={{ fill: 'rgba(12,87,149,0.05)' }} />
                <Bar dataKey="anterior" fill={C.azul4} radius={[2, 2, 0, 0]} maxBarSize={18} isAnimationActive={false} />
                <Bar dataKey="real" radius={[2, 2, 0, 0]} maxBarSize={18} isAnimationActive={false}>
                  {mensual.map((m, i) => <Cell key={i} fill={i === mensual.length - 1 ? C.azul2 : C.azul} />)}
                </Bar>
                <Line type="stepAfter" dataKey="meta" stroke={C.ambar} strokeWidth={2} dot={false} isAnimationActive={false} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
          <p className="mt-1 text-[12.5px] text-muted">
            * Diciembre al 15: meta y año anterior de la misma quincena. Cumplimiento acumulado {p.titulo}: <strong className="num text-ink">{fmt.pct(datos[0].referencia.avance, 0)}</strong>.
          </p>
        </Seccion>

        <Seccion titulo="Composición de cartera" sub={`Al corte · ${fmt.M(totalCartera)}`}>
          <div className="grid items-center gap-4 sm:grid-cols-[180px_minmax(0,1fr)]" data-grafico="composicion">
            <div className="relative mx-auto h-[180px] w-[180px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={comp} dataKey="saldo" nameKey="nombre" innerRadius={58} outerRadius={84} paddingAngle={1.5} stroke="none" isAnimationActive={false} onClick={(d) => setVer({ tipo: 'producto', id: d.id })}>
                    {comp.map((x) => <Cell key={x.id} fill={x.color} className="cursor-pointer outline-none" />)}
                  </Pie>
                  <Tooltip contentStyle={tooltipEstilo} formatter={(v, n) => [fmt.usd(v), n]} />
                </PieChart>
              </ResponsiveContainer>
              <span className="pointer-events-none absolute inset-0 grid place-items-center text-center">
                <span>
                  <span className="num block text-[18px] font-semibold leading-tight text-ink">{fmt.M(totalCartera)}</span>
                  <span className="block text-[12px] text-muted">Cartera bruta</span>
                </span>
              </span>
            </div>
            <table className="w-full text-[13.5px]">
              <thead className="text-[12px] text-muted">
                <tr><th className="pb-1 text-left font-medium">Producto</th><th className="pb-1 text-right font-medium">Saldo</th><th className="pb-1 text-right font-medium">%</th><th className="pb-1 text-right font-medium">Mora</th></tr>
              </thead>
              <tbody>
                {comp.map((x) => (
                  <tr key={x.id} className="cursor-pointer border-t border-[#F0F3F6] hover:bg-[#F7FAFD]" onClick={() => setVer({ tipo: 'producto', id: x.id })}>
                    <td className="py-1.5"><button type="button" className="flex items-center gap-2 text-left font-medium text-ink hover:text-brand"><i className="h-2.5 w-2.5 shrink-0 rounded-sm" style={{ background: x.color }} />{x.nombre}</button></td>
                    <td className="num py-1.5 text-right text-ink">{fmt.M(x.saldo)}</td>
                    <td className="num py-1.5 text-right text-muted">{fmt.pct(x.participacion, 1)}</td>
                    <td className={`num py-1.5 text-right ${x.morosidad > REFERENCIAS.morosidad ? 'text-[#B42318]' : 'text-ink'}`}>{fmt.pct(x.morosidad, 2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Seccion>
      </div>

      {/* 3 · Riesgo y rendimiento comercial */}
      <div className="grid gap-4 xl:grid-cols-2">
        <Seccion
          titulo="Evolución de morosidad"
          sub={`${fmt.pct(ultMora, 2)} · ${fmt.pp(ultMora - mora3)} en 3 meses`}
          accion={
            <select value={linea} onChange={(e) => setLinea(e.target.value)} aria-label="Línea de cartera" className="h-8 rounded-md border border-line bg-white px-2 text-[13.5px] text-ink">
              <option value="total">Total</option>
              {PRODUCTOS.map((x) => <option key={x.id} value={x.id}>{x.nombre}</option>)}
            </select>
          }
        >
          <div className="h-[220px]" data-grafico="morosidad">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={mora} margin={{ top: 10, right: 12, bottom: 0, left: 0 }}>
                <CartesianGrid vertical={false} stroke={C.rejilla} />
                <XAxis dataKey="mes" tick={eje} tickLine={false} axisLine={{ stroke: C.linea }} />
                <YAxis tick={eje} tickLine={false} axisLine={false} width={50} domain={dominioMora} tickFormatter={(v) => fmt.pct(v, 1)} />
                <Tooltip contentStyle={tooltipEstilo} formatter={(v, n) => [fmt.pct(v, 2), n === 'referencia' ? 'Tolerancia interna' : 'Morosidad']} />
                {linea === 'total' && <ReferenceLine y={REFERENCIAS.morosidad} stroke={C.ambar} strokeDasharray="5 4" label={{ value: `Tolerancia ${fmt.pct(REFERENCIAS.morosidad, 1)}`, position: 'insideBottomRight', fill: C.alerta, fontSize: 12 }} />}
                <Line type="monotone" dataKey={linea} stroke={C.mal} strokeWidth={2.25} dot={{ r: 2.5, fill: C.mal }} activeDot={{ r: 4.5 }} isAnimationActive={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Seccion>

        <Seccion titulo="Rendimiento de oficiales de cuenta" sub={`Colocación ${p.titulo}`} cuerpo="p-0">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] text-[13.5px]" data-tabla-oficiales>
              <thead className="bg-[#F7F9FB] text-[12.5px] text-muted">
                <tr>
                  <Orden col="nombre" orden={orden} setOrden={setOrden}>Oficial</Orden>
                  <Orden col="creditos" orden={orden} setOrden={setOrden} derecha>Créditos</Orden>
                  <Orden col="monto" orden={orden} setOrden={setOrden} derecha>Colocado</Orden>
                  <Orden col="cumplimiento" orden={orden} setOrden={setOrden}>Cumplimiento de meta</Orden>
                </tr>
              </thead>
              <tbody>
                {ordenar(ofs, orden).map((o) => (
                  <tr key={o.id} onClick={() => setVer({ tipo: 'oficial', id: o.id })} className="cursor-pointer border-t border-[#F0F3F6] hover:bg-[#F7FAFD]" data-oficial-fila={o.id}>
                    <td className="px-3 py-2.5">
                      <button type="button" className="text-left font-medium text-ink hover:text-brand">{o.nombre}</button>
                    </td>
                    <td className="num px-3 py-2.5 text-right">{o.creditos}</td>
                    <td className="num px-3 py-2.5 text-right font-semibold text-ink">{fmt.M(o.monto)}</td>
                    <td className="w-[44%] px-3 py-2.5">
                      <span className="flex items-center gap-3">
                        <Progreso x={o.cumplimiento} estado={estadoCumplimiento(o.cumplimiento)} etiqueta={`Cumplimiento de ${o.nombre}`} />
                        <span className={`num w-[46px] text-right font-semibold ${o.cumplimiento >= 1 ? 'text-[#0B6B3A]' : o.cumplimiento >= 0.9 ? 'text-[#B54708]' : 'text-[#B42318]'}`}>{fmt.pct(o.cumplimiento, 0)}</span>
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Seccion>
      </div>

      {/* 4 · Análisis ejecutivo */}
      <Seccion titulo={tituloResumen(periodoId)} sub="Hallazgos calculados con las cifras de este tablero" cuerpo="p-0">
        <ul className="divide-y divide-line" data-hallazgos>
          {hall.map((h) => {
            const I = ICONO_TONO[h.tono] ?? TriangleAlert
            return (
              <li key={h.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-2.5" data-hallazgo={h.id}>
                <I size={17} className={`shrink-0 ${CLASE_TONO[h.tono]}`} aria-label={h.tono === 'bien' ? 'Favorable' : h.tono === 'mal' ? 'Requiere atención' : 'Advertencia'} />
                <p className="min-w-0 flex-1 text-[14.5px] text-ink">{h.texto}</p>
                <span className="flex gap-1">
                  <Accion onClick={() => ir(h.analizar.ruta, { periodo: periodoId, ...h.analizar.params })}>Analizar</Accion>
                  {h.detalle && <Accion onClick={() => ir(h.detalle.ruta)}>Ver detalle</Accion>}
                  <Accion icono={Bot} onClick={() => irAsistente(h.asistente)}>Consultar al asistente</Accion>
                </span>
              </li>
            )
          })}
        </ul>
      </Seccion>

      {ver?.tipo === 'oficial' && <DrawerOficial id={ver.id} periodoId={periodoId} onClose={() => setVer(null)} irAsistente={irAsistente} />}
      {ver?.tipo === 'producto' && <DrawerProducto id={ver.id} periodoId={periodoId} onClose={() => setVer(null)} irAsistente={irAsistente} />}
    </div>
  )
}

