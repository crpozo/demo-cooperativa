import { useMemo, useState } from 'react'
import { ArrowRight, Bot } from 'lucide-react'
import { Bar, BarChart, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { AVISO_CONVENIOS, CATEGORIAS } from '../datos/marketplace.js'
import { EN_PERIODO } from '../datos/indicadores.js'
import { LANZAMIENTO_PM, POLIMARKET, QUINCENAS, colocado, fmt, periodo, polimarket, ventana } from '../datos/modelo.js'
import { href } from '../rutas.js'
import { Accion, C, Dato, Franja, Orden, Seccion, eje, ordenar, tooltipEstilo } from './ui.jsx'

/**
 * PoliMarket desde la gerencia: valor para los socios (beneficios y ahorro) y para la Cooperativa
 * (financiamiento originado). Convenios hipotéticos. La colocación originada en PoliMarket ya está
 * incluida en la colocación total; aquí solo se muestra su parte.
 */
export default function PoliMarketGerencia({ periodoId, irAsistente }) {
  const v = ventana(periodoId)
  const p = periodo(periodoId)
  const pm = useMemo(() => polimarket(periodoId), [periodoId])
  const total = colocado(v.actual)
  const [orden, setOrden] = useState({ col: 'consultas', dir: 'desc' })
  const evolucion = POLIMARKET.map((f) => ({ q: QUINCENAS[f.q].corto, usuarios: f.usuarios, beneficios: Object.values(f.beneficios).reduce((a, b) => a + b, 0), activo: v.actual.includes(f.q) }))
  const porCategoria = CATEGORIAS.map((c) => {
    const as = pm.porAliado.filter((a) => a.categoria === c.id)
    return { id: c.id, nombre: c.nombre, beneficios: as.reduce((s, a) => s + a.beneficios, 0), financiamientos: as.reduce((s, a) => s + a.financiamientos, 0), monto: as.reduce((s, a) => s + a.monto, 0) }
  })
  const parcial = v.actual[0] < LANZAMIENTO_PM
  const embudo = [
    { nombre: 'Consultas de ofertas', n: pm.consultas },
    { nombre: 'Beneficios utilizados y cotizaciones', n: pm.beneficios + pm.solicitudes },
    { nombre: 'Solicitudes de financiamiento', n: pm.solicitudes },
    { nombre: 'Créditos desembolsados', n: pm.creditos },
  ]

  return (
    <div className="mx-auto max-w-[1680px] space-y-4 px-4 py-4 sm:px-5" data-vista-gerencia="polimarket">
      {parcial && <p className="rounded-md border border-line bg-white px-4 py-2 text-[13.5px] text-muted">PoliMarket opera en piloto desde el {QUINCENAS[LANZAMIENTO_PM].largo.replace(/^1 al 15 de /, '1 de ')}: el periodo incluye meses sin actividad del marketplace.</p>}
      <Franja cols="grid-cols-2 md:grid-cols-4 2xl:grid-cols-8">
        <Dato etiqueta="Socios que usan PoliMarket" valor={fmt.n(pm.usuarios)} nota={`${fmt.n(pm.nuevos)} nuevos ${EN_PERIODO[periodoId]}`} ayuda="Socios distintos que consultaron al menos una oferta desde el lanzamiento." />
        <Dato etiqueta="Beneficios utilizados" valor={fmt.n(pm.beneficios)} nota={pm.beneficiosPrevio ? `${fmt.var(pm.beneficios / pm.beneficiosPrevio - 1)} vs. ${p.anterior}` : 'Sin periodo comparable'} />
        <Dato etiqueta="Convenios activos" valor={fmt.n(pm.convenios)} nota="Hipotéticos, de demostración" />
        <Dato etiqueta="Ahorro para socios" valor={fmt.usd(pm.ahorro)} nota="Descuentos frente al precio comercial" tono="bien" ayuda="Diferencia entre precio comercial y precio para socios. Los planes mensuales se valoran por 12 meses (supuesto)." />
        <Dato etiqueta="Solicitudes de financiamiento" valor={fmt.n(pm.solicitudes)} nota="Originadas en PoliMarket" />
        <Dato etiqueta="Créditos desembolsados" valor={fmt.n(pm.creditos)} nota={`${fmt.pct(pm.conversion, 0)} de conversión`} ayuda="Créditos desembolsados ÷ solicitudes de financiamiento del periodo." />
        <Dato etiqueta="Colocación originada" valor={fmt.M(pm.colocacion)} nota={`${fmt.pct(pm.colocacion / (total || 1), 1)} de la colocación total`} ayuda="Ya incluida en la colocación total del periodo; no se suma dos veces." />
        <Dato etiqueta="Ticket financiado" valor={pm.creditos ? fmt.usd(pm.colocacion / pm.creditos) : '—'} nota="Promedio por crédito" />
      </Franja>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <Seccion titulo="Evolución de utilización" sub="Por quincena desde el lanzamiento">
          <div className="h-[230px]" data-grafico="pm-utilizacion">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={evolucion} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
                <CartesianGrid vertical={false} stroke={C.rejilla} />
                <XAxis dataKey="q" tick={eje} tickLine={false} axisLine={{ stroke: C.linea }} interval={1} />
                <YAxis yAxisId="b" tick={eje} tickLine={false} axisLine={false} width={36} />
                <YAxis yAxisId="u" orientation="right" tick={eje} tickLine={false} axisLine={false} width={42} />
                <Tooltip contentStyle={tooltipEstilo} formatter={(x, n) => [fmt.n(x), n === 'usuarios' ? 'Socios usuarios (acumulado)' : 'Beneficios utilizados']} />
                <Bar yAxisId="b" dataKey="beneficios" fill={C.azul3} radius={[2, 2, 0, 0]} maxBarSize={20} isAnimationActive={false} />
                <Line yAxisId="u" dataKey="usuarios" stroke={C.azul} strokeWidth={2} dot={false} isAnimationActive={false} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
          <p className="mt-1 flex gap-4 text-[12.5px] text-muted">
            <span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-sm" style={{ background: C.azul3 }} /> Beneficios utilizados</span>
            <span className="flex items-center gap-1.5"><i className="h-0.5 w-4" style={{ background: C.azul }} /> Socios usuarios, acumulado</span>
          </p>
        </Seccion>
        <Seccion titulo="De la consulta al crédito" sub={EN_PERIODO[periodoId]}>
          <ol className="space-y-2.5" data-embudo-pm>
            {embudo.map((x, i) => (
              <li key={x.nombre}>
                <span className="flex justify-between text-[13.5px]"><span className="text-ink">{x.nombre}</span><span className="num font-semibold text-ink">{fmt.n(x.n)}{i > 0 && embudo[i - 1].n ? <span className="ml-1.5 font-normal text-muted">{fmt.pct(x.n / embudo[i - 1].n, 0)}</span> : null}</span></span>
                <span className="mt-1 block h-2 rounded-full bg-[#F1F4F8]"><span className="block h-full rounded-full" style={{ width: `${Math.max(2, (x.n / (embudo[0].n || 1)) * 100)}%`, background: [C.azulOscuro, C.azul, C.azul2, C.bien][i] }} /></span>
              </li>
            ))}
          </ol>
        </Seccion>
      </div>

      <Seccion titulo="Beneficios y financiamiento por categoría" sub={EN_PERIODO[periodoId]}>
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="h-[220px]" data-grafico="pm-categorias">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={porCategoria} margin={{ top: 8, right: 8, bottom: 0, left: 0 }} barGap={2}>
                <CartesianGrid vertical={false} stroke={C.rejilla} />
                <XAxis dataKey="nombre" tick={eje} tickLine={false} axisLine={{ stroke: C.linea }} interval={0} />
                <YAxis tick={eje} tickLine={false} axisLine={false} width={34} />
                <Tooltip contentStyle={tooltipEstilo} formatter={(x, n) => [fmt.n(x), n === 'beneficios' ? 'Beneficios utilizados' : 'Créditos financiados']} cursor={{ fill: 'rgba(12,87,149,0.05)' }} />
                <Bar dataKey="beneficios" fill={C.azul3} radius={[2, 2, 0, 0]} maxBarSize={22} isAnimationActive={false} />
                <Bar dataKey="financiamientos" fill={C.azul} radius={[2, 2, 0, 0]} maxBarSize={22} isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div>
            <p className="text-[13px] font-medium text-muted">Financiamiento generado por categoría</p>
            <ul className="mt-2 space-y-2">
              {porCategoria.filter((c) => c.monto > 0).sort((a, b) => b.monto - a.monto).map((c) => (
                <li key={c.id} className="grid grid-cols-[100px_minmax(0,1fr)_86px] items-center gap-3 text-[13.5px]">
                  <span className="text-ink">{c.nombre}</span>
                  <span className="block h-2 rounded-full bg-[#F1F4F8]"><span className="block h-full rounded-full bg-brand" style={{ width: `${(c.monto / Math.max(...porCategoria.map((x) => x.monto), 1)) * 100}%` }} /></span>
                  <span className="num text-right font-semibold">{fmt.M(c.monto)}</span>
                </li>
              ))}
              {!porCategoria.some((c) => c.monto > 0) && <li className="text-[13.5px] text-muted">Sin financiamientos en el periodo.</li>}
            </ul>
            <p className="mt-3 text-[12.5px] text-muted">Telefonía, salud y seguros generan beneficios sin financiamiento.</p>
          </div>
        </div>
      </Seccion>

      <Seccion
        titulo="Proveedores"
        sub="Convenios hipotéticos de demostración"
        cuerpo="p-0"
        accion={
          <>
            <a href={href('/gestion/convenios')} className="inline-flex h-8 items-center gap-1 rounded-md px-2 text-[13.5px] font-semibold text-brand hover:bg-[#EEF4FA]">Convenios en Gestión interna <ArrowRight size={14} aria-hidden /></a>
            <Accion icono={Bot} onClick={() => irAsistente({ tema: 'polimarket' })}>Consultar al asistente</Accion>
          </>
        }
      >
        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] text-[13.5px]" data-tabla-proveedores>
            <thead className="bg-[#F7F9FB] text-[12.5px] text-muted">
              <tr>
                <Orden col="nombre" orden={orden} setOrden={setOrden}>Proveedor</Orden>
                <Orden col="categoria" orden={orden} setOrden={setOrden}>Categoría</Orden>
                <Orden col="consultas" orden={orden} setOrden={setOrden} derecha>Consultas</Orden>
                <Orden col="beneficios" orden={orden} setOrden={setOrden} derecha>Beneficios utilizados</Orden>
                <Orden col="financiamientos" orden={orden} setOrden={setOrden} derecha>Financiamientos</Orden>
                <Orden col="ahorro" orden={orden} setOrden={setOrden} derecha>Ahorro generado</Orden>
                <th className="px-3 py-2 font-medium">Estado del convenio</th>
              </tr>
            </thead>
            <tbody>
              {ordenar(pm.porAliado.map((a) => ({ ...a, nombre: a.aliado.nombre, categoria: CATEGORIAS.find((c) => c.id === a.categoria).nombre })), orden).map((a) => (
                <tr key={a.nombre} className="border-t border-[#F0F3F6]">
                  <td className="px-3 py-2 font-medium text-ink">{a.nombre}</td>
                  <td className="px-3 py-2 text-muted">{a.categoria}</td>
                  <td className="num px-3 py-2 text-right">{fmt.n(a.consultas)}</td>
                  <td className="num px-3 py-2 text-right">{fmt.n(a.beneficios)}</td>
                  <td className="num px-3 py-2 text-right">{fmt.n(a.financiamientos)}</td>
                  <td className="num px-3 py-2 text-right font-semibold">{fmt.usd(a.ahorro)}</td>
                  <td className="px-3 py-2"><span className="rounded bg-[#FFF1C2] px-1.5 py-0.5 text-[12.5px] font-medium text-[#6B4E00]">Hipotético</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="border-t border-line px-4 py-2 text-[12.5px] text-muted">{AVISO_CONVENIOS}</p>
      </Seccion>
    </div>
  )
}
