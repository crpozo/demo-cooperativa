import { useEffect, useState } from 'react'
import { AlertTriangle, Check, CircleDot, FileSearch, FileText, MessageCircle, Paperclip, RotateCcw, Search, UserCheck, X } from 'lucide-react'
import { Bar, BarChart, CartesianGrid, ReferenceLine, ResponsiveContainer, XAxis, YAxis } from 'recharts'
import CreditDoc from './CreditDocs.jsx'
import { AGENTES } from '../agent/orquesta.js'
import { CAMPOS, CHAT, CORE, DATOS_SOLICITUD, DEUDA, DOCUMENTOS, ETAPAS, HALLAZGOS, INDICADOR, INGRESOS, INGRESO_DECLARADO, INGRESO_OBSERVADO, MOVIMIENTOS, REQUISITOS, SALDO_FINAL, SALDO_INICIAL, SOLICITUD, TOPE_CUOTA } from '../data/credit.js'
import { cuotaMensual, fmtUSD } from '../lib/format.js'

const campo = (id) => CAMPOS.find((c) => c.id === id)
const foco = (agent, id, extra = 'border-brand') => (agent.on(id) ? `agent-focus ${extra}` : '')
const titulo = 'text-[12px] font-semibold uppercase tracking-[0.06em] text-muted'
export const CUOTA = cuotaMensual(SOLICITUD.monto, SOLICITUD.tasa, SOLICITUD.plazo)

export function pendientes(eleccion) {
  return eleccion ? HALLAZGOS.map((h) => h.pendiente[eleccion]) : []
}

/* ───────────── Escena 1 · La solicitud ───────────── */

export function FichaSolicitud({ vistos, agent }) {
  return (
    <section data-zona="Ficha de la solicitud" className="min-w-0 rounded-xl border border-line bg-white">
      <header className="border-b border-line px-5 py-3.5">
        <p className={titulo}>Agente de atención</p>
        <h2 className="mt-0.5 text-[19px] font-semibold text-ink">Lo que Carlos está pidiendo</h2>
      </header>
      <dl className="divide-y divide-line">
        {DATOS_SOLICITUD.map((d, i) => {
          const visto = i < vistos
          return (
            <div key={d.id} data-agent={`dato-${d.id}`} className={`grid grid-cols-[minmax(0,180px)_minmax(0,1fr)] items-baseline gap-4 px-5 py-3.5 transition-colors duration-300 ${foco(agent, `dato-${d.id}`, '!rounded-none')}`}>
              <dt className="text-[15px] text-muted">{d.label}</dt>
              <dd className="min-w-0">
                {visto ? (
                  <span className="animate-rise block">
                    <span className="num block text-[19px] font-semibold leading-snug text-ink">{d.valor}</span>
                    {d.nota && <span className="mt-0.5 block text-[14px] leading-snug text-muted">{d.nota}</span>}
                  </span>
                ) : (
                  <span className="block h-[10px] w-28 rounded-full bg-zinc-100" aria-label="Aún sin identificar" />
                )}
              </dd>
            </div>
          )
        })}
      </dl>
      <p className="border-t border-line px-5 py-3 text-[14px] leading-snug text-muted">El agente toma estos datos de la conversación. No pide a Carlos que llene un formulario.</p>
    </section>
  )
}

/* ───────────── Escena 3 · Inconsistencias ───────────── */

function Evidencia({ id, e, agent }) {
  return (
    <div data-agent={id} className={`min-w-0 rounded-lg border border-line bg-subtle p-3 ${foco(agent, id)}`}>
      <p className={titulo}>{e.fuente}</p>
      <div className="mt-2">
        {e.doc ? (
          <div className="pointer-events-none mx-auto max-w-[300px]">
            <CreditDoc doc={e.doc} ctx={{ campo, requisitos: REQUISITOS, shown: (c) => c === e.campo }} />
          </div>
        ) : (
          <p className="rounded-lg rounded-tl-none bg-[#D9FDD3] px-3 py-2.5 text-[15px] leading-snug text-zinc-800">«{e.cita}»</p>
        )}
      </div>
      <p className="num mt-2.5 text-[17px] font-semibold leading-snug text-ink">{e.valor}</p>
    </div>
  )
}

export function Hallazgo({ h, visto, eleccion, resuelto, agent }) {
  return (
    <article className={`min-w-0 rounded-xl border bg-white transition-colors duration-500 ${visto ? 'border-amber-400' : 'border-line'}`} data-hallazgo={h.id}>
      <header className="flex items-center gap-2 border-b border-line px-4 py-3">
        {visto ? <AlertTriangle size={17} className="shrink-0 text-amber-600" aria-hidden /> : <CircleDot size={17} className="shrink-0 text-zinc-300" aria-hidden />}
        <h3 className="text-[17px] font-semibold text-ink">{visto ? h.titulo : 'Comparando…'}</h3>
      </header>
      <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 p-3">
        <Evidencia id={`ev-${h.id}-a`} e={h.a} agent={agent} />
        <span className={`grid h-8 w-8 place-items-center rounded-full text-[16px] font-bold transition-colors duration-500 ${visto ? 'bg-amber-500 text-white' : 'bg-zinc-100 text-zinc-300'}`} aria-label={visto ? 'No coincide' : 'Sin comparar'}>
          ≠
        </span>
        <Evidencia id={`ev-${h.id}-b`} e={h.b} agent={agent} />
      </div>
      {resuelto && eleccion && (
        <footer className="animate-rise space-y-1.5 border-t border-line px-4 py-3 text-[15px] leading-snug">
          {eleccion === 'whatsapp' ? (
            <p className="flex items-start gap-2 text-zinc-700">
              <MessageCircle size={16} className="mt-0.5 shrink-0 text-emerald-600" aria-hidden />
              <span>
                <span className="font-semibold text-ink">Explicación recibida.</span> {h.explicacion}
              </span>
            </p>
          ) : (
            <p className="flex items-start gap-2 text-zinc-700">
              <UserCheck size={16} className="mt-0.5 shrink-0 text-brand" aria-hidden />
              <span className="font-semibold text-ink">Enviado a revisión del asesor, sin consultar al socio.</span>
            </p>
          )}
          <p className="flex items-start gap-2 text-amber-900">
            <AlertTriangle size={16} className="mt-0.5 shrink-0 text-amber-600" aria-hidden />
            <span>
              <span className="font-semibold">Sigue pendiente:</span> {h.pendiente[eleccion]}
            </span>
          </p>
        </footer>
      )}
    </article>
  )
}

/* ───────────── Escena 4 · Análisis financiero ───────────── */

export function Analisis({ paso, eleccion, animar, agent }) {
  const { meses, lineas, calculo, indicador, deuda } = paso
  const datos = MOVIMIENTOS.map((m, i) => (i < meses ? m : { mes: m.mes, depositos: 0, retiros: 0 }))
  const saldoFinal = SALDO_FINAL
  const diferencia = INGRESO_DECLARADO - INGRESO_OBSERVADO
  const filas = [
    { k: 'Monto y plazo', v: `${fmtUSD(SOLICITUD.monto)} a ${SOLICITUD.plazo} meses`, nota: 'De la conversación con Carlos' },
    { k: 'Tasa de referencia', v: `${SOLICITUD.tasa}% anual`, nota: 'Valor ilustrativo de la demostración' },
    { k: 'Cuota fija estimada', v: fmtUSD(CUOTA, true), nota: 'Cuotas iguales cada mes' },
    { k: 'Cuota frente a los depósitos', v: `${((CUOTA / INGRESO_OBSERVADO) * 100).toFixed(1)}%`, nota: `Cálculo ilustrativo. Con el ingreso declarado, sin verificar, sería ${((CUOTA / INGRESO_DECLARADO) * 100).toFixed(1)}%. Referencia usada aquí: hasta ${TOPE_CUOTA}%` },
  ]
  const pct = ((INDICADOR.valor - INDICADOR.min) / (INDICADOR.max - INDICADOR.min)) * 100
  return (
    <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
      <section data-zona="Movimientos de la cuenta" data-agent="grafico" className={`min-w-0 rounded-xl border border-line bg-white ${foco(agent, 'grafico')}`}>
        <header className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-line px-5 py-3.5">
          <h2 className="text-[18px] font-semibold text-ink">Seis meses de movimientos</h2>
          <p className="num text-[14px] text-muted">Cuenta de ahorros ••2231 · junio a noviembre de 2026</p>
        </header>
        <div className="px-3 pt-4">
          <div className="h-[230px]" role="img" aria-label="Depósitos y retiros mensuales de la cuenta, de junio a noviembre de 2026">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={datos} margin={{ top: 14, right: 124, left: 0, bottom: 0 }} barGap={3}>
                <CartesianGrid vertical={false} stroke="#EEF1F4" />
                <XAxis dataKey="mes" tickLine={false} axisLine={{ stroke: '#DFE4EA' }} tick={{ fontSize: 13, fill: '#5B6B79' }} />
                <YAxis domain={[0, 1400]} ticks={[0, 400, 800, 1200]} tickLine={false} axisLine={false} width={52} tick={{ fontSize: 13, fill: '#5B6B79' }} tickFormatter={(v) => `$${v}`} />
                <Bar dataKey="depositos" name="Depósitos" fill="#0c5795" radius={[3, 3, 0, 0]} isAnimationActive={animar} animationDuration={500} />
                <Bar dataKey="retiros" name="Retiros" fill="#A9BCCD" radius={[3, 3, 0, 0]} isAnimationActive={animar} animationDuration={500} />
                {lineas && <ReferenceLine y={INGRESO_DECLARADO} stroke="#b98509" strokeDasharray="5 4" strokeWidth={1.5} label={{ value: 'Declaró $1,200', position: 'right', fontSize: 12.5, fill: '#8a6406' }} />}
                {lineas && <ReferenceLine y={INGRESO_OBSERVADO} stroke="#0a2f4e" strokeWidth={1.5} label={{ value: 'Deposita $1,085', position: 'right', fontSize: 12.5, fill: '#0a2f4e' }} />}
              </BarChart>
            </ResponsiveContainer>
          </div>
          <p className="flex flex-wrap items-center gap-x-4 gap-y-1 px-2 pb-3 pt-1 text-[13.5px] text-muted">
            <span className="flex items-center gap-1.5">
              <i className="h-2.5 w-2.5 rounded-sm bg-brand" /> Depósitos
            </span>
            <span className="flex items-center gap-1.5">
              <i className="h-2.5 w-2.5 rounded-sm bg-[#A9BCCD]" /> Retiros
            </span>
            <span className="num ml-auto">
              Saldo: de {fmtUSD(SALDO_INICIAL)} a {fmtUSD(saldoFinal)}
            </span>
          </p>
        </div>
        <div className={`border-t border-line px-5 py-3.5 text-[15.5px] leading-snug text-zinc-700 transition-opacity duration-500 ${lineas ? '' : 'opacity-0'}`}>
          <p>
            Carlos declaró que gana <span className="num font-semibold text-ink">{fmtUSD(INGRESO_DECLARADO)}</span> al mes. En su cuenta entran <span className="num font-semibold text-ink">{fmtUSD(INGRESO_OBSERVADO)}</span> en promedio:{' '}
            <span className="num font-semibold text-ink">{fmtUSD(diferencia)}</span> menos.
          </p>
          <p className="mt-1.5 text-muted">
            {eleccion === 'whatsapp'
              ? 'Él explica que parte de sus ventas son en efectivo. Mientras no haya sustento, el análisis usa lo que sí se puede comprobar: los depósitos.'
              : 'No se pidió aclaración al socio. El análisis usa lo que sí se puede comprobar: los depósitos.'}
          </p>
          <dl className="mt-3 grid grid-cols-2 gap-2 xl:grid-cols-4" data-ingresos>
            {[
              ['declarado', INGRESOS.declarado.etiqueta, fmtUSD(INGRESOS.declarado.valor), INGRESOS.declarado.fuente],
              ['observado', INGRESOS.observado.etiqueta, fmtUSD(INGRESOS.observado.valor), INGRESOS.observado.fuente],
              ['verificado', INGRESOS.verificado.etiqueta, 'Pendiente', INGRESOS.verificado.fuente],
              ['capacidad', INGRESOS.capacidad.etiqueta, `${INGRESOS.capacidad.relacion.toFixed(1)}%`, INGRESOS.capacidad.fuente],
            ].map(([id, k, v, fuente]) => (
              <div key={id} data-ingreso={id} className={`rounded-lg border px-3 py-2 ${id === 'verificado' ? 'border-amber-200 bg-amber-50/60' : 'border-line bg-subtle/60'}`}>
                <dt className="text-[12.5px] font-medium leading-tight text-muted">{k}</dt>
                <dd className={`num mt-0.5 text-[17px] font-semibold leading-tight ${id === 'verificado' ? 'text-amber-800' : 'text-ink'}`}>{v}</dd>
                <dd className="mt-0.5 text-[12px] leading-snug text-muted">{fuente}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <div className="min-w-0 space-y-4">
        <section data-zona="Cálculo de la cuota" data-agent="calculo" className={`rounded-xl border border-line bg-white ${foco(agent, 'calculo')}`}>
          <header className="border-b border-line px-5 py-3">
            <h2 className="text-[18px] font-semibold text-ink">Cálculo de la cuota</h2>
          </header>
          <dl className="divide-y divide-line">
            {filas.map((f, i) => (
              <div key={f.k} className={`grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-4 px-5 py-2.5 transition-opacity duration-300 ${i < calculo ? '' : 'opacity-25'}`}>
                <dt className="text-[15px] text-zinc-700">
                  {f.k}
                  <span className="block text-[13px] leading-snug text-muted">{f.nota}</span>
                </dt>
                <dd className="num text-[18px] font-semibold text-ink">{i < calculo ? f.v : '—'}</dd>
              </div>
            ))}
          </dl>
          <p className="border-t border-line px-5 py-2.5 text-[13.5px] leading-snug text-muted">Supuestos: no incluye otras deudas ni gastos del hogar, y no se consultó un buró real.</p>
        </section>

        <section data-zona="Indicador ilustrativo" data-agent="indicador" className={`rounded-xl border border-line bg-white px-5 py-4 ${foco(agent, 'indicador')}`}>
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="text-[18px] font-semibold text-ink">Indicador ilustrativo</h2>
            <p className={`num text-[24px] font-semibold leading-none ${indicador ? 'text-ink' : 'text-zinc-300'}`}>{indicador ? INDICADOR.valor : '—'}</p>
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-zinc-100">
            <div className="h-full rounded-full bg-brand transition-[width] duration-700 ease-out" style={{ width: indicador ? `${pct}%` : 0 }} />
          </div>
          <p className="num mt-1 flex justify-between text-[12.5px] text-muted">
            <span>{INDICADOR.min}</span>
            <span>{INDICADOR.max}</span>
          </p>
          {indicador && (
            <ul className="animate-rise mt-2 space-y-1 text-[14.5px] leading-snug text-zinc-700">
              {INDICADOR.factores.map((f) => (
                <li key={f.texto} className="flex gap-2">
                  <span className={`num w-3 shrink-0 font-bold ${f.signo === '+' ? 'text-emerald-600' : 'text-amber-600'}`}>{f.signo}</span>
                  {f.texto}
                </li>
              ))}
            </ul>
          )}
          <p className="mt-2.5 rounded-lg bg-subtle px-3 py-2 text-[13.5px] leading-snug text-muted">Ejemplo de cómo se explicaría un indicador. No es un modelo validado ni una decisión: el agente no aprueba ni rechaza créditos.</p>
        </section>
      </div>

      <DetalleDeuda paso={deuda} agent={agent} />
    </div>
  )
}

/** Cuánto pagaría Carlos: desglose del crédito, plan de pagos y la simulación que recibe por WhatsApp. */
function DetalleDeuda({ paso, agent }) {
  const [completo, setCompleto] = useState(false)
  const visto = paso >= 1
  const filas = completo ? DEUDA.tabla : [...DEUDA.tabla.slice(0, 3), null, DEUDA.tabla.at(-1)]
  const resumen = [
    { k: 'Precio del vehículo', v: fmtUSD(DEUDA.precio), nota: DEUDA.vehiculo },
    { k: 'Entrada', v: `− ${fmtUSD(DEUDA.entrada)}`, nota: 'La paga Carlos al concesionario' },
    { k: 'Monto a financiar', v: fmtUSD(DEUDA.monto), nota: `${DEUDA.plazo} meses · tasa de referencia ${DEUDA.tasa}% anual` },
    { k: 'Intereses en todo el plazo', v: fmtUSD(DEUDA.intereses, true), nota: 'Suma de los intereses de las cuotas' },
    { k: 'Total a pagar a la Cooperativa', v: fmtUSD(DEUDA.totalPagar, true), nota: `${DEUDA.plazo} cuotas`, fuerte: true },
    { k: 'Costo total del vehículo', v: fmtUSD(DEUDA.costoTotal, true), nota: 'Entrada más todas las cuotas' },
  ]
  return (
    <section data-zona="Detalle de la deuda" data-agent="deuda" className={`min-w-0 rounded-xl border border-line bg-white lg:col-span-2 ${foco(agent, 'deuda')}`}>
      <header className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-line px-5 py-3.5">
        <h2 className="text-[18px] font-semibold text-ink">Detalle de la deuda</h2>
        <p className="text-[14px] text-muted">Simulación referencial · no incluye seguros ni matrícula</p>
      </header>
      <div className={`grid gap-x-6 gap-y-4 p-5 transition-opacity duration-500 lg:grid-cols-[minmax(0,260px)_minmax(0,1fr)_minmax(0,1.1fr)] ${visto ? '' : 'opacity-25'}`}>
        <div className="rounded-xl bg-brand-tint px-4 py-4">
          <p className={titulo}>Carlos pagaría cada mes</p>
          <p className="num mt-1 text-[34px] font-semibold leading-none text-brand">{visto ? fmtUSD(DEUDA.cuota, true) : '—'}</p>
          <p className="mt-1.5 text-[14px] leading-snug text-zinc-700">
            Cuota fija durante <span className="num font-semibold">{DEUDA.plazo}</span> meses. Equivale al <span className="num font-semibold">{((DEUDA.cuota / INGRESO_OBSERVADO) * 100).toFixed(1)}%</span> de sus depósitos promedio.
          </p>
          {paso >= 2 && (
            <div className="animate-rise mt-3 border-t border-brand/15 pt-3" data-deuda-enviada>
              <p className="flex items-center gap-1.5 text-[13.5px] font-semibold text-emerald-800">
                <MessageCircle size={15} aria-hidden /> Enviado a Carlos por WhatsApp
              </p>
              <p className="mt-1.5 rounded-lg rounded-tl-none bg-white px-3 py-2 text-[13px] leading-snug text-zinc-700">{CHAT.detalle.text}</p>
            </div>
          )}
        </div>

        <dl className="divide-y divide-line self-start">
          {resumen.map((f) => (
            <div key={f.k} className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-4 py-2 first:pt-0">
              <dt className={`text-[15px] ${f.fuerte ? 'font-semibold text-ink' : 'text-zinc-700'}`}>
                {f.k}
                <span className="block text-[13px] font-normal leading-snug text-muted">{f.nota}</span>
              </dt>
              <dd className={`num text-right font-semibold text-ink ${f.fuerte ? 'text-[20px]' : 'text-[17px]'}`}>{visto ? f.v : '—'}</dd>
            </div>
          ))}
        </dl>

        <div className="min-w-0">
          <div className="flex items-center justify-between gap-3">
            <p className={titulo}>Plan de pagos</p>
            <button type="button" onClick={() => setCompleto((c) => !c)} disabled={!visto} className="text-[13.5px] font-medium text-brand hover:underline disabled:opacity-40">
              {completo ? 'Ver resumen' : `Ver las ${DEUDA.plazo} cuotas`}
            </button>
          </div>
          <div className={`mt-1.5 overflow-auto rounded-lg border border-line ${completo ? 'max-h-[300px]' : ''}`}>
            <table className="w-full text-[14px]">
              <thead className="sticky top-0 bg-subtle text-[12px] uppercase tracking-[0.05em] text-muted">
                <tr>
                  <th className="px-3 py-1.5 text-left font-semibold">Cuota</th>
                  <th className="px-3 py-1.5 text-right font-semibold">Pago</th>
                  <th className="px-3 py-1.5 text-right font-semibold">Interés</th>
                  <th className="px-3 py-1.5 text-right font-semibold">Capital</th>
                  <th className="px-3 py-1.5 text-right font-semibold">Saldo</th>
                </tr>
              </thead>
              <tbody className="num divide-y divide-line">
                {filas.map((f, i) =>
                  f ? (
                    <tr key={f.n}>
                      <td className="px-3 py-1.5 text-left text-muted">{f.n}</td>
                      <td className="px-3 py-1.5 text-right font-medium text-ink">{visto ? fmtUSD(f.cuota, true) : '—'}</td>
                      <td className="px-3 py-1.5 text-right text-zinc-700">{visto ? fmtUSD(f.interes, true) : '—'}</td>
                      <td className="px-3 py-1.5 text-right text-zinc-700">{visto ? fmtUSD(f.capital, true) : '—'}</td>
                      <td className="px-3 py-1.5 text-right text-zinc-700">{visto ? fmtUSD(f.saldo, true) : '—'}</td>
                    </tr>
                  ) : (
                    <tr key={`salto-${i}`}>
                      <td colSpan={5} className="px-3 py-1 text-center text-[12.5px] text-muted">
                        … cuotas 4 a {DEUDA.plazo - 1} …
                      </td>
                    </tr>
                  ),
                )}
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-[13px] leading-snug text-muted">Al inicio la cuota paga más interés; al final, casi todo es capital. La última cuota ajusta el redondeo.</p>
        </div>
      </div>
    </section>
  )
}

/* ───────────── Escena 5 · Sistema de la Cooperativa (simulado) ───────────── */

const celda = 'h-8 w-full border border-[#9aa7b4] bg-white px-2 text-[14px] leading-8 text-[#101820] num truncate'
const etiqueta = 'mb-0.5 block text-[12.5px] font-medium text-[#33404d]'

export function SistemaCentral({ core, agent }) {
  const { pantalla, busqueda, resultados, registros, campos, adjuntos, obs, estado } = core
  const paso = ['buscar', 'perfil', 'solicitud'].indexOf(pantalla)
  return (
    <section data-zona="Sistema de la Cooperativa" className="min-w-0 overflow-hidden rounded-lg border border-[#6b7a89] bg-[#e7ebef] text-[#101820]">
      <div className="flex items-center justify-between gap-3 bg-[#1f3a5c] px-3 py-1.5 text-white">
        <p className="truncate text-[13.5px] font-semibold">Sistema Central · Módulo de Crédito</p>
        <p className="shrink-0 text-[12px] text-white/70">Entorno simulado para la demostración</p>
      </div>
      <div className="flex flex-wrap items-center gap-x-4 border-b border-[#aab4be] bg-[#d5dbe1] px-3 py-1 text-[13px] text-[#33404d]">
        {['Archivo', 'Socios', 'Crédito', 'Cartera', 'Reportes', 'Ayuda'].map((m) => (
          <span key={m} className={m === (paso === 0 ? 'Socios' : 'Crédito') ? 'font-semibold text-[#101820] underline' : ''}>
            {m}
          </span>
        ))}
      </div>
      <ol className="flex flex-wrap items-center gap-x-1.5 border-b border-[#aab4be] bg-[#eef1f4] px-3 py-1.5 text-[13px]" aria-label="Pantalla actual">
        {['Búsqueda de socios', 'Perfil del socio', `Solicitud ${SOLICITUD.id}`].map((p, i) => (
          <li key={p} className={`flex items-center gap-1.5 ${i === paso ? 'font-semibold text-[#101820]' : i < paso ? 'text-[#33404d]' : 'text-[#9aa7b4]'}`}>
            {i > 0 && <span aria-hidden>›</span>}
            {p}
          </li>
        ))}
      </ol>

      <div key={pantalla} className="animate-rise min-h-[330px] p-3">
        {pantalla === 'buscar' && (
          <div>
            <div className="flex flex-wrap items-end gap-2">
              <label className="min-w-0 flex-1 basis-[240px]">
                <span className={etiqueta}>Cédula o apellidos del socio</span>
                <span data-agent="core-buscar" className={`${celda} block ${foco(agent, 'core-buscar', '!rounded-none border-brand')} ${agent.on('core-buscar') && busqueda ? 'caret' : ''}`}>
                  {busqueda}
                </span>
              </label>
              <span data-agent="core-btn-buscar" className={`inline-flex h-8 items-center gap-1.5 border border-[#6b7a89] bg-[#d5dbe1] px-3 text-[13.5px] font-medium ${foco(agent, 'core-btn-buscar', '!rounded-none')}`}>
                <Search size={13} aria-hidden /> Buscar (F3)
              </span>
            </div>
            <table className="mt-3 w-full border border-[#9aa7b4] bg-white text-left text-[13.5px]">
              <thead className="bg-[#d5dbe1] text-[12.5px] text-[#33404d]">
                <tr>
                  {['N.º socio', 'Apellidos y nombres', 'Cédula', 'Agencia', 'Estado'].map((h) => (
                    <th key={h} className="border-b border-[#9aa7b4] px-2 py-1 font-semibold">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {resultados ? (
                  <tr data-agent="core-fila" className={`animate-rise num ${agent.on('core-fila') ? 'bg-[#cfe0f1]' : ''}`}>
                    <td className="px-2 py-1.5">{SOLICITUD.numeroSocio}</td>
                    <td className="px-2 py-1.5">MENDOZA CHILUISA CARLOS ANDRÉS</td>
                    <td className="px-2 py-1.5">{campo('cedula').valor}</td>
                    <td className="px-2 py-1.5">Matriz</td>
                    <td className="px-2 py-1.5">Activo</td>
                  </tr>
                ) : (
                  <tr>
                    <td colSpan={5} className="px-2 py-6 text-center text-[#9aa7b4]">
                      Sin resultados. Ingrese un criterio de búsqueda.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {pantalla === 'perfil' && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-x-3 gap-y-2 border border-[#9aa7b4] bg-[#f4f6f8] p-2.5 sm:grid-cols-4">
              {[
                ['Socio', `${SOLICITUD.numeroSocio} · MENDOZA CHILUISA CARLOS ANDRÉS`, 'col-span-2'],
                ['Cédula', campo('cedula').valor],
                ['Socio desde', '12/03/2019'],
                ['Domicilio registrado', campo('direccion').valor, 'col-span-2'],
                ['Actividad', 'Comercio · papelería'],
                ['Agencia', 'Matriz'],
              ].map(([k, v, c = '']) => (
                <div key={k} className={c}>
                  <span className={etiqueta}>{k}</span>
                  <span className={`${celda} block bg-[#eef1f4]`}>{v}</span>
                </div>
              ))}
            </div>
            <div data-agent="core-registros" className={foco(agent, 'core-registros', '!rounded-none')}>
              <p className="mb-1 text-[13px] font-semibold text-[#33404d]">Registros existentes</p>
              <table className="w-full border border-[#9aa7b4] bg-white text-left text-[13.5px]">
                <tbody>
                  {CORE.registros.map((r, i) => (
                    <tr key={r.id} className={`border-b border-[#d5dbe1] transition-opacity duration-300 last:border-0 ${i < registros ? '' : 'opacity-30'}`}>
                      <td className="w-6 px-2 py-1.5">{i < registros && <Check size={13} strokeWidth={3} className="text-emerald-700" aria-label="Revisado" />}</td>
                      <td className="px-1 py-1.5 font-medium">{r.tipo}</td>
                      <td className="num px-2 py-1.5 text-[#33404d]">{r.detalle}</td>
                      <td className="px-2 py-1.5 text-[#33404d]">{r.estado}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <span data-agent="core-nueva" className={`inline-flex h-8 items-center border border-[#6b7a89] bg-[#d5dbe1] px-3 text-[13.5px] font-medium ${foco(agent, 'core-nueva', '!rounded-none')}`}>
              Nueva solicitud de crédito (F6)
            </span>
          </div>
        )}

        {pantalla === 'solicitud' && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-x-3 gap-y-2">
              {CORE.campos.map((f) => (
                <div key={f.id} className={f.ancho === 2 ? 'col-span-2' : ''}>
                  <span className={etiqueta}>{f.label}</span>
                  <span data-agent={`core-${f.id}`} className={`${celda} block ${foco(agent, `core-${f.id}`, '!rounded-none border-brand')}`}>
                    {campos[f.id] ?? ''}
                  </span>
                </div>
              ))}
            </div>
            <div className="grid gap-3 md:grid-cols-[minmax(0,220px)_minmax(0,1fr)]">
              <div data-agent="core-adjuntos" className={foco(agent, 'core-adjuntos', '!rounded-none')}>
                <span className={etiqueta}>Documentos adjuntos ({adjuntos} de {CORE.adjuntos.length})</span>
                <ul className="min-h-[84px] border border-[#9aa7b4] bg-white p-1.5 text-[13px]">
                  {CORE.adjuntos.slice(0, adjuntos).map((d) => (
                    <li key={d} className="animate-rise flex items-center gap-1.5 py-0.5">
                      <Paperclip size={12} className="shrink-0 text-[#33404d]" aria-hidden />
                      <span className="truncate">{d}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <span className={etiqueta}>Observaciones para el asesor</span>
                <p data-agent="core-obs" className={`min-h-[84px] border border-[#9aa7b4] bg-white px-2 py-1.5 text-[13.5px] leading-snug ${foco(agent, 'core-obs', '!rounded-none border-brand')}`}>
                  {obs}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <span data-agent="core-enviar" className={`inline-flex h-8 items-center border border-[#6b7a89] bg-[#d5dbe1] px-3 text-[13.5px] font-medium ${foco(agent, 'core-enviar', '!rounded-none')}`}>
                Enviar a revisión (F9)
              </span>
              {estado && (
                <p className="animate-rise flex items-center gap-1.5 text-[14px] font-semibold text-emerald-800">
                  <Check size={15} strokeWidth={3} aria-hidden /> Estado: EN REVISIÓN DEL ASESOR · sin decisión de crédito
                </p>
              )}
            </div>
          </div>
        )}
      </div>
      <p className="flex flex-wrap gap-x-5 border-t border-[#aab4be] bg-[#d5dbe1] px-3 py-1 text-[12px] text-[#33404d]">
        <span>Usuario: AGENTE.OPERACIONES</span>
        <span>Agencia: Matriz</span>
        <span className="ml-auto">Los cambios no se guardan en ningún sistema real</span>
      </p>
    </section>
  )
}

/* ───────────── Escena 6 · Resultado ───────────── */

export const duracionTexto = (ms) => {
  const s = Math.max(0, Math.round(ms / 1000))
  return s < 60 ? `${s} s` : `${Math.floor(s / 60)} min ${String(s % 60).padStart(2, '0')} s`
}

const ACCIONES_ASESOR = [
  { id: 'revision', label: 'Tomar el caso para revisión', icon: UserCheck, hecho: 'El asesor tomó el caso. Revisará los pendientes y la decisión de crédito seguirá el proceso habitual de la Cooperativa.' },
  { id: 'informacion', label: 'Solicitar más información', icon: MessageCircle, hecho: 'Se avisó a Carlos por WhatsApp de los documentos pendientes. El caso queda en espera de su respuesta.' },
  { id: 'correcciones', label: 'Devolver para correcciones', icon: RotateCcw, hecho: 'El caso volvió al agente para corregirlo. Nada cambió en el expediente hasta que el asesor lo vuelva a recibir.' },
]

export function Resultado({ cifras, vistos, eleccion, auditoria, inicio, oficial, puedeDecidir, onOficial, onEscena, agent }) {
  const [filtro, setFiltro] = useState(0)
  const lista = pendientes(eleccion)
  const filas = filtro ? auditoria.filter((a) => a.escena === filtro) : auditoria
  const elegida = ACCIONES_ASESOR.find((a) => a.id === oficial)
  return (
    <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
      <div className="min-w-0 space-y-4">
        <section data-zona="Resumen del caso" data-agent="resumen" className={`rounded-xl border border-line bg-white ${foco(agent, 'resumen')}`}>
          <header className="border-b border-line px-5 py-3.5">
            <h2 className="text-[19px] font-semibold text-ink">Resumen para el asesor</h2>
            <p className="mt-0.5 text-[14.5px] text-muted">
              {SOLICITUD.socio} · {fmtUSD(SOLICITUD.monto)} a {SOLICITUD.plazo} meses · {SOLICITUD.id}
            </p>
          </header>
          <dl className="grid grid-cols-2 gap-px bg-line sm:grid-cols-4">
            {cifras.map((c, i) => (
              <div key={c.k} className={`bg-white px-4 py-3.5 transition-opacity duration-300 ${i < vistos ? '' : 'opacity-20'} ${c.ancho ? 'col-span-2' : ''}`} data-cifra={c.id}>
                <dd className={`num text-[26px] font-semibold leading-none ${c.alerta && c.v !== 0 ? 'text-amber-700' : 'text-ink'}`}>{i < vistos ? c.v : '—'}</dd>
                <dt className="mt-1.5 text-[14px] leading-snug text-muted">{c.k}</dt>
              </div>
            ))}
          </dl>
          {lista.length > 0 && (
            <div className="border-t border-line px-5 py-3.5">
              <p className={titulo}>Requisitos pendientes</p>
              <ul className="mt-1.5 space-y-1.5 text-[15.5px] leading-snug text-zinc-800">
                {lista.map((p) => (
                  <li key={p} className="flex gap-2">
                    <AlertTriangle size={15} className="mt-0.5 shrink-0 text-amber-600" aria-hidden />
                    {p}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>

        <section className="rounded-xl border border-line bg-white px-5 py-4" data-decision-asesor>
          <h2 className="text-[18px] font-semibold text-ink">Decisión del asesor</h2>
          <p className="mt-1 text-[15px] leading-snug text-muted">El agente preparó la solicitud. Aprobar o negar el crédito le corresponde al asesor y al comité, fuera de esta demostración.</p>
          {elegida ? (
            <p className="animate-rise mt-3 flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-[15.5px] leading-snug text-emerald-900" role="status">
              <Check size={17} strokeWidth={2.5} className="mt-0.5 shrink-0" aria-hidden />
              <span>
                <span className="font-semibold">{elegida.label}.</span> {elegida.hecho}
              </span>
            </p>
          ) : (
            <div className="mt-3 flex flex-wrap gap-2">
              {ACCIONES_ASESOR.map((a, i) => (
                <button
                  key={a.id}
                  type="button"
                  disabled={!puedeDecidir}
                  onClick={() => onOficial(a.id)}
                  className={`inline-flex h-10 items-center gap-2 rounded-lg px-3.5 text-[15px] font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${i === 0 ? 'bg-brand text-white hover:bg-brand-dark' : 'border border-line bg-white text-ink hover:bg-subtle'}`}
                >
                  <a.icon size={16} aria-hidden /> {a.label}
                </button>
              ))}
            </div>
          )}
        </section>
      </div>

      <section className="min-w-0 rounded-xl border border-line bg-white" data-auditoria>
        <header className="border-b border-line px-5 py-3.5">
          <h2 className="text-[18px] font-semibold text-ink">Registro de acciones</h2>
          <p className="mt-0.5 text-[14px] text-muted">Cada paso queda anotado con su hora y su responsable. Pulse uno para volver a esa escena.</p>
          <div className="mt-2.5 flex flex-wrap gap-1" role="group" aria-label="Filtrar por escena">
            {['Todas', ...ETAPAS].map((e, i) => (
              <button key={e} type="button" onClick={() => setFiltro(i)} aria-pressed={filtro === i} className={`h-7 rounded-md px-2 text-[13px] font-medium transition-colors ${filtro === i ? 'bg-brand text-white' : 'bg-subtle text-muted hover:text-ink'}`}>
                {i ? i : e}
              </button>
            ))}
          </div>
        </header>
        <ol className="max-h-[420px] divide-y divide-line overflow-y-auto">
          {filas.map((a, i) => (
            <li key={i}>
              <button type="button" onClick={() => onEscena(a.escena)} className="grid w-full grid-cols-[62px_minmax(0,1fr)] gap-x-3 px-5 py-2.5 text-left transition-colors hover:bg-subtle">
                <span className="num text-[13px] leading-[22px] text-muted">+{duracionTexto(a.t - inicio)}</span>
                <span className="min-w-0">
                  <span className="block text-[15px] leading-snug text-ink">{a.texto}</span>
                  <span className="block text-[13px] text-muted">
                    {AGENTES[a.agente]?.nombre ?? 'Asesor de crédito'} · {ETAPAS[a.escena - 1]}
                  </span>
                </span>
              </button>
            </li>
          ))}
          {!filas.length && <li className="px-5 py-6 text-center text-[14.5px] text-muted">Sin acciones en esta escena.</li>}
        </ol>
      </section>
    </div>
  )
}

/* ───────────── Inspección de documentos (opcional) ───────────── */

export function Inspeccion({ open, inicial = 'cedula', onClose }) {
  const [doc, setDoc] = useState(inicial)
  useEffect(() => {
    if (open) setDoc(inicial)
  }, [open, inicial])
  useEffect(() => {
    if (!open) return
    const key = (e) => {
      if (e.key !== 'Escape') return
      e.stopPropagation()
      onClose()
    }
    window.addEventListener('keydown', key, true)
    return () => window.removeEventListener('keydown', key, true)
  }, [open, onClose])
  if (!open) return null
  const filas = CAMPOS.filter((c) => c.doc === doc)
  return (
    <div className="fixed inset-0 z-[72] grid place-items-center bg-ink/40 p-4" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label="Inspección de documentos" onClick={(e) => e.stopPropagation()} className="animate-rise flex max-h-full w-full max-w-[980px] flex-col overflow-hidden rounded-xl bg-white">
        <header className="flex items-center justify-between gap-3 border-b border-line px-5 py-3">
          <h2 className="flex items-center gap-2 text-[18px] font-semibold text-ink">
            <FileSearch size={18} strokeWidth={1.75} aria-hidden /> Inspección de documentos
          </h2>
          <button type="button" onClick={onClose} aria-label="Cerrar inspección" className="grid h-9 w-9 place-items-center rounded-lg text-muted hover:bg-subtle hover:text-ink">
            <X size={18} aria-hidden />
          </button>
        </header>
        <div className="flex gap-1 border-b border-line bg-subtle p-1.5" role="tablist" aria-label="Documentos">
          {DOCUMENTOS.map((d) => (
            <button key={d.id} role="tab" aria-selected={d.id === doc} onClick={() => setDoc(d.id)} className={`rounded-md px-3 py-1.5 text-[14.5px] font-medium transition-colors ${d.id === doc ? 'bg-white text-ink shadow-sm' : 'text-muted hover:text-ink'}`}>
              <FileText size={13} className="mr-1.5 inline align-[-2px]" aria-hidden />
              {d.nombre}
            </button>
          ))}
        </div>
        <div className="grid gap-4 overflow-y-auto p-5 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
          <div className="rounded-lg bg-zinc-100 p-4">
            <CreditDoc doc={doc} ctx={{ campo, requisitos: REQUISITOS, shown: () => true, confianza: true }} />
          </div>
          <div>
            <table className="w-full text-left text-[14.5px]">
              <thead className="text-[12.5px] uppercase tracking-[0.05em] text-muted">
                <tr>
                  <th className="pb-2 pr-2 font-semibold">N.º</th>
                  <th className="pb-2 pr-2 font-semibold">Dato leído</th>
                  <th className="pb-2 text-right font-semibold">Certeza de lectura</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {filas.map((c) => (
                  <tr key={c.id}>
                    <td className="num py-2 pr-2 align-top text-muted">{c.n}</td>
                    <td className="py-2 pr-2">
                      <span className="block text-[13px] text-muted">{c.label}</span>
                      <span className="num font-medium text-ink">{c.valor}</span>
                    </td>
                    <td className="num py-2 text-right align-top font-medium text-ink">{c.conf}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-3 text-[13.5px] leading-snug text-muted">Valores de ejemplo: muestran cómo se informaría la certeza de cada lectura. No son mediciones de un sistema en producción.</p>
          </div>
        </div>
      </div>
    </div>
  )
}
