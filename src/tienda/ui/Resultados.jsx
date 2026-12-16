import { useMemo, useState } from 'react'
import { Download } from 'lucide-react'
import { miles, pct, usd } from '../calc/finanzas.js'
import { producto } from '../datos/catalogo.js'
import { nombreAudiencia, nombreCompleto } from '../datos/socios.js'
import { NOMBRE_EVENTO, registros } from '../motor/campana.js'
import { indicadores, nombreEtapa } from '../motor/oportunidades.js'
import * as E from '../estado/estado.js'
import { useTienda } from '../estado/TiendaContext.jsx'
import { descargarInforme } from '../pdfs.js'
import { Btn, Etiqueta, Nota, Panel } from './base.jsx'

const EMBUDO = [['enviado', 'Enviados'], ['entregado', 'Entregados'], ['leido', 'Leídos'], ['respondio', 'Respuestas'], ['simulo', 'Simulaciones'], ['autorizo', 'Autorizaciones de contacto'], ['asesor', 'Derivaciones a un asesor']]
const razon = (a, b) => (b ? pct((a / b) * 100, 1) : '—')
const Bloque = ({ titulo, nota, children, className = '', ...rest }) => (
  <section className={`rounded-xl border border-[#DCE3EA] bg-white p-5 ${className}`} {...rest}>
    <h2 className="text-[18px] font-bold text-ink">{titulo}</h2>
    {nota && <Nota className="mt-0.5">{nota}</Nota>}
    <div className="mt-4">{children}</div>
  </section>
)
const Barra = ({ nombre, n, max, detalle, color = 'bg-tn', onClick }) => {
  const T = onClick ? 'button' : 'div'
  return (
    <T {...(onClick ? { type: 'button', onClick } : {})} className={`grid w-full grid-cols-[minmax(110px,190px)_minmax(0,1fr)_auto] items-center gap-3 rounded-md px-1 py-1.5 text-left ${onClick ? 'hover:bg-[#F1F5F9]' : ''}`}>
      <span className="truncate text-[14.5px] text-ink">{nombre}</span>
      <span className="h-3 overflow-hidden rounded-full bg-[#EEF2F5]"><span className={`block h-full rounded-full ${color}`} style={{ width: `${max ? Math.max(n > 0 ? 1.5 : 0, (n / max) * 100) : 0}%` }} /></span>
      <span className="num min-w-[64px] text-right text-[15px] font-bold text-ink">{miles(n)}{detalle && <span className="ml-2 text-[13px] font-medium text-muted">{detalle}</span>}</span>
    </T>
  )
}

function Registros({ evento, ind, onClose, onAbrir }) {
  const { s } = useTienda()
  const total = ind.total[evento]
  const filas = useMemo(() => {
    if (['enviado', 'entregado', 'leido'].includes(evento)) {
      return s.campanas.filter((c) => c.reloj > 0).flatMap((c) => registros(c, evento).slice(0, 60).map((d) => ({ id: null, nombre: nombreCompleto(d.s), detalle: c.nombre })))
    }
    return ind.ops.filter((o) => o.eventos.includes(evento)).slice(0, 150).map((o) => ({ id: o.id, nombre: o.nombre, detalle: `${producto(o.productoId)?.nombre ?? 'Consulta'} · ${nombreEtapa(o.etapa)}` }))
  }, [evento, ind, s.campanas])
  return (
    <Panel titulo={NOMBRE_EVENTO[evento]} subtitulo={`${miles(total)} registros · se muestran ${miles(filas.length)}`} onClose={onClose}>
      <ul className="divide-y divide-[#EEF2F5]" data-registros={evento}>
        {filas.map((f, i) => (
          <li key={i}>
            {f.id ? (
              <button type="button" onClick={() => onAbrir(f.id)} className="flex w-full items-baseline justify-between gap-4 py-2 text-left hover:text-tn">
                <span className="text-[15px] font-semibold">{f.nombre}</span>
                <span className="truncate text-[13.5px] text-muted">{f.detalle}</span>
              </button>
            ) : (
              <span className="flex items-baseline justify-between gap-4 py-2">
                <span className="text-[15px] font-semibold text-ink">{f.nombre}</span>
                <span className="truncate text-[13.5px] text-muted">{f.detalle}</span>
              </span>
            )}
          </li>
        ))}
      </ul>
      <Nota className="mt-4">Socios ficticios generados para la demostración.</Nota>
    </Panel>
  )
}

export default function Resultados() {
  const { s, set } = useTienda()
  const ind = useMemo(() => indicadores(s), [s.campanas, s.convs, s.crm])
  const [evento, setEvento] = useState(null)
  const t = ind.total
  const lanzadas = ind.porCampana.filter((x) => x.c.reloj > 0)
  const maxProducto = Math.max(1, ...ind.porProducto.map((g) => g.respuestas))
  const maxInteres = Math.max(1, ...ind.interes.map((i) => i.n))
  const maxEtapa = Math.max(1, ...ind.porEtapa.map((e) => e.n))
  const kpis = [
    ['enviado', 'Mensajes enviados', `${razon(t.entregado, t.enviado)} entregados`],
    ['leido', 'Mensajes leídos', `${razon(t.leido, t.entregado)} de los entregados`],
    ['respondio', 'Respuestas', `${razon(t.respondio, t.leido)} de los leídos`],
    ['simulo', 'Simulaciones', `${razon(t.simulo, t.respondio)} de las respuestas`],
    ['autorizo', 'Oportunidades', 'Con autorización de contacto'],
    ['asesor', 'Derivaciones a un asesor', `${razon(t.asesor, t.autorizo)} de las oportunidades`],
  ]
  const abrirOpp = (id) => set((x) => E.ir(x, 'oportunidades', { oppId: id }))

  return (
    <div className="mx-auto max-w-[1600px] px-5 py-6 sm:px-8" data-resultados>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[30px] font-extrabold text-tn-deep">Resultados</h1>
          <p className="mt-1 text-[16px] text-muted">{lanzadas.length === 1 ? 'Una campaña simulada' : `${lanzadas.length} campañas simuladas`}. Cada cifra sale de lo que hicieron los socios ficticios; pulse una para ver los registros.</p>
        </div>
        <Btn icono={Download} onClick={() => descargarInforme(ind)} data-informe>Descargar informe ejecutivo</Btn>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6" data-kpis>
        {kpis.map(([e, nombre, nota], i) => (
          <button key={e} type="button" onClick={() => setEvento(e)} data-kpi={e} className={`rounded-xl border bg-white p-4 text-left transition-colors hover:border-tn ${i === 4 ? 'border-ty border-2' : 'border-[#DCE3EA]'}`}>
            <span className="block text-[13.5px] text-muted">{nombre}</span>
            <span className="titulo num mt-1 block text-[32px] font-extrabold leading-none text-tn-deep">{miles(t[e])}</span>
            <span className="mt-1.5 block text-[13px] text-muted">{nota}</span>
          </button>
        ))}
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <Bloque titulo="Embudo comercial" nota="De los mensajes enviados a los casos que recibió un asesor." data-embudo-resultados>
          {EMBUDO.map(([e, nombre], i) => (
            <Barra key={e} nombre={nombre} n={t[e]} max={t.enviado} detalle={i ? razon(t[e], t[EMBUDO[i - 1][0]]) : null} color={i >= 5 ? 'bg-[#0E7A5F]' : i >= 3 ? 'bg-ty' : 'bg-tn'} onClick={() => setEvento(e)} />
          ))}
          <Nota className="mt-2">El porcentaje compara cada paso con el anterior. Bajas de promociones: <span className="num font-semibold text-ink">{miles(t.baja)}</span>, respetadas en futuras campañas.</Nota>
        </Bloque>

        <Bloque titulo="Interés declarado por los socios" nota="Montos que los socios simularon. No son ingresos, utilidades, desembolsos ni créditos aprobados." data-volumen>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="border-l-4 border-tn pl-4">
              <p className="text-[14px] font-semibold text-ink">Financiamiento de interés</p>
              <p className="text-[13px] text-muted">Créditos simulados</p>
              <p className="titulo num mt-1 text-[28px] font-extrabold text-tn-deep">{usd(t.volCredito)}</p>
              <p className="num text-[14px] text-muted">{usd(t.volCreditoAut)} con contacto autorizado</p>
            </div>
            <div className="border-l-4 border-ty pl-4">
              <p className="text-[14px] font-semibold text-ink">Inversión de interés</p>
              <p className="text-[13px] text-muted">Depósitos a plazo fijo simulados</p>
              <p className="titulo num mt-1 text-[28px] font-extrabold text-tn-deep">{usd(t.volInversion)}</p>
              <p className="num text-[14px] text-muted">{usd(t.volInversionAut)} con contacto autorizado</p>
            </div>
          </div>
          <Nota className="mt-4">Se presentan por separado porque un crédito y una inversión no son comparables. Toda solicitud real pasaría por el análisis y la decisión de la Cooperativa.</Nota>
        </Bloque>
      </div>

      <Bloque titulo="Comparación de campañas" className="mt-5" data-comparacion-campanas>
        <div className="overflow-x-auto">
          <table className="num w-full min-w-[860px] text-right text-[14.5px]">
            <thead className="text-[13px] text-muted">
              <tr>{['Campaña', 'Audiencia', 'Leídos', 'Respuestas', 'Tasa de respuesta', 'Simulaciones', 'Oportunidades', 'Asesor'].map((h, i) => <th key={h} className={`px-3 py-2 font-semibold ${i ? '' : 'text-left'}`}>{h}</th>)}</tr>
            </thead>
            <tbody>
              {ind.porCampana.map(({ c, p, r }) => (
                <tr key={c.id} className="border-t border-[#EEF2F5]">
                  <td className="px-3 py-2.5 text-left">
                    <span className="block font-semibold text-ink">{c.nombre}</span>
                    <span className="block text-[13px] text-muted">{p.nombre} · {nombreAudiencia(c.audiencia)}</span>
                  </td>
                  {c.reloj > 0 ? (
                    <>
                      <td className="px-3 py-2.5">{miles(r.audiencia)}</td>
                      <td className="px-3 py-2.5">{miles(r.leido)}</td>
                      <td className="px-3 py-2.5">{miles(r.respondio)}</td>
                      <td className="px-3 py-2.5">{razon(r.respondio, r.leido)}</td>
                      <td className="px-3 py-2.5">{miles(r.simulo)}</td>
                      <td className="px-3 py-2.5 font-bold text-tn">{miles(r.oportunidades)}</td>
                      <td className="px-3 py-2.5">{miles(r.asesor)}</td>
                    </>
                  ) : (
                    <td colSpan={7} className="px-3 py-2.5 text-left"><Etiqueta>{c.estado === 'programada' ? 'Programada, sin enviar' : 'Borrador, sin enviar'}</Etiqueta></td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Bloque>

      <div className="mt-5 grid gap-5 lg:grid-cols-3">
        <Bloque titulo="Por producto" nota="Socios que respondieron, según el producto consultado." data-por-producto>
          {ind.porProducto.slice(0, 8).map((g) => <Barra key={g.p.id} nombre={g.p.nombre} n={g.respuestas} max={maxProducto} detalle={`${miles(g.oportunidades)} oport.`} />)}
        </Bloque>
        <Bloque titulo="Intereses de quienes respondieron" nota="Interés que cada socio declaró a la Cooperativa." data-por-interes>
          {ind.interes.map((i) => <Barra key={i.id} nombre={i.nombre} n={i.n} max={maxInteres} color="bg-ty" />)}
        </Bloque>
        <Bloque titulo="Oportunidades por etapa" data-por-etapa>
          {ind.porEtapa.map((e) => <Barra key={e.id} nombre={e.nombre} n={e.n} max={maxEtapa} color={e.id === 'sin-interes' ? 'bg-tr' : 'bg-tn'} onClick={() => set((x) => E.ir(x, 'oportunidades', { crmVista: 'embudo' }))} />)}
        </Bloque>
      </div>
      <Nota className="mt-5">Demostración con datos simulados: no se envió ningún mensaje real ni se contactó a ninguna persona. Las tasas usadas son referenciales.</Nota>

      {evento && <Registros evento={evento} ind={ind} onClose={() => setEvento(null)} onAbrir={abrirOpp} />}
    </div>
  )
}
