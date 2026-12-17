import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Bar, BarChart, CartesianGrid, Cell, LabelList, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { BarChart3, CornerDownLeft, Download, FileText, Printer, Table2 } from 'lucide-react'
import AgentHeader from '../components/Pipeline.jsx'
import { Card, Pill } from '../components/ui.jsx'
import { useAgent } from '../agent/AgentContext.jsx'
import { OPCIONES_PERIODO, ORDEN, POR, TEMAS, fmt, interpretar, normalizar, preguntaCon, responder, seguimientos } from '../gerencia/consultas.js'
import { NOMBRE_INFORME, informeConsejo } from '../gerencia/informePdf.js'
import { descargar } from '../lib/pdf.js'
import { OFICIALES } from '../ecosistema/datos/institucion.js'
import { PRODUCTOS } from '../ecosistema/datos/modelo.js'
import { href, useRuta } from '../ecosistema/rutas.js'

const ETAPAS = ['Pregunta', 'Informe y filtros', 'Cálculo', 'Resumen']
const FORMATO = { pct: (v) => fmt.pct(v, 2), M: (v) => fmt.M(v), var: (v) => fmt.var(v), n: (v) => fmt.n(v) }
const EJE = { pct: (v) => fmt.pct(v, 1), M: (v) => fmt.M(v), var: (v) => fmt.var(v, 0), n: (v) => String(Math.round(v)) }
const TEMA_PERIODO = (tema) => !TEMAS[tema].base.periodo
const tick = { fill: '#5B6B79', fontSize: 12 }

const Grafico = memo(function Grafico({ chart }) {
  const f = FORMATO[chart.unidad]
  const tip = <Tooltip formatter={(v) => [f(v), chart.serie]} cursor={{ fill: 'rgba(12,87,149,0.06)' }} contentStyle={{ borderRadius: 8, border: '1px solid #DFE4EA', fontSize: 13 }} />
  if (chart.tipo === 'linea')
    return (
      <div className="h-[270px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={chart.datos} margin={{ top: 20, right: 76, left: 4, bottom: 0 }}>
            <CartesianGrid stroke="#EEF1F4" vertical={false} />
            <XAxis dataKey="x" tick={tick} tickLine={false} axisLine={{ stroke: '#DFE4EA' }} tickMargin={8} interval="preserveStartEnd" minTickGap={28} />
            <YAxis tick={tick} tickLine={false} axisLine={false} domain={['auto', 'auto']} tickFormatter={EJE[chart.unidad]} width={58} />
            {tip}
            <Line type="monotone" dataKey="y" stroke="var(--brand-primary)" strokeWidth={2.25} dot={{ r: 2.5, fill: 'var(--brand-primary)' }} activeDot={{ r: 5 }} animationDuration={600}>
              <LabelList dataKey="y" content={(p) => (p.index === chart.datos.length - 1 ? <text x={p.x + 9} y={p.y + 4} fill="#172B3A" fontSize={12.5} fontWeight={600}>{f(p.value)}</text> : null)} />
            </Line>
          </LineChart>
        </ResponsiveContainer>
      </div>
    )
  return (
    <div className="w-full" style={{ height: chart.datos.length * 36 + 24 }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={chart.datos} layout="vertical" margin={{ top: 4, right: 92, left: 0, bottom: 0 }}>
          <XAxis type="number" hide domain={[(min) => Math.min(0, min), 'auto']} />
          <YAxis type="category" dataKey="x" tick={{ fill: '#172B3A', fontSize: 13.5 }} tickLine={false} axisLine={{ stroke: '#DFE4EA' }} width={176} />
          {tip}
          <Bar dataKey="y" barSize={20} radius={[0, 3, 3, 0]} animationDuration={600}>
            {chart.datos.map((d, i) => (
              <Cell key={i} fill={d.y < 0 ? '#B42318' : 'var(--brand-primary)'} />
            ))}
            <LabelList dataKey="y" position="right" formatter={f} fill="#172B3A" fontSize={13} fontWeight={600} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
})

function Tabla({ tabla }) {
  return (
    <div className="max-h-[320px] overflow-auto">
      <table className="w-full text-left text-[14.5px]">
        <thead>
          <tr className="border-b border-line text-[13px] text-muted">
            {tabla.cols.map((c, i) => (
              <th key={c} className={`whitespace-nowrap px-2 py-2 font-medium ${i ? 'text-right' : ''}`}>
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {tabla.filas.map((f) => (
            <tr key={f[0]} className="border-b border-zinc-100 last:border-0">
              {f.map((c, i) => (
                <td key={i} className={`px-2 py-1.5 text-ink ${i ? 'num whitespace-nowrap text-right' : ''}`}>
                  {c}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function Opciones({ label, prefijo, opciones, valor, onChange, agent, disabled }) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-[13.5px] font-medium text-muted">{label}</span>
      <div className="inline-flex rounded-lg bg-zinc-100 p-0.5" role="group" aria-label={label}>
        {opciones.map((o) => (
          <button key={o.id} type="button" disabled={disabled} aria-pressed={o.id === valor} data-agent={`${prefijo}-${o.id}`} onClick={() => onChange(o.id)} className={`h-8 whitespace-nowrap rounded-md px-2.5 text-[14px] font-medium transition-all duration-150 ${agent.on(`${prefijo}-${o.id}`) ? 'agent-focus bg-white text-ink' : o.id === valor ? 'bg-white text-ink shadow-sm' : 'text-muted hover:text-ink'}`}>
            {o.label}
          </button>
        ))}
      </div>
    </div>
  )
}

function Lista({ label, id, valor, onChange, opciones, agent, disabled }) {
  return (
    <label className="flex items-center gap-2 text-[13.5px] font-medium text-muted">
      {label}
      <select data-agent={id} value={valor} disabled={disabled} onChange={(e) => onChange(e.target.value)} className={`h-9 rounded-lg border bg-white px-2 text-[14.5px] font-normal text-ink ${agent.on(id) ? 'agent-focus border-brand' : 'border-line'}`}>
        {opciones.map((o) => (
          <option key={o.id} value={o.id}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  )
}

export default function GerenciaAsistente({ selector, visible }) {
  const agent = useAgent('operacion-tablero', { needs: 'tables' })
  // Contexto que llega desde el tablero: periodo, tema, producto y oficial (`#/gerencia/asistente?...`).
  const ruta = useRuta()
  const periodoUrl = ruta.params.periodo
  const [vista, setVistaState] = useState(null) // { tema, filtros } que muestra el informe
  const vistaRef = useRef(null)
  const setVista = (v) => {
    vistaRef.current = v
    setVistaState(v)
  }
  const [hilo, setHilo] = useState([]) // preguntas ya respondidas, para mantener el contexto
  const [escrito, setEscrito] = useState('')
  const [calculado, setCalculado] = useState(false)
  const [resumen, setResumen] = useState(null)
  const [verTabla, setVerTabla] = useState(false)
  const [nota, setNota] = useState(null)
  const [pdf, setPdf] = useState(null)
  const [siguiente, setSiguiente] = useState(0)
  const enCurso = agent.phase === 'running' || agent.phase === 'paused' // también en la pausa del modo paso a paso
  const ocupado = enCurso || !!agent.blocked

  const r = useMemo(() => (vista ? responder(vista.tema, vista.filtros) : null), [vista])
  const t = vista ? TEMAS[vista.tema] : null
  const f = vista?.filtros

  // La caja de la pregunta crece con el texto para que siempre se lea completa.
  const cajaRef = useRef(null)
  useLayoutEffect(() => {
    const el = cajaRef.current
    if (!el) return
    el.style.height = 'auto'
    if (el.scrollHeight) el.style.height = `${el.scrollHeight}px`
  }, [escrito])

  const preguntar = (texto, tema, filtros = {}) => {
    const destino = normalizar(tema, { ...(TEMA_PERIODO(tema) && periodoUrl ? { periodo: periodoUrl } : {}), ...filtros })
    const respuesta = responder(tema, destino)
    setNota(null)
    setPdf(null)
    setEscrito('')
    setVerTabla(false)
    if (ORDEN.indexOf(tema) >= 0) setSiguiente((ORDEN.indexOf(tema) + 1) % ORDEN.length)
    agent.start(async (a) => {
      await a.stage(1, 'Entendiendo la pregunta…')
      await a.go('consulta', 'leyendo la pregunta')
      await a.type(texto, setEscrito, 500)
      await a.wait(300)

      await a.stage(2, 'Abriendo el informe y aplicando los filtros…')
      setResumen(null)
      setCalculado(false)
      await a.go(`rep-${tema}`, 'abriendo el informe')
      await a.click()
      // Se parte de los filtros que ya estaban en pantalla y el agente cambia solo los necesarios.
      let actual = normalizar(tema, { ...(vistaRef.current?.tema === tema ? vistaRef.current.filtros : {}) })
      setVista({ tema, filtros: actual })
      await a.wait(350)
      const pasos = [
        ['periodo', `per-${destino.periodo}`, OPCIONES_PERIODO.find((p) => p.id === destino.periodo)?.label.toLowerCase()],
        ['oficial', 'filtro-oficial', 'oficial de cuenta'],
        ['producto', 'filtro-producto', 'producto'],
        ['por', `por-${destino.por}`, POR[destino.por]?.toLowerCase()],
      ]
      for (const [clave, objetivo, etiqueta] of pasos) {
        if (!TEMAS[tema].usa.includes(clave)) continue
        if (actual[clave] === destino[clave] && clave !== 'periodo') continue
        await a.go(objetivo, clave === 'periodo' ? `periodo: ${etiqueta}` : etiqueta)
        await a.click()
        actual = normalizar(tema, { ...actual, [clave]: destino[clave] })
        setVista({ tema, filtros: actual })
        await a.wait(380)
      }
      setVista({ tema, filtros: destino })

      await a.stage(3, tema === 'informe' ? 'Reuniendo las cifras de cada informe…' : 'Calculando los indicadores y generando el gráfico…')
      if (tema === 'informe') {
        await a.serie(ORDEN.slice(0, 7), async (id) => {
          await a.go(`rep-${id}`, `tomando: ${TEMAS[id].reporte.toLowerCase()}`)
          await a.wait(420)
        })
      }
      await a.go('grafico', tema === 'informe' ? 'armando el informe' : 'generando el gráfico')
      await a.wait(700)
      setCalculado(true)
      await a.go('kpis', 'calculando los indicadores')
      await a.wait(650)

      await a.stage(4, 'Redactando el resumen…')
      await a.go('resumen', 'escribiendo el resumen')
      setResumen('')
      await a.type(respuesta.resumen, setResumen, 1300)
      setHilo((h) => [...h, { pregunta: texto, tema, filtros: destino, dato: `${respuesta.kpis[0].label}: ${respuesta.kpis[0].value}` }])
      a.done(tema === 'informe' ? 'Informe listo para descargar en PDF' : 'Respuesta calculada sobre los datos de la demostración')
    })
  }

  /** Cambio manual de un filtro: la respuesta se recalcula al instante, sin coreografía. */
  const filtrar = (cambio) => {
    if (ocupado || !vista) return
    const nuevos = normalizar(vista.tema, { ...vista.filtros, ...cambio })
    setVista({ tema: vista.tema, filtros: nuevos })
    setResumen(responder(vista.tema, nuevos).resumen)
    setCalculado(true)
    setEscrito('')
    setNota(null)
  }
  const abrirInforme = (tema) => {
    if (ocupado) return
    const nuevos = normalizar(tema, vista?.tema === tema ? vista.filtros : {})
    setVista({ tema, filtros: nuevos })
    setResumen(responder(tema, nuevos).resumen)
    setCalculado(true)
    setEscrito('')
    setPdf(null)
    setNota(null)
  }

  const enviar = (e) => {
    e.preventDefault()
    const texto = escrito.trim()
    if (!texto || ocupado) return
    const q = interpretar(texto, vista)
    if (!q) return setNota('No reconozco esa pregunta. Esta es una consulta guiada: respondo sobre la meta de colocación, el crecimiento por producto, las solicitudes pendientes por oficial, la morosidad, el crédito y el ahorro de PoliMarket, las solicitudes sin atención o preparo el informe al consejo.')
    preguntar(texto, q.tema, q.filtros)
  }

  // Consulta enviada desde el tablero: se abre la respuesta con su contexto (una vez por enlace).
  const ultimaConsulta = useRef(null)
  useEffect(() => {
    const { tema, t: marca, producto, oficial } = ruta.params
    if (!visible || !tema || !TEMAS[tema] || !marca || ultimaConsulta.current === marca || ocupado) return
    ultimaConsulta.current = marca
    const filtros = { ...(periodoUrl ? { periodo: periodoUrl } : {}), ...(producto ? { producto, por: tema === 'mora' ? 'tiempo' : undefined } : {}), ...(oficial ? { oficial } : {}) }
    Object.keys(filtros).forEach((k) => filtros[k] === undefined && delete filtros[k])
    preguntar(preguntaCon(tema, filtros), tema, filtros)
  }, [visible, ruta.params.t]) // eslint-disable-line react-hooks/exhaustive-deps

  const generarPdf = () => {
    const inf = informeConsejo(vista?.filtros?.periodo ?? periodoUrl ?? 'quincena')
    descargar(inf.bytes, NOMBRE_INFORME)
    setPdf({ paginas: inf.paginas, kb: Math.round(inf.bytes.length / 1024), secciones: inf.secciones })
  }

  const sugeridas = vista && vista.tema !== 'informe' && !enCurso ? seguimientos(vista.tema, vista.filtros) : []
  const productos = [{ id: 'todos', label: 'Todos los productos' }, ...PRODUCTOS.map((p) => ({ id: p.id, label: p.nombre }))]
  const oficiales = [{ id: 'todos', label: 'Todos los oficiales' }, ...OFICIALES.map((o) => ({ id: o.id, label: o.nombre }))]

  return (
    <div className="space-y-4">
      <AgentHeader agent={agent} onPlay={() => preguntar(TEMAS[ORDEN[siguiente]].pregunta, ORDEN[siguiente])} extra={selector} title="Asistente gerencial" description="La gerencia pregunta en español y el agente arma la respuesta sobre datos simulados de la Cooperativa." stages={ETAPAS} />

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,350px)_minmax(0,1fr)]">
        {/* Conversación */}
        <Card className="overflow-hidden" data-zona="Conversación con la gerencia">
          <div className="flex items-center justify-between gap-2 border-b border-line px-4 py-2.5">
            <h2 className="text-[16px] font-semibold text-ink">Conversación</h2>
            <Pill tone="amber">Consulta guiada</Pill>
          </div>
          {hilo.length > 0 && (
            <ol className="max-h-[230px] space-y-2 overflow-y-auto border-b border-line px-4 py-3" data-hilo>
              {hilo.map((h, i) => (
                <li key={i}>
                  <p className="text-[14.5px] font-medium leading-snug text-ink">{h.pregunta}</p>
                  <p className="num text-[13px] text-muted">{h.dato}</p>
                </li>
              ))}
            </ol>
          )}
          <form onSubmit={enviar} data-agent="consulta" className={`m-3 flex items-end gap-2 rounded-lg border bg-white px-3 py-2 ${agent.on('consulta') ? 'agent-focus border-brand' : 'border-line focus-within:border-brand'}`}>
            <textarea
              ref={cajaRef}
              rows={1}
              value={escrito}
              readOnly={enCurso}
              onChange={(e) => setEscrito(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault()
                  e.currentTarget.form.requestSubmit()
                }
              }}
              placeholder={vista ? 'Pregunte algo más sobre esta respuesta…' : 'Escriba su pregunta…'}
              aria-label="Pregunta de la gerencia"
              className="min-w-0 flex-1 resize-none self-center overflow-hidden bg-transparent text-[15.5px] leading-snug text-ink outline-none placeholder:text-zinc-400"
              data-pregunta
            />
            <button type="submit" disabled={ocupado || !escrito.trim()} aria-label="Enviar la pregunta" className="grid h-8 w-8 shrink-0 place-items-center rounded-md bg-brand text-white transition-colors hover:bg-brand-dark disabled:opacity-30">
              <CornerDownLeft size={15} aria-hidden />
            </button>
          </form>
          {nota && (
            <p role="status" className="mx-3 mb-3 rounded-lg bg-amber-50 px-3 py-2 text-[14px] leading-snug text-amber-900" data-nota>
              {nota}
            </p>
          )}
          {sugeridas.length > 0 && (
            <div className="border-t border-line px-4 py-3" data-seguimientos>
              <p className="text-[13px] font-medium text-muted">Preguntas de seguimiento</p>
              <div className="mt-1.5 flex flex-col items-start gap-1.5">
                {sugeridas.map((s) => (
                  <button key={s.texto} type="button" disabled={ocupado} onClick={() => preguntar(s.texto, vista.tema, { ...vista.filtros, ...s.filtros })} className="rounded-full bg-brand-tint px-3 py-1 text-left text-[14.5px] font-medium text-brand transition-colors hover:bg-[#dcebf7] disabled:opacity-50">
                    {s.texto}
                  </button>
                ))}
              </div>
            </div>
          )}
          <div className="border-t border-line px-4 py-3" data-sugeridas>
            <p className="text-[13px] font-medium text-muted">{vista ? 'Otras preguntas' : 'Preguntas sugeridas'}</p>
            <div className="mt-1.5 flex flex-col items-start gap-1.5">
              {ORDEN.filter((id) => id !== vista?.tema).map((id) => (
                <button key={id} type="button" disabled={ocupado} onClick={() => preguntar(TEMAS[id].pregunta, id)} className="rounded-full border border-line bg-white px-3 py-1 text-left text-[14.5px] font-medium text-zinc-700 transition-colors hover:bg-subtle disabled:cursor-not-allowed disabled:opacity-50">
                  {TEMAS[id].pregunta}
                </button>
              ))}
            </div>
          </div>
          <p className="border-t border-line bg-subtle px-4 py-2.5 text-[13px] leading-snug text-muted">Consulta guiada: reconoce preguntas sobre estos ocho temas y sus filtros (periodo, oficial, producto). No es un asistente de texto libre.</p>
        </Card>

        {/* Informe en pantalla */}
        <Card className="min-w-0 overflow-hidden" data-zona="Informes de la Cooperativa">
          <div className="flex flex-wrap gap-1 border-b border-line bg-subtle px-3 py-2" role="tablist" aria-label="Informes">
            {ORDEN.map((id) => (
              <button key={id} type="button" role="tab" aria-selected={vista?.tema === id} disabled={ocupado} data-agent={`rep-${id}`} onClick={() => abrirInforme(id)} className={`h-8 whitespace-nowrap rounded-md px-2.5 text-[14px] font-medium transition-colors ${agent.on(`rep-${id}`) ? 'agent-focus bg-white text-ink' : vista?.tema === id ? 'bg-white text-ink shadow-sm' : 'text-muted hover:text-ink'}`}>
                {TEMAS[id].reporte}
              </button>
            ))}
          </div>

          {!vista ? (
            <div className="px-6 py-14 text-center">
              <p className="text-[17px] font-semibold text-ink">Haga una pregunta para empezar</p>
              <p className="mx-auto mt-1 max-w-[52ch] text-[15px] leading-relaxed text-muted">El agente abrirá el informe que corresponde, elegirá el periodo y los filtros, calculará los indicadores y escribirá un resumen. Todo sale del mismo conjunto de datos ficticio.</p>
            </div>
          ) : (
            <>
              {t.usa.length > 0 && (
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-line px-4 py-2.5" data-filtros-gerencia>
                  {t.usa.includes('periodo') && <Opciones label="Periodo" prefijo="per" opciones={OPCIONES_PERIODO} valor={f.periodo} onChange={(periodo) => filtrar({ periodo })} agent={agent} disabled={ocupado} />}
                  {t.usa.includes('oficial') && <Lista label="Oficial" id="filtro-oficial" valor={f.oficial} onChange={(oficial) => filtrar({ oficial, por: f.por === 'oficial' ? t.por[t.por.length - 1] : f.por })} opciones={oficiales} agent={agent} disabled={ocupado} />}
                  {t.usa.includes('producto') && <Lista label="Producto" id="filtro-producto" valor={f.producto} onChange={(producto) => filtrar({ producto, por: f.por === 'producto' ? t.por[0] : f.por })} opciones={productos} agent={agent} disabled={ocupado} />}
                  {t.usa.includes('por') && <Opciones label="Ver" prefijo="por" opciones={t.por.map((p) => ({ id: p, label: POR[p] }))} valor={f.por} onChange={(por) => filtrar({ por })} agent={agent} disabled={ocupado} />}
                </div>
              )}

              <div className="px-4 pt-3">
                <h2 className="text-[18px] font-semibold leading-tight text-ink" data-titulo-informe>
                  {r.titulo}
                </h2>
                <p className="text-[13.5px] text-muted">{r.periodo} · datos simulados</p>
              </div>

              <div data-agent="kpis" className={`m-3 grid grid-cols-2 gap-2.5 rounded-lg xl:grid-cols-4 ${agent.on('kpis') ? 'agent-focus' : ''}`}>
                {r.kpis.map((k) => (
                  <div key={k.label} className="rounded-lg border border-line px-3 py-2.5" data-kpi>
                    <p className="text-[13px] font-medium leading-snug text-muted">{k.label}</p>
                    <p className={`num mt-0.5 text-[22px] font-semibold leading-tight ${!calculado ? 'text-zinc-300' : k.tone === 'red' ? 'text-red-700' : k.tone === 'green' ? 'text-emerald-700' : 'text-ink'}`}>{calculado ? k.value : '···'}</p>
                    <p className="mt-0.5 text-[13px] leading-snug text-muted">{calculado ? k.note : 'Calculando'}</p>
                  </div>
                ))}
              </div>

              {resumen !== null && (
                <div data-agent="resumen" className={`mx-3 rounded-lg border bg-subtle px-3.5 py-2.5 ${agent.on('resumen') ? 'agent-focus border-brand' : 'border-line'}`}>
                  <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-muted">Resumen para la gerencia</p>
                  <p className={`mt-1 text-[15px] leading-relaxed text-ink ${agent.on('resumen') ? 'caret' : ''}`} data-resumen-gerencia>
                    {resumen}
                  </p>
                </div>
              )}

              <div data-agent="grafico" className={`m-3 rounded-lg ${agent.on('grafico') ? 'agent-focus' : ''}`}>
                {vista.tema === 'informe' ? (
                  <div className="rounded-lg border border-line p-4" data-informe>
                    <p className="flex items-center gap-2 text-[16px] font-semibold text-ink">
                      <FileText size={18} className="text-brand" aria-hidden /> Informe al consejo en PDF
                    </p>
                    <p className="mt-1 max-w-[68ch] text-[14.5px] leading-relaxed text-zinc-700">Incluye el resumen ejecutivo, los cinco indicadores, la morosidad, el cumplimiento por oficial, PoliMarket, las solicitudes que requieren atención y las fuentes. Lleva un aviso visible de que los datos son simulados.</p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <a href={href('/gerencia/informe', { periodo: f.periodo })} aria-disabled={!calculado} className={`inline-flex h-11 items-center gap-2 rounded-lg bg-brand px-4 text-[15.5px] font-semibold text-white transition-colors hover:bg-brand-dark ${calculado ? '' : 'pointer-events-none opacity-40'}`} data-accion="informe-a4">
                        <Printer size={17} aria-hidden /> Abrir el informe ejecutivo (A4)
                      </a>
                      <button type="button" onClick={generarPdf} disabled={!calculado} data-accion="pdf" className="inline-flex h-11 items-center gap-2 rounded-lg border border-line bg-white px-4 text-[15.5px] font-semibold text-ink transition-colors hover:bg-subtle disabled:opacity-40">
                        <Download size={17} aria-hidden /> Descargar resumen en PDF
                      </button>
                    </div>
                    {pdf && (
                      <p role="status" className="mt-2 text-[14px] text-emerald-800" data-pdf-listo>
                        Descargado: {NOMBRE_INFORME} · {pdf.paginas} páginas · {pdf.kb} KB
                      </p>
                    )}
                  </div>
                ) : (
                  <>
                    <div className="mb-1 flex items-center justify-between gap-3 px-1">
                      <p className="flex items-center gap-1.5 text-[13.5px] text-zinc-700">
                        <i className="h-2.5 w-2.5 rounded-sm bg-brand" /> {r.chart.serie}
                      </p>
                      <button type="button" onClick={() => setVerTabla((v) => !v)} className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-line px-2.5 text-[13.5px] font-medium text-ink hover:bg-subtle" data-accion="tabla">
                        {verTabla ? <BarChart3 size={14} aria-hidden /> : <Table2 size={14} aria-hidden />} {verTabla ? 'Ver gráfico' : 'Ver tabla'}
                      </button>
                    </div>
                    {!calculado ? <div className="grid h-[200px] place-items-center text-[14.5px] text-muted">El gráfico aparece cuando el agente termina el cálculo.</div> : verTabla ? <Tabla tabla={r.tabla} /> : visible ? <Grafico chart={r.chart} /> : <div className="h-[270px]" />}
                  </>
                )}
              </div>

              <p className="border-t border-line bg-subtle px-4 py-2 text-[13px] leading-snug text-muted" data-fuentes>
                Fuente: {r.fuentes.join(' · ')}. Cifras ficticias calculadas en esta demostración.
              </p>
            </>
          )}
        </Card>
      </div>
    </div>
  )
}
