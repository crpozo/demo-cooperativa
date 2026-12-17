import { useMemo } from 'react'
import { ArrowLeft, Printer } from 'lucide-react'
import { Bar, CartesianGrid, ComposedChart, Line, LineChart, ReferenceLine, XAxis, YAxis } from 'recharts'
import Logo from '../../components/Logo.jsx'
import { CORTE, OFICINA } from '../datos/institucion.js'
import { atrasadas48, colocacionMensual, composicion, hallazgos, nombreOficial, serieMorosidad, tablero, textoVariacion, valor } from '../datos/indicadores.js'
import { ATRASOS, CANALES, REFERENCIAS, colocado, embudo, fmt, operacionesEn, periodo, polimarket, producto, rendimientoOficiales, textoVentana, ventana } from '../datos/modelo.js'
import { href } from '../rutas.js'

const ANCHO = 680
const eje = { fill: '#5B6B79', fontSize: 10 }

const Titulo = ({ children }) => <h2 className="mb-2 mt-5 border-b border-[#DFE4EA] pb-1 text-[13px] font-bold uppercase tracking-[0.06em] text-[#0a2f4e]">{children}</h2>

/**
 * Informe ejecutivo en formato A4, generado con el periodo elegido y las mismas funciones del
 * tablero. Se imprime o se guarda como PDF desde el navegador.
 */
export default function Informe({ periodoId }) {
  const p = periodo(periodoId)
  const v = ventana(periodoId)
  const kpis = useMemo(() => tablero(periodoId), [periodoId])
  const mensual = useMemo(() => colocacionMensual(), [])
  const comp = useMemo(() => composicion(), [])
  const mora = useMemo(() => serieMorosidad(), [])
  const ofs = useMemo(() => rendimientoOficiales(periodoId), [periodoId])
  const pm = useMemo(() => polimarket(periodoId), [periodoId])
  const hall = hallazgos(periodoId)
  const e = embudo(v.actual)
  const total = colocado(v.actual)
  const atencion = ATRASOS.filter((a) => a.tramo === 't4' && a.seguimiento !== 'Compromiso de pago').slice(0, 8)
  const atr = atrasadas48().slice(0, 6)
  const canales = CANALES.map((c) => ({ ...c, monto: operacionesEn(v.actual, { canal: c.id }).reduce((s, o) => s + o.monto, 0) }))

  return (
    <div className="informe min-h-screen bg-[#E9EDF2] py-6 print:bg-white print:py-0" data-vista-gerencia="informe">
      <div className="mx-auto mb-4 flex max-w-[210mm] items-center gap-2 px-2" data-no-imprimir>
        <a href={href('/gerencia', { periodo: periodoId })} className="inline-flex h-9 items-center gap-1.5 rounded-md px-2 text-[14px] font-semibold text-brand hover:bg-white">
          <ArrowLeft size={15} aria-hidden /> Volver al tablero
        </a>
        <span className="ml-auto text-[13px] text-muted">Formato A4 · {p.nombre}</span>
        <button type="button" onClick={() => window.print()} className="inline-flex h-9 items-center gap-1.5 rounded-md bg-brand px-3 text-[14px] font-semibold text-white hover:bg-brand-dark" data-imprimir>
          <Printer size={15} aria-hidden /> Imprimir o guardar como PDF
        </button>
      </div>

      <article className="informe-pagina mx-auto w-[210mm] bg-white px-[14mm] py-[12mm] text-[12px] leading-snug text-[#172B3A] shadow-[0_6px_24px_-12px_rgba(10,47,78,0.35)] print:w-auto print:p-0 print:shadow-none">
        <header className="flex items-center justify-between gap-4 rounded-md bg-[#0a2f4e] px-4 py-3 text-white">
          <span className="block"><Logo /></span>
          <span className="text-right">
            <span className="block text-[15px] font-bold">Informe ejecutivo de gerencia</span>
            <span className="block text-[11.5px] text-white/75">Periodo: {p.nombre} · {textoVentana(periodoId)}</span>
            <span className="block text-[11.5px] text-white/75">Corte al {CORTE.texto} · {OFICINA.nombre}</span>
          </span>
        </header>
        <p className="mt-3 rounded border border-[#F3D98B] bg-[#FFF8E1] px-3 py-1.5 text-[11px] text-[#5C4300]">Documento generado en una demostración. Todas las cifras son simuladas y no corresponden a la situación real de la Cooperativa.</p>

        <section className="informe-bloque">
          <Titulo>Indicadores principales</Titulo>
          <table className="w-full border-collapse">
            <thead>
              <tr className="text-[10.5px] text-[#5B6B79]">
                <th className="py-1 text-left font-semibold">Indicador</th>
                <th className="py-1 text-right font-semibold">Valor</th>
                <th className="py-1 text-right font-semibold">Comparación</th>
                <th className="py-1 text-right font-semibold">Variación</th>
                <th className="py-1 text-right font-semibold">Referencia</th>
              </tr>
            </thead>
            <tbody>
              {kpis.map((k) => (
                <tr key={k.id} className="border-t border-[#EEF1F4]">
                  <td className="py-1.5 font-semibold">{k.nombre}<span className="block text-[10px] font-normal text-[#5B6B79]">{k.tipo === 'flujo' ? 'Total del periodo' : 'Saldo al corte'}</span></td>
                  <td className="num py-1.5 text-right text-[13px] font-bold">{valor(k, k.actual)}</td>
                  <td className="num py-1.5 text-right text-[#5B6B79]">{valor(k, k.previo)}</td>
                  <td className="num py-1.5 text-right">{textoVariacion(k, k.cambio)}</td>
                  <td className="py-1.5 text-right">{k.referencia.etiqueta}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="informe-bloque">
          <Titulo>Hallazgos {p.titulo}</Titulo>
          <ul className="space-y-1">
            {hall.map((h) => <li key={h.id} className="flex gap-2"><span className={`mt-1 h-2 w-2 shrink-0 rounded-full ${h.tono === 'bien' ? 'bg-[#0B6B3A]' : h.tono === 'mal' ? 'bg-[#B42318]' : 'bg-[#E0A81B]'}`} />{h.texto}</li>)}
          </ul>
        </section>

        <section className="informe-bloque">
          <Titulo>Colocación mensual frente a la meta</Titulo>
          <ComposedChart width={ANCHO} height={170} data={mensual} margin={{ top: 6, right: 4, bottom: 0, left: 0 }}>
            <CartesianGrid vertical={false} stroke="#EEF1F4" />
            <XAxis dataKey="mes" tick={eje} tickLine={false} axisLine={{ stroke: '#DFE4EA' }} />
            <YAxis tick={eje} tickLine={false} axisLine={false} width={54} tickFormatter={(x) => fmt.M(x)} />
            <Bar dataKey="anterior" fill="#B9CFE5" isAnimationActive={false} maxBarSize={14} />
            <Bar dataKey="real" fill="#0c5795" isAnimationActive={false} maxBarSize={14} />
            <Line type="stepAfter" dataKey="meta" stroke="#E0A81B" strokeWidth={2} dot={false} isAnimationActive={false} />
          </ComposedChart>
          <p className="text-[10.5px] text-[#5B6B79]">Barras oscuras: colocado. Barras claras: mismo mes del año anterior. Línea: meta interna. Diciembre al 15.</p>
        </section>

        <section className="informe-bloque grid grid-cols-2 gap-6">
          <div>
            <Titulo>Cartera por producto</Titulo>
            <table className="w-full">
              <tbody>
                {comp.map((x) => (
                  <tr key={x.id} className="border-t border-[#EEF1F4]">
                    <td className="py-1"><i className="mr-1.5 inline-block h-2 w-2 rounded-sm" style={{ background: x.color }} />{x.nombre}</td>
                    <td className="num py-1 text-right">{fmt.M(x.saldo)}</td>
                    <td className="num py-1 text-right text-[#5B6B79]">{fmt.pct(x.participacion, 1)}</td>
                    <td className="num py-1 text-right">{fmt.pct(x.morosidad, 2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div>
            <Titulo>Morosidad, 12 meses</Titulo>
            <LineChart width={300} height={130} data={mora} margin={{ top: 6, right: 6, bottom: 0, left: 0 }}>
              <CartesianGrid vertical={false} stroke="#EEF1F4" />
              <XAxis dataKey="mes" tick={eje} tickLine={false} interval={3} />
              <YAxis tick={eje} tickLine={false} axisLine={false} width={40} domain={[(m) => Math.min(m, REFERENCIAS.morosidad) - 0.01, (m) => m + 0.01]} tickFormatter={(x) => fmt.pct(x, 1)} />
              <ReferenceLine y={REFERENCIAS.morosidad} stroke="#E0A81B" strokeDasharray="4 3" />
              <Line dataKey="total" stroke="#B42318" strokeWidth={2} dot={false} isAnimationActive={false} />
            </LineChart>
          </div>
        </section>

        <section className="informe-bloque">
          <Titulo>Resultados comerciales {p.titulo}</Titulo>
          <p className="mb-2">Colocación {fmt.usd(total)} en {fmt.n(operacionesEn(v.actual).length)} operaciones. Embudo de la cohorte: {fmt.n(e.recibidas)} solicitudes recibidas, {fmt.n(e.aprobadas)} aprobadas y {fmt.n(e.desembolsadas)} desembolsadas; respuesta promedio de {fmt.dias(e.diasDecision)}.</p>
          <table className="w-full">
            <thead><tr className="text-[10.5px] text-[#5B6B79]"><th className="py-1 text-left font-semibold">Oficial de cuenta</th><th className="py-1 text-right font-semibold">Créditos</th><th className="py-1 text-right font-semibold">Colocado</th><th className="py-1 text-right font-semibold">Meta</th><th className="py-1 text-right font-semibold">Cumplimiento</th><th className="py-1 text-right font-semibold">Pendientes</th></tr></thead>
            <tbody>
              {ofs.map((o) => (
                <tr key={o.id} className="border-t border-[#EEF1F4]"><td className="py-1">{o.nombre}</td><td className="num py-1 text-right">{o.creditos}</td><td className="num py-1 text-right">{fmt.M(o.monto)}</td><td className="num py-1 text-right text-[#5B6B79]">{fmt.M(o.meta)}</td><td className="num py-1 text-right font-semibold">{fmt.pct(o.cumplimiento, 0)}</td><td className="num py-1 text-right">{o.pendientes}</td></tr>
              ))}
            </tbody>
          </table>
          <p className="mt-2 text-[11px] text-[#5B6B79]">Por canal: {canales.map((c) => `${c.nombre} ${fmt.pct(c.monto / (total || 1), 0)}`).join(' · ')}.</p>
        </section>

        <section className="informe-bloque">
          <Titulo>PoliMarket {p.titulo}</Titulo>
          <p>
            {fmt.n(pm.usuarios)} socios usan el marketplace; {fmt.n(pm.beneficios)} beneficios utilizados y {fmt.usd(pm.ahorro)} de ahorro estimado para los socios. Se originaron {fmt.n(pm.solicitudes)} solicitudes de financiamiento y {fmt.n(pm.creditos)} créditos por {fmt.usd(pm.colocacion)}, el {fmt.pct(pm.colocacion / (total || 1), 1)} de la colocación del periodo (ya incluido en el total). Convenios hipotéticos de demostración.
          </p>
        </section>

        <section className="informe-bloque">
          <Titulo>Operaciones que requieren atención</Titulo>
          <div className="grid grid-cols-2 gap-6">
            <div>
              <p className="mb-1 font-semibold">Más de 90 días de atraso sin compromiso vigente</p>
              <table className="w-full text-[11px]"><tbody>{atencion.map((a) => <tr key={a.ref} className="border-t border-[#EEF1F4]"><td className="py-0.5">{a.socio}</td><td className="py-0.5 text-[#5B6B79]">{producto(a.producto).nombre}</td><td className="num py-0.5 text-right">{fmt.usd(a.saldo)}</td><td className="num py-0.5 text-right">{a.dias} d</td></tr>)}</tbody></table>
            </div>
            <div>
              <p className="mb-1 font-semibold">Solicitudes con más de 48 horas sin atención</p>
              <table className="w-full text-[11px]"><tbody>{atr.map((s) => <tr key={s.ref} className="border-t border-[#EEF1F4]"><td className="num whitespace-nowrap py-0.5 pr-2">{s.ref}</td><td className="whitespace-nowrap py-0.5 pr-2 text-[#5B6B79]">{nombreOficial(s.oficial)}</td><td className="py-0.5 pr-2">{s.estado === 'Documentos incompletos' ? 'Documentos' : s.estado}</td><td className="num whitespace-nowrap py-0.5 text-right">{s.horasSinAtencion} h</td></tr>)}</tbody></table>
            </div>
          </div>
        </section>

        <footer className="mt-6 border-t border-[#DFE4EA] pt-2 text-[10px] text-[#5B6B79]">
          Cooperativa de Ahorro y Crédito Politécnica · Informe generado en el Ecosistema Digital (demostración) · Fórmulas: morosidad = cartera improductiva ÷ cartera bruta; cobertura = provisiones ÷ cartera improductiva; colocación = desembolsos del periodo. Datos simulados.
        </footer>
      </article>
    </div>
  )
}

