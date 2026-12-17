import { useMemo } from 'react'
import { ArrowRight, Bot } from 'lucide-react'
import { Bar, CartesianGrid, Line, ComposedChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { OFICINA } from '../datos/institucion.js'
import { EN_PERIODO, ULTIMOS_MESES } from '../datos/indicadores.js'
import { ACTUAL, OPERACIONES, SOLICITUDES_ABIERTAS, canal, colocado, fmt, metaEn, producto, rendimientoOficiales } from '../datos/modelo.js'
import { href } from '../rutas.js'
import { C, Drawer, Estado, Progreso, eje, estadoCumplimiento, tooltipEstilo } from './ui.jsx'

/**
 * Detalle de un oficial de cuenta: métricas objetivas y simuladas de su cartera comercial.
 * No incluye valoraciones personales.
 */
export default function DrawerOficial({ id, periodoId, onClose, irAsistente }) {
  const o = useMemo(() => rendimientoOficiales(periodoId).find((x) => x.id === id), [id, periodoId])
  const serie = useMemo(() => ULTIMOS_MESES.map((m) => ({ mes: m.corto + (m.parcial ? '*' : ''), real: colocado(m.qs, { oficial: id }), meta: metaEn(m.qs, id) })), [id])
  if (!o) return null
  const activas = SOLICITUDES_ABIERTAS.filter((s) => s.oficial === id).sort((a, b) => b.horasSinAtencion - a.horasSinAtencion)
  const recientes = OPERACIONES.filter((x) => x.oficial === id && x.q <= ACTUAL).slice(-6).reverse()
  return (
    <Drawer
      titulo={o.nombre}
      sub={`Oficial de cuenta · ${OFICINA.nombre} · desde ${o.desde}`}
      onClose={onClose}
      ancho="max-w-[620px]"
      pie={
        <>
          <a href={href('/gestion/solicitudes', { oficial: o.nombre })} className="inline-flex h-9 items-center gap-1.5 rounded-md bg-brand px-3 text-[14px] font-semibold text-white hover:bg-brand-dark" data-ir-gestion>
            Ver sus solicitudes en Gestión interna <ArrowRight size={15} aria-hidden />
          </a>
          <button type="button" onClick={() => irAsistente({ tema: 'oficiales', oficial: o.id })} className="inline-flex h-9 items-center gap-1.5 rounded-md border border-line px-3 text-[14px] font-semibold text-ink hover:bg-subtle">
            <Bot size={15} aria-hidden /> Consultar al asistente
          </button>
        </>
      }
    >
      <div data-drawer-oficial={o.id}>
        <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-line bg-line sm:grid-cols-4">
          {[
            ['Socios asignados', fmt.n(o.socios)],
            [`Colocado ${EN_PERIODO[periodoId]}`, fmt.M(o.monto)],
            ['Créditos desembolsados', fmt.n(o.creditos)],
            ['Tiempo de respuesta', fmt.dias(o.diasAtencion)],
          ].map(([k, v]) => (
            <div key={k} className="bg-white px-3 py-2.5">
              <dt className="text-[12.5px] text-muted">{k}</dt>
              <dd className="num text-[19px] font-semibold text-ink">{v}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-3 flex items-center gap-3 rounded-lg border border-line px-3 py-2.5">
          <span className="w-[150px] shrink-0 text-[13.5px] text-muted">Meta {EN_PERIODO[periodoId]}</span>
          <span className="flex-1"><Progreso x={o.cumplimiento} estado={estadoCumplimiento(o.cumplimiento)} etiqueta="Cumplimiento de meta" /></span>
          <Estado estado={estadoCumplimiento(o.cumplimiento)}>{fmt.pct(o.cumplimiento, 0)} de {fmt.M(o.meta)}</Estado>
        </div>

        <h3 className="mt-5 text-[14.5px] font-semibold text-ink">Colocación mensual frente a su meta</h3>
        <div className="mt-2 h-[180px]">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={serie} margin={{ top: 6, right: 4, bottom: 0, left: 0 }}>
              <CartesianGrid vertical={false} stroke={C.rejilla} />
              <XAxis dataKey="mes" tick={eje} tickLine={false} axisLine={false} interval={1} />
              <YAxis tick={eje} tickLine={false} axisLine={false} width={58} tickFormatter={(v) => fmt.M(v)} />
              <Tooltip contentStyle={tooltipEstilo} formatter={(v, n) => [fmt.usd(v), n === 'real' ? 'Colocado' : 'Meta']} />
              <Bar dataKey="real" fill={C.azul} radius={[2, 2, 0, 0]} maxBarSize={22} isAnimationActive={false} />
              <Line dataKey="meta" stroke={C.ambar} strokeWidth={2} strokeDasharray="5 4" dot={false} isAnimationActive={false} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>

        <h3 className="mt-5 flex items-baseline justify-between text-[14.5px] font-semibold text-ink">
          Solicitudes activas <span className="text-[13px] font-normal text-muted">{activas.length} · {activas.filter((s) => s.horasSinAtencion > 48).length} con más de 48 h sin atención</span>
        </h3>
        <ul className="mt-2 divide-y divide-line rounded-lg border border-line">
          {activas.map((s) => (
            <li key={s.ref} className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-3 px-3 py-2 text-[13.5px]">
              <span className="min-w-0">
                <span className="block truncate font-medium text-ink">{s.socio}</span>
                <span className="num block text-[12.5px] text-muted">{s.ref} · {producto(s.producto).nombre} · {fmt.usd(s.monto)}</span>
              </span>
              <span className="text-muted">{s.estado}</span>
              <span className={`num w-[52px] text-right font-semibold ${s.horasSinAtencion > 48 ? 'text-[#B42318]' : 'text-muted'}`}>{s.horasSinAtencion} h</span>
            </li>
          ))}
          {!activas.length && <li className="px-3 py-3 text-[13.5px] text-muted">Sin solicitudes en trámite.</li>}
        </ul>

        <h3 className="mt-5 text-[14.5px] font-semibold text-ink">Operaciones recientes</h3>
        <table className="mt-2 w-full text-[13.5px]">
          <tbody className="divide-y divide-line">
            {recientes.map((x) => (
              <tr key={x.id}>
                <td className="num py-1.5 text-muted">{x.fecha.split('-').reverse().join('/')}</td>
                <td className="py-1.5 text-ink">{producto(x.producto).nombre}</td>
                <td className="py-1.5 text-muted">{canal(x.canal).nombre}</td>
                <td className="num py-1.5 text-right font-semibold text-ink">{fmt.usd(x.monto)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-4 text-[12.5px] text-muted">Métricas simuladas de la demostración. Socios asignados: reparto de la cartera por número de socio.</p>
      </div>
    </Drawer>
  )
}

