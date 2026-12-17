import { useMemo, useState } from 'react'
import { ArrowRight, Bot } from 'lucide-react'
import { Bar, BarChart, CartesianGrid, Cell, LabelList, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { OFICIALES } from '../datos/institucion.js'
import { EN_PERIODO, antiguedad, cambiosMorosidad, composicion, nombreOficial, serieMorosidad } from '../datos/indicadores.js'
import { ACTUAL, ATRASOS, ESTADOS_SEGUIMIENTO, PRODUCTOS, REFERENCIAS, TRAMOS, cartera, fmt, producto, ventana } from '../datos/modelo.js'
import { href, ir } from '../rutas.js'
import { C, Dato, Drawer, Franja, Orden, Seccion, eje, ordenar, tooltipEstilo } from './ui.jsx'

const POR_PAGINA = 12
const TONO_SEG = { 'Sin gestión': 'bg-[#FCE4E8] text-[#9F1239]', Contactado: 'bg-[#E9EEF4] text-[#3D5468]', 'Compromiso de pago': 'bg-[#DDF3E6] text-[#0B6B3A]', 'Compromiso vencido': 'bg-[#FFF1C2] text-[#6B4E00]' }
const COLOR_TRAMO = { aldia: '#C9D8E8', t1: '#E0A81B', t2: '#D97A1E', t3: '#C2410C', t4: '#B42318' }
const sel = 'h-8 rounded-md border border-line bg-white px-2 text-[13.5px] text-ink'

function DrawerOperacion({ op, onClose, irAsistente }) {
  const t = TRAMOS.find((x) => x.id === op.tramo)
  return (
    <Drawer
      titulo={op.socio}
      sub={`${op.ref} · Crédito ${producto(op.producto).nombre.toLowerCase()}`}
      onClose={onClose}
      pie={
        <>
          <a href={href('/gestion/automatizaciones/cobranza')} className="inline-flex h-9 items-center gap-1.5 rounded-md bg-brand px-3 text-[14px] font-semibold text-white hover:bg-brand-dark">
            Abrir cobranza preventiva en Gestión interna <ArrowRight size={15} aria-hidden />
          </a>
          <button type="button" onClick={() => irAsistente({ tema: 'mora', producto: op.producto })} className="inline-flex h-9 items-center gap-1.5 rounded-md border border-line px-3 text-[14px] font-semibold text-ink hover:bg-subtle">
            <Bot size={15} aria-hidden /> Consultar al asistente
          </button>
        </>
      }
    >
      <dl className="divide-y divide-line text-[14.5px]" data-drawer-operacion={op.ref}>
        {[
          ['Socio', `${op.socio} · ${op.socioId}`],
          ['Producto', producto(op.producto).nombre],
          ['Saldo de la operación', fmt.usd(op.saldo)],
          ['Días de atraso', `${op.dias} días`],
          ['Tramo de atraso', t.nombre],
          ['Provisión estimada', `${fmt.usd(op.saldo * t.prov)} (${fmt.pct(t.prov, 0)})`],
          ['Oficial responsable', nombreOficial(op.oficial)],
          ['Estado de seguimiento', op.seguimiento],
        ].map(([k, v]) => (
          <div key={k} className="flex justify-between gap-4 py-2">
            <dt className="text-muted">{k}</dt>
            <dd className="num text-right font-semibold text-ink">{v}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-4 rounded-md border-l-4 border-[#E0A81B] bg-[#FFF8E1] px-3 py-2 text-[13.5px] text-[#5C4300]">Operación ficticia. El tablero no toma decisiones de crédito ni de cobranza: el seguimiento lo realiza el personal de la Cooperativa.</p>
    </Drawer>
  )
}

export default function Cartera({ periodoId, ruta, irAsistente }) {
  const v = ventana(periodoId)
  const filtroProducto = PRODUCTOS.some((p) => p.id === ruta.params.producto) ? ruta.params.producto : ''
  const hoy = filtroProducto ? cartera(ACTUAL, [filtroProducto]) : cartera()
  const antes = filtroProducto ? cartera(v.inicio, [filtroProducto]) : cartera(v.inicio)
  const serie = useMemo(() => serieMorosidad(), [])
  const comp = useMemo(() => composicion(), [])
  const tramos = useMemo(() => antiguedad(filtroProducto || undefined), [filtroProducto])
  const cambios = useMemo(() => cambiosMorosidad(periodoId), [periodoId])
  const [tramo, setTramo] = useState('')
  const [oficial, setOficial] = useState('')
  const [seguimiento, setSeguimiento] = useState('')
  const [orden, setOrden] = useState({ col: 'dias', dir: 'desc' })
  const [pagina, setPagina] = useState(0)
  const [abierta, setAbierta] = useState(null)
  const elegirProducto = (id) => ir('/gerencia/cartera', { periodo: periodoId, producto: id || undefined }, { reemplazar: true })
  const lista = useMemo(
    () =>
      ordenar(
        ATRASOS.filter((a) => a.tramo !== 't1' || tramo === 't1').filter((a) => (!filtroProducto || a.producto === filtroProducto) && (!tramo || a.tramo === tramo) && (!oficial || a.oficial === oficial) && (!seguimiento || a.seguimiento === seguimiento)),
        orden,
      ),
    [filtroProducto, tramo, oficial, seguimiento, orden],
  )
  const paginas = Math.max(1, Math.ceil(lista.length / POR_PAGINA))
  const pag = Math.min(pagina, paginas - 1)
  const nombreFiltro = filtroProducto ? ` · ${producto(filtroProducto).nombre}` : ''
  const cambio = (a, b) => `${fmt.var(a / b - 1)} ${EN_PERIODO[periodoId]}`
  const conSerie = serie.map((x) => ({ ...x, linea: filtroProducto ? x[filtroProducto] : x.total }))

  return (
    <div className="mx-auto max-w-[1680px] space-y-4 px-4 py-4 sm:px-5" data-vista-gerencia="cartera">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-[13.5px] text-muted">Línea de cartera</span>
        {[{ id: '', nombre: 'Total' }, ...PRODUCTOS].map((p) => (
          <button key={p.id || 'total'} type="button" onClick={() => elegirProducto(p.id)} aria-pressed={filtroProducto === p.id} className={`h-8 rounded-md px-3 text-[13.5px] font-medium transition-colors ${filtroProducto === p.id ? 'bg-brand text-white' : 'border border-line bg-white text-ink hover:border-[#C3CDD7]'}`} data-filtro-producto={p.id || 'total'}>
            {p.nombre}
          </button>
        ))}
      </div>

      <Franja>
        <Dato etiqueta={`Cartera bruta${nombreFiltro}`} valor={fmt.M(hoy.saldo)} nota={cambio(hoy.saldo, antes.saldo)} ayuda="Saldo de capital de todas las operaciones de crédito al corte." />
        <Dato etiqueta="Cartera vigente" valor={fmt.M(hoy.vigente)} nota={`${fmt.pct(hoy.vigente / hoy.saldo, 1)} del total`} ayuda="Cartera bruta menos cartera improductiva." />
        <Dato etiqueta="Cartera improductiva" valor={fmt.M(hoy.improductiva)} nota={cambio(hoy.improductiva, antes.improductiva)} tono={hoy.improductiva > antes.improductiva ? 'mal' : 'bien'} ayuda="Simplificación de la demo: saldo de las operaciones con más de 30 días de atraso." />
        <Dato etiqueta="Provisiones constituidas" valor={fmt.M(hoy.provisiones)} nota={cambio(hoy.provisiones, antes.provisiones)} ayuda="Porcentaje por tramo de atraso (1 %, 5 %, 25 %, 50 %, 100 %) más 1,5 % genérico. Supuesto simplificado, no regulatorio." />
        <Dato etiqueta="Morosidad" valor={fmt.pct(hoy.morosidad, 2)} nota={`${fmt.pp(hoy.morosidad - antes.morosidad)} ${EN_PERIODO[periodoId]}`} tono={hoy.morosidad > REFERENCIAS.morosidad ? 'mal' : undefined} ayuda="Cartera improductiva ÷ cartera bruta." />
        <Dato etiqueta="Cobertura" valor={fmt.pct(hoy.cobertura, 1)} nota={`${fmt.pp(hoy.cobertura - antes.cobertura)} ${EN_PERIODO[periodoId]}`} tono={hoy.cobertura < REFERENCIAS.cobertura ? 'mal' : undefined} ayuda="Provisiones ÷ cartera improductiva." />
      </Franja>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        <Seccion titulo={`Morosidad y cobertura${nombreFiltro}`} sub="Cierre de cada mes">
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <p className="text-[13px] font-medium text-muted">Morosidad</p>
              <div className="h-[190px]" data-grafico="morosidad-cartera">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={conSerie} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
                    <CartesianGrid vertical={false} stroke={C.rejilla} />
                    <XAxis dataKey="mes" tick={eje} tickLine={false} axisLine={{ stroke: C.linea }} interval={2} />
                    <YAxis tick={eje} tickLine={false} axisLine={false} width={46} domain={[(m) => Math.max(0, Math.min(m, filtroProducto ? m : REFERENCIAS.morosidad) - 0.01), (m) => m + 0.01]} tickFormatter={(x) => fmt.pct(x, 1)} />
                    <Tooltip contentStyle={tooltipEstilo} formatter={(x) => [fmt.pct(x, 2), 'Morosidad']} />
                    {!filtroProducto && <ReferenceLine y={REFERENCIAS.morosidad} stroke={C.ambar} strokeDasharray="5 4" />}
                    <Line dataKey="linea" stroke={C.mal} strokeWidth={2} dot={false} isAnimationActive={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
            <div>
              <p className="text-[13px] font-medium text-muted">Cobertura de la cartera total</p>
              <div className="h-[190px]" data-grafico="cobertura">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={serie} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
                    <CartesianGrid vertical={false} stroke={C.rejilla} />
                    <XAxis dataKey="mes" tick={eje} tickLine={false} axisLine={{ stroke: C.linea }} interval={2} />
                    <YAxis tick={eje} tickLine={false} axisLine={false} width={46} domain={[0.95, 'auto']} tickFormatter={(x) => fmt.pct(x, 0)} />
                    <Tooltip contentStyle={tooltipEstilo} formatter={(x) => [fmt.pct(x, 1), 'Cobertura']} />
                    <ReferenceLine y={REFERENCIAS.cobertura} stroke={C.ambar} strokeDasharray="5 4" />
                    <Line dataKey="cobertura" stroke={C.azul} strokeWidth={2} dot={false} isAnimationActive={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
          <p className="mt-1 text-[12.5px] text-muted">Línea punteada: referencia interna simulada (morosidad {fmt.pct(REFERENCIAS.morosidad, 1)}, cobertura {fmt.pct(REFERENCIAS.cobertura, 0)}).</p>
        </Seccion>

        <Seccion titulo={`Antigüedad de atrasos${nombreFiltro}`} sub="Agrupación operativa, no regulatoria">
          <div className="h-[210px]" data-grafico="antiguedad">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={tramos} layout="vertical" margin={{ top: 0, right: 96, bottom: 0, left: 0 }}>
                <XAxis type="number" hide />
                <YAxis type="category" dataKey="nombre" width={108} tick={{ fill: '#172B3A', fontSize: 13 }} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={tooltipEstilo} formatter={(x, n, { payload }) => [`${fmt.usd(x)} · ${fmt.pct(payload.participacion, 1)}${payload.operaciones != null ? ` · ${payload.operaciones} operaciones` : ''}`, 'Saldo']} cursor={{ fill: 'rgba(12,87,149,0.05)' }} />
                <Bar dataKey="saldo" barSize={18} radius={[0, 2, 2, 0]} isAnimationActive={false} onClick={(d) => d.id !== 'aldia' && setTramo(d.id === tramo ? '' : d.id)}>
                  {tramos.map((t) => <Cell key={t.id} fill={COLOR_TRAMO[t.id]} className={t.id === 'aldia' ? '' : 'cursor-pointer'} opacity={!tramo || tramo === t.id || t.id === 'aldia' ? 1 : 0.35} />)}
                  <LabelList dataKey="saldo" position="right" content={({ x, y, width, height, index }) => <text x={x + width + 6} y={y + height / 2 + 4} fontSize={12.5} fill="#172B3A">{fmt.M(tramos[index].saldo)} · {fmt.pct(tramos[index].participacion, 1)}</text>} />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <p className="text-[12.5px] text-muted">Pulse un tramo para filtrar las operaciones. Improductiva: más de 30 días.</p>
        </Seccion>
      </div>

      <Seccion titulo="Cartera por producto" sub={`Al corte y variación de morosidad ${EN_PERIODO[periodoId]}`} cuerpo="p-0">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-[13.5px]">
            <thead className="bg-[#F7F9FB] text-[12.5px] text-muted">
              <tr>{['Producto', 'Saldo', 'Participación', 'Improductiva', 'Morosidad', 'Variación', 'Provisiones', 'Cobertura'].map((h, i) => <th key={h} className={`px-3 py-2 font-medium ${i ? 'text-right' : 'text-left'}`}>{h}</th>)}</tr>
            </thead>
            <tbody>
              {comp.map((p) => {
                const c = cambios.find((x) => x.id === p.id).cambio
                return (
                  <tr key={p.id} onClick={() => elegirProducto(p.id === filtroProducto ? '' : p.id)} className={`cursor-pointer border-t border-[#F0F3F6] hover:bg-[#F7FAFD] ${filtroProducto === p.id ? 'bg-[#F1F6FB]' : ''}`}>
                    <td className="px-3 py-2"><span className="flex items-center gap-2 font-medium text-ink"><i className="h-2.5 w-2.5 rounded-sm" style={{ background: p.color }} />{p.nombre}</span></td>
                    <td className="num px-3 py-2 text-right">{fmt.usd(p.saldo)}</td>
                    <td className="num px-3 py-2 text-right text-muted">{fmt.pct(p.participacion, 1)}</td>
                    <td className="num px-3 py-2 text-right">{fmt.usd(p.improductiva)}</td>
                    <td className="num px-3 py-2 text-right font-semibold">{fmt.pct(p.morosidad, 2)}</td>
                    <td className={`num px-3 py-2 text-right font-semibold ${c > 0.0005 ? 'text-[#B42318]' : c < -0.0005 ? 'text-[#0B6B3A]' : 'text-muted'}`}>{fmt.pp(c)}</td>
                    <td className="num px-3 py-2 text-right">{fmt.usd(p.provisiones)}</td>
                    <td className="num px-3 py-2 text-right">{fmt.pct(p.cobertura, 1)}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </Seccion>

      <Seccion
        titulo="Operaciones que requieren seguimiento"
        sub={`${fmt.n(lista.length)} operaciones · ${fmt.M(lista.reduce((s, a) => s + a.saldo, 0))}${!tramo ? ' · más de 30 días de atraso' : ''}`}
        cuerpo="p-0"
        accion={
          <span className="flex flex-wrap items-center gap-2">
            <select className={sel} aria-label="Tramo de atraso" value={tramo} onChange={(e) => { setTramo(e.target.value); setPagina(0) }}>
              <option value="">Más de 30 días</option>
              {TRAMOS.filter((t) => t.id !== 'aldia').map((t) => <option key={t.id} value={t.id}>{t.nombre}</option>)}
            </select>
            <select className={sel} aria-label="Oficial" value={oficial} onChange={(e) => { setOficial(e.target.value); setPagina(0) }}>
              <option value="">Todos los oficiales</option>
              {OFICIALES.map((o) => <option key={o.id} value={o.id}>{o.nombre}</option>)}
            </select>
            <select className={sel} aria-label="Estado de seguimiento" value={seguimiento} onChange={(e) => { setSeguimiento(e.target.value); setPagina(0) }}>
              <option value="">Todos los estados</option>
              {ESTADOS_SEGUIMIENTO.map((e) => <option key={e}>{e}</option>)}
            </select>
          </span>
        }
      >
        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] text-[13.5px]" data-tabla-seguimiento>
            <thead className="bg-[#F7F9FB] text-[12.5px] text-muted">
              <tr>
                <Orden col="ref" orden={orden} setOrden={setOrden}>Referencia</Orden>
                <Orden col="socio" orden={orden} setOrden={setOrden}>Socio</Orden>
                <Orden col="producto" orden={orden} setOrden={setOrden}>Producto</Orden>
                <Orden col="saldo" orden={orden} setOrden={setOrden} derecha>Saldo</Orden>
                <Orden col="dias" orden={orden} setOrden={setOrden} derecha>Días de atraso</Orden>
                <Orden col="oficial" orden={orden} setOrden={setOrden}>Oficial responsable</Orden>
                <Orden col="seguimiento" orden={orden} setOrden={setOrden}>Seguimiento</Orden>
              </tr>
            </thead>
            <tbody>
              {lista.slice(pag * POR_PAGINA, (pag + 1) * POR_PAGINA).map((a) => (
                <tr key={a.ref} onClick={() => setAbierta(a)} className="cursor-pointer border-t border-[#F0F3F6] hover:bg-[#F7FAFD]" data-operacion={a.ref}>
                  <td className="num px-3 py-2"><button type="button" className="font-medium text-brand hover:underline">{a.ref}</button></td>
                  <td className="px-3 py-2 text-ink">{a.socio}</td>
                  <td className="px-3 py-2">{producto(a.producto).nombre}</td>
                  <td className="num px-3 py-2 text-right">{fmt.usd(a.saldo)}</td>
                  <td className={`num px-3 py-2 text-right font-semibold ${a.dias > 90 ? 'text-[#B42318]' : a.dias > 30 ? 'text-[#B54708]' : 'text-ink'}`}>{a.dias}</td>
                  <td className="px-3 py-2">{nombreOficial(a.oficial)}</td>
                  <td className="px-3 py-2"><span className={`rounded px-1.5 py-0.5 text-[12.5px] font-medium ${TONO_SEG[a.seguimiento]}`}>{a.seguimiento}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
          {!lista.length && <p className="px-4 py-6 text-center text-[14px] text-muted">No hay operaciones con esos filtros.</p>}
        </div>
        <div className="flex items-center justify-between border-t border-line px-4 py-2 text-[13px] text-muted">
          <span className="num">Página {pag + 1} de {paginas}</span>
          <span className="flex gap-2">
            <button type="button" disabled={!pag} onClick={() => setPagina(pag - 1)} className="h-8 rounded-md border border-line px-3 font-medium text-ink disabled:opacity-40">Anterior</button>
            <button type="button" disabled={pag >= paginas - 1} onClick={() => setPagina(pag + 1)} className="h-8 rounded-md border border-line px-3 font-medium text-ink disabled:opacity-40">Siguiente</button>
          </span>
        </div>
      </Seccion>

      {abierta && <DrawerOperacion op={abierta} onClose={() => setAbierta(null)} irAsistente={irAsistente} />}
    </div>
  )
}
