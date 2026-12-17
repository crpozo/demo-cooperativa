import { useMemo, useState } from 'react'
import { Search } from 'lucide-react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { EN_PERIODO, atrasadas48 } from '../datos/indicadores.js'
import { ACTUAL, CANALES, ESTADOS_ABIERTOS, HISTORICO_SOLICITUDES, SOLICITUDES_ABIERTAS, colocado, embudo, fmt, metaEn, operacionesEn, periodo, rendimientoOficiales, ventana } from '../datos/modelo.js'
import DrawerOficial from './DrawerOficial.jsx'
import { C, Dato, Franja, Orden, Progreso, Seccion, eje, estadoCumplimiento, ordenar, tooltipEstilo } from './ui.jsx'

/** Embudo por cohorte: etapas acumuladas, cada una contenida en la anterior. */
function Embudo({ e }) {
  const etapas = [
    { id: 'recibidas', nombre: 'Recibidas', n: e.recibidas },
    { id: 'evaluadas', nombre: 'Evaluadas', n: e.evaluadas },
    { id: 'aprobadas', nombre: 'Aprobadas', n: e.aprobadas },
    { id: 'desembolsadas', nombre: 'Desembolsadas', n: e.desembolsadas },
  ]
  return (
    <ol className="space-y-2" data-embudo>
      <li className="grid grid-cols-[110px_minmax(0,1fr)_92px] gap-3 text-[12px] text-muted" aria-hidden><span /><span /><span className="text-right">Paso a paso</span></li>
      {etapas.map((x, i) => {
        const conv = i ? (etapas[i - 1].n ? x.n / etapas[i - 1].n : 0) : null
        return (
          <li key={x.id} className="grid grid-cols-[110px_minmax(0,1fr)_92px] items-center gap-3">
            <span className="text-[13.5px] font-medium text-ink">{x.nombre}</span>
            <span className="relative h-8 rounded bg-[#F1F4F8]">
              <span className="absolute inset-y-0 left-0 flex items-center rounded px-2.5 text-[13.5px] font-semibold text-white" style={{ width: `${Math.max(8, (x.n / (etapas[0].n || 1)) * 100)}%`, background: [C.azulOscuro, C.azul, C.azul2, '#5B97CC'][i] }}>
                <span className="num">{fmt.n(x.n)}</span>
              </span>
            </span>
            <span className="num text-right text-[13px] text-muted">{conv == null ? '100 %' : fmt.pct(conv, 0)}</span>
          </li>
        )
      })}
    </ol>
  )
}

export default function Comercial({ periodoId, ruta, irAsistente }) {
  const v = ventana(periodoId)
  const p = periodo(periodoId)
  const ofs = useMemo(() => rendimientoOficiales(periodoId), [periodoId])
  const e = useMemo(() => embudo(v.actual), [periodoId]) // eslint-disable-line react-hooks/exhaustive-deps
  const ePrev = useMemo(() => embudo(v.previo), [periodoId]) // eslint-disable-line react-hooks/exhaustive-deps
  const ops = operacionesEn(v.actual)
  const total = colocado(v.actual)
  const meta = metaEn(v.actual)
  const [orden, setOrden] = useState({ col: ruta.params.foco === 'pendientes' ? 'atrasadas' : 'cumplimiento', dir: 'desc' })
  const [q, setQ] = useState('')
  const [abierto, setAbierto] = useState(null)
  const canales = useMemo(
    () =>
      CANALES.map((c) => {
        const sol = HISTORICO_SOLICITUDES.filter((s) => v.actual.includes(s.q) && s.canal === c.id).length + (v.actual.includes(ACTUAL) ? SOLICITUDES_ABIERTAS.filter((s) => s.canal === c.id).length : 0)
        const des = operacionesEn(v.actual, { canal: c.id })
        return { ...c, solicitudes: sol, desembolsos: des.length, monto: des.reduce((s, o) => s + o.monto, 0) }
      }),
    [periodoId], // eslint-disable-line react-hooks/exhaustive-deps
  )
  const porEstado = ESTADOS_ABIERTOS.map((x) => {
    const xs = SOLICITUDES_ABIERTAS.filter((s) => s.estado === x)
    return { estado: x, n: xs.length, atrasadas: xs.filter((s) => s.horasSinAtencion > 48).length }
  })
  const atr = atrasadas48()
  const maxEstado = Math.max(...porEstado.map((x) => x.n))
  const filas = ordenar(ofs.filter((o) => !q || o.nombre.toLowerCase().includes(q.toLowerCase())), orden)
  const tasaAprob = e.evaluadas ? e.aprobadas / e.evaluadas : 0
  const tasaAprobPrev = ePrev.evaluadas ? ePrev.aprobadas / ePrev.evaluadas : 0

  return (
    <div className="mx-auto max-w-[1680px] space-y-4 px-4 py-4 sm:px-5" data-vista-gerencia="comercial">
      <Franja>
        <Dato etiqueta="Colocación" valor={fmt.M(total)} nota={`${fmt.pct(total / meta, 0)} de la meta de ${fmt.M(meta)}`} tono={total >= meta ? 'bien' : undefined} ayuda="Monto desembolsado en el periodo." />
        <Dato etiqueta="Créditos desembolsados" valor={fmt.n(ops.length)} nota={`${fmt.var(ops.length / operacionesEn(v.previo).length - 1)} vs. ${p.anterior}`} />
        <Dato etiqueta="Ticket promedio" valor={fmt.usd(total / (ops.length || 1))} nota="Monto por operación" />
        <Dato etiqueta="Solicitudes recibidas" valor={fmt.n(e.recibidas)} nota={`${fmt.var(e.recibidas / ePrev.recibidas - 1)} vs. ${p.anterior}`} ayuda="Solicitudes ingresadas en el periodo, por cualquier canal." />
        <Dato etiqueta="Tasa de aprobación" valor={fmt.pct(tasaAprob, 0)} nota={`${fmt.pp(tasaAprob - tasaAprobPrev, 1)} vs. ${p.anterior}`} ayuda="Aprobadas ÷ evaluadas (negadas y desistidas incluidas), para las solicitudes recibidas en el periodo." />
        <Dato etiqueta="Tiempo de respuesta" valor={fmt.dias(e.diasDecision)} nota={`Desembolso ${fmt.dias(e.diasDesembolso)} después`} ayuda="Promedio de días entre la recepción y la decisión; luego, entre la aprobación y el desembolso." />
      </Franja>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <Seccion titulo="Embudo de solicitudes" sub={`Cohorte recibida ${EN_PERIODO[periodoId]} · estado al corte`}>
          <Embudo e={e} />
          <p className="mt-3 text-[12.5px] text-muted">Etapas acumuladas: una solicitud desembolsada también cuenta como evaluada y aprobada. Las recibidas al final del periodo pueden seguir en trámite.</p>
        </Seccion>
        <Seccion titulo="Solicitudes en trámite" sub={`${SOLICITUDES_ABIERTAS.length} al corte · ${atr.length} con más de 48 h sin atención`}>
          <ul className="space-y-2" data-estados-abiertos>
            {porEstado.map((x) => (
              <li key={x.estado} className="grid grid-cols-[180px_minmax(0,1fr)_auto] items-center gap-3 text-[13.5px]">
                <span className="text-ink">{x.estado}</span>
                <span className="relative block h-2.5 rounded-full bg-[#F1F4F8]">
                  <span className="absolute inset-y-0 left-0 rounded-full" style={{ width: `${(x.n / maxEstado) * 100}%`, background: C.azul }} />
                  <span className="absolute inset-y-0 left-0 rounded-full" style={{ width: `${(x.atrasadas / maxEstado) * 100}%`, background: C.mal }} />
                </span>
                <span className="num w-[92px] text-right"><strong className="text-ink">{x.n}</strong>{x.atrasadas > 0 && <span className="text-[#B42318]"> · {x.atrasadas} &gt;48 h</span>}</span>
              </li>
            ))}
          </ul>
          <p className="mt-3 flex items-center gap-3 text-[12.5px] text-muted">
            <span className="flex items-center gap-1.5"><i className="h-2 w-3 rounded-sm" style={{ background: C.azul }} /> En trámite</span>
            <span className="flex items-center gap-1.5"><i className="h-2 w-3 rounded-sm" style={{ background: C.mal }} /> Más de 48 h sin atención</span>
          </p>
        </Seccion>
      </div>

      <Seccion
        titulo="Rendimiento de oficiales de cuenta"
        sub={`Matriz Quito · ${EN_PERIODO[periodoId]}`}
        cuerpo="p-0"
        accion={
          <span className="flex h-8 items-center gap-1.5 rounded-md border border-line px-2 focus-within:border-brand">
            <Search size={14} className="text-muted" aria-hidden />
            <input value={q} onChange={(x) => setQ(x.target.value)} placeholder="Filtrar oficial" aria-label="Filtrar oficial" className="w-[130px] bg-transparent text-[13.5px] outline-none" />
          </span>
        }
        id="oficiales"
      >
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1080px] text-[13.5px]" data-tabla-oficiales-comercial>
            <thead className="bg-[#F7F9FB] text-[12.5px] text-muted">
              <tr>
                <Orden col="nombre" orden={orden} setOrden={setOrden}>Oficial</Orden>
                <Orden col="socios" orden={orden} setOrden={setOrden} derecha>Socios asignados</Orden>
                <Orden col="recibidas" orden={orden} setOrden={setOrden} derecha>Solicitudes recibidas</Orden>
                <Orden col="pendientes" orden={orden} setOrden={setOrden} derecha>Pendientes</Orden>
                <Orden col="atrasadas" orden={orden} setOrden={setOrden} derecha>&gt;48 h</Orden>
                <Orden col="creditos" orden={orden} setOrden={setOrden} derecha>Desembolsados</Orden>
                <Orden col="monto" orden={orden} setOrden={setOrden} derecha>Colocado</Orden>
                <Orden col="meta" orden={orden} setOrden={setOrden} derecha>Meta</Orden>
                <Orden col="cumplimiento" orden={orden} setOrden={setOrden}>Cumplimiento</Orden>
                <Orden col="diasAtencion" orden={orden} setOrden={setOrden} derecha>Respuesta</Orden>
              </tr>
            </thead>
            <tbody>
              {filas.map((o) => (
                <tr key={o.id} onClick={() => setAbierto(o.id)} className="cursor-pointer border-t border-[#F0F3F6] hover:bg-[#F7FAFD]" data-oficial-fila={o.id}>
                  <td className="px-3 py-2.5"><button type="button" className="font-medium text-ink hover:text-brand">{o.nombre}</button></td>
                  <td className="num px-3 py-2.5 text-right">{fmt.n(o.socios)}</td>
                  <td className="num px-3 py-2.5 text-right">{o.recibidas}</td>
                  <td className="num px-3 py-2.5 text-right">{o.pendientes}</td>
                  <td className={`num px-3 py-2.5 text-right ${o.atrasadas ? 'font-semibold text-[#B42318]' : 'text-muted'}`}>{o.atrasadas}</td>
                  <td className="num px-3 py-2.5 text-right">{o.creditos}</td>
                  <td className="num px-3 py-2.5 text-right font-semibold text-ink">{fmt.M(o.monto)}</td>
                  <td className="num px-3 py-2.5 text-right text-muted">{fmt.M(o.meta)}</td>
                  <td className="w-[190px] px-3 py-2.5">
                    <span className="flex items-center gap-2">
                      <Progreso x={o.cumplimiento} estado={estadoCumplimiento(o.cumplimiento)} etiqueta={`Cumplimiento de ${o.nombre}`} />
                      <span className="num w-[42px] text-right font-semibold">{fmt.pct(o.cumplimiento, 0)}</span>
                    </span>
                  </td>
                  <td className="num px-3 py-2.5 text-right">{fmt.dias(o.diasAtencion)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot className="border-t border-line bg-[#FAFBFC] text-[13.5px] font-semibold">
              <tr>
                <td className="px-3 py-2">Total</td>
                <td className="num px-3 py-2 text-right">{fmt.n(ofs.reduce((s, o) => s + o.socios, 0))}</td>
                <td className="num px-3 py-2 text-right">{ofs.reduce((s, o) => s + o.recibidas, 0)}</td>
                <td className="num px-3 py-2 text-right">{ofs.reduce((s, o) => s + o.pendientes, 0)}</td>
                <td className="num px-3 py-2 text-right">{ofs.reduce((s, o) => s + o.atrasadas, 0)}</td>
                <td className="num px-3 py-2 text-right">{ofs.reduce((s, o) => s + o.creditos, 0)}</td>
                <td className="num px-3 py-2 text-right">{fmt.M(ofs.reduce((s, o) => s + o.monto, 0))}</td>
                <td className="num px-3 py-2 text-right">{fmt.M(ofs.reduce((s, o) => s + o.meta, 0))}</td>
                <td className="px-3 py-2 text-[12.5px] font-normal text-muted" colSpan={2}>{SOLICITUDES_ABIERTAS.filter((s) => !s.oficial).length} solicitudes sin oficial asignado</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </Seccion>

      <Seccion titulo="Canales de origen" sub={`Solicitudes y desembolsos ${EN_PERIODO[periodoId]}`}>
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
          <div className="h-[230px]" data-grafico="canales">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={canales} margin={{ top: 8, right: 8, bottom: 0, left: 0 }} barGap={3}>
                <CartesianGrid vertical={false} stroke={C.rejilla} />
                <XAxis dataKey="nombre" tick={eje} tickLine={false} axisLine={{ stroke: C.linea }} interval={0} />
                <YAxis tick={eje} tickLine={false} axisLine={false} width={40} />
                <Tooltip contentStyle={tooltipEstilo} formatter={(x, n) => [fmt.n(x), n === 'solicitudes' ? 'Solicitudes' : 'Desembolsos']} cursor={{ fill: 'rgba(12,87,149,0.05)' }} />
                <Bar dataKey="solicitudes" fill={C.azul4} radius={[2, 2, 0, 0]} maxBarSize={26} isAnimationActive={false} />
                <Bar dataKey="desembolsos" fill={C.azul} radius={[2, 2, 0, 0]} maxBarSize={26} isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <table className="w-full self-start text-[13.5px]">
            <thead className="text-[12.5px] text-muted">
              <tr><th className="pb-1.5 text-left font-medium">Canal</th><th className="pb-1.5 text-right font-medium">Conversión</th><th className="pb-1.5 text-right font-medium">Colocado</th><th className="pb-1.5 text-right font-medium">Participación</th></tr>
            </thead>
            <tbody>
              {canales.map((c) => (
                <tr key={c.id} className="border-t border-[#F0F3F6]">
                  <td className="py-1.5 text-ink">{c.nombre}</td>
                  <td className="num py-1.5 text-right">{c.solicitudes ? fmt.pct(c.desembolsos / c.solicitudes, 0) : '—'}</td>
                  <td className="num py-1.5 text-right font-semibold">{fmt.M(c.monto)}</td>
                  <td className="num py-1.5 text-right text-muted">{fmt.pct(c.monto / (total || 1), 1)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-2 flex items-center gap-4 text-[12.5px] text-muted">
          <span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-sm" style={{ background: C.azul4 }} /> Solicitudes</span>
          <span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-sm" style={{ background: C.azul }} /> Desembolsos</span>
          <span>La colocación por canal suma la colocación total del periodo.</span>
        </p>
      </Seccion>

      {abierto && <DrawerOficial id={abierto} periodoId={periodoId} onClose={() => setAbierto(null)} irAsistente={irAsistente} />}
    </div>
  )
}

