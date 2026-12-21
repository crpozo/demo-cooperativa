import { useMemo, useState } from 'react'
import { Download } from 'lucide-react'
import { SUPUESTOS, compararPlazos, pct, simularAhorro, simularCredito, simularInversion, tasaDpf, tasaVista, usd } from '../calc/finanzas.js'
import { comparables, producto } from '../datos/catalogo.js'
import { DPF, VIGENCIA } from '../datos/tasas.js'
import { descargarSimulacion } from '../pdfs.js'
import { Btn, Campo, Dato, Nota, Segmento } from './base.jsx'

const marco = 'rounded-xl border border-[#DCE3EA] bg-white'
const Resultado = ({ children }) => <div className="rounded-xl bg-[#F1F5F9] p-5">{children}</div>
const Descargar = ({ sim, p }) => (
  <Btn variante="linea" tam="sm" icono={Download} onClick={() => descargarSimulacion(sim, p)} className="mt-4">
    Descargar simulación
  </Btn>
)

/** Simulador de crédito: monto o precio y entrada, plazo, tasa referencial y tipo de amortización. */
export function SimCredito({ p, valores, onValores }) {
  const ej = p.ejemplo
  const [precioL, setPrecioL] = useState(ej.precio ?? 0)
  const [entradaL, setEntradaL] = useState(ej.entrada ?? 0)
  const [monto, setMonto] = useState(ej.monto ?? 0)
  const [mesesL, setMesesL] = useState(ej.meses)
  // Controlado desde fuera cuando el agente lo maneja en la demostración.
  const precio = valores ? valores.precio : precioL
  const entrada = valores ? valores.entrada : entradaL
  const meses = valores ? valores.meses : mesesL
  const cambiar = (k, local) => (v) => (valores ? onValores?.({ ...valores, [k]: v }) : local(v))
  const setPrecio = cambiar('precio', setPrecioL)
  const setEntrada = cambiar('entrada', setEntradaL)
  const setMeses = cambiar('meses', setMesesL)
  const [metodo, setMetodo] = useState('frances')
  const [dpf, setDpf] = useState({ monto: 5000, dias: 181 })
  const [tabla, setTabla] = useState(false)
  const tasaBase = p.margenDpf ? tasaDpf(dpf.monto, dpf.dias) : null
  const tasa = p.tasa ?? (tasaBase ? tasaBase.tasa + p.margenDpf : null)
  const largo = p.activo === 'inmueble' ? 300 : 96
  const financiado = p.activo ? precio - entrada : monto
  const valido = financiado > 0 && meses >= 3 && tasa != null
  const s = useMemo(() => (valido ? simularCredito({ monto: financiado, tasa, meses, metodo }) : null), [valido, financiado, tasa, meses, metodo])
  const sim = s && { tipo: 'credito', productoId: p.id, precio: p.activo ? precio : null, entrada: p.activo ? entrada : null, financiado, meses, tasa, cuota: s.cuota, interesTotal: s.interesTotal, totalPagar: s.totalPagar, metodo }

  return (
    <div className={`${marco} grid gap-6 p-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]`}>
      <div className="space-y-5">
        {p.activo ? (
          <>
            <Campo id="sim-precio" etiqueta={`Precio del ${p.activo}`} valor={precio} onChange={setPrecio} min={0} max={p.activo === 'inmueble' ? 250000 : 90000} paso={500} />
            <Campo id="sim-entrada" etiqueta="Entrada" valor={entrada} onChange={setEntrada} min={0} max={Math.max(0, precio)} paso={500} />
          </>
        ) : (
          <Campo id="sim-monto" etiqueta="Monto solicitado" valor={monto} onChange={setMonto} min={0} max={Math.max(20000, ej.monto * 4)} paso={100} />
        )}
        {p.margenDpf && (
          <div className="space-y-4 rounded-lg bg-[#F1F5F9] p-4">
            <p className="text-[14px] font-medium text-ink">Depósito a plazo fijo que respalda el crédito</p>
            <Campo id="sim-dpf" etiqueta="Monto del depósito" valor={dpf.monto} onChange={(v) => setDpf((x) => ({ ...x, monto: v }))} min={DPF.minimo} max={60000} paso={100} />
            <Campo id="sim-dpf-d" etiqueta="Plazo del depósito" valor={dpf.dias} onChange={(v) => setDpf((x) => ({ ...x, dias: v }))} min={31} max={720} prefijo="" sufijo="días" />
            <Nota>{tasaBase ? `Tasa del depósito ${pct(tasaBase.tasa)} + ${p.margenDpf} puntos = ${pct(tasa)} referencial para el crédito.` : 'No hay una tasa publicada para ese depósito.'}</Nota>
          </div>
        )}
        <Campo id="sim-plazo" etiqueta="Plazo" valor={meses} onChange={setMeses} min={3} max={largo} prefijo="" sufijo="meses" />
        <div className="flex flex-wrap gap-2">
          {p.plazos.map((m) => (
            <button key={m} type="button" data-plazo={m} onClick={() => setMeses(m)} className={`h-8 rounded-md px-3 text-[14px] font-semibold transition-colors ${m === meses ? 'bg-tn text-white' : 'bg-[#E9EEF4] text-tn hover:bg-[#dde5ee]'}`}>
              {m} meses
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-[14px] font-medium text-ink">Amortización</span>
          <Segmento valor={metodo} onChange={setMetodo} opciones={[{ id: 'frances', nombre: 'Francesa (cuota fija)' }, { id: 'aleman', nombre: 'Alemana (capital fijo)' }]} />
        </div>
        <Nota>Los plazos mostrados son ilustrativos de esta demostración. {SUPUESTOS.credito}</Nota>
      </div>

      <div>
        {s ? (
          <Resultado>
            <p className="text-[14px] text-muted">{metodo === 'aleman' ? 'Primera cuota estimada' : 'Cuota mensual estimada'}</p>
            <p className="titulo num mt-1 text-[40px] font-extrabold leading-none text-tn" data-cuota>
              {usd(s.cuota, 2)}
            </p>
            {metodo === 'aleman' && <p className="mt-1 text-[14px] text-muted">Última cuota: {usd(s.cuotaFinal, 2)}</p>}
            <div className="mt-4">
              <Dato k="Monto a financiar" v={usd(financiado)} data-ag="financiado" />
              <Dato k="Tasa nominal anual referencial" v={pct(tasa)} />
              <Dato k="Plazo" v={`${meses} meses`} />
              <Dato k="Interés total estimado" v={usd(s.interesTotal, 2)} />
              <Dato k="Total a pagar estimado" v={usd(s.totalPagar, 2)} />
            </div>
            <div className="mt-4 flex h-2.5 overflow-hidden rounded-full" role="img" aria-label="Proporción de capital e interés">
              <span className="bg-tn" style={{ width: `${(financiado / s.totalPagar) * 100}%` }} />
              <span className="bg-ty" style={{ width: `${(s.interesTotal / s.totalPagar) * 100}%` }} />
            </div>
            <p className="mt-2 flex gap-4 text-[13px] text-muted">
              <span><i className="mr-1.5 inline-block h-2 w-2 rounded-full bg-tn" />Capital {pct((financiado / s.totalPagar) * 100, 0)}</span>
              <span><i className="mr-1.5 inline-block h-2 w-2 rounded-full bg-ty" />Interés {pct((s.interesTotal / s.totalPagar) * 100, 0)}</span>
            </p>
            <div className="flex flex-wrap gap-2">
              <Descargar sim={sim} p={p} />
              <Btn variante="texto" tam="sm" className="mt-4" onClick={() => setTabla((v) => !v)}>
                {tabla ? 'Ocultar tabla de amortización' : 'Ver tabla de amortización'}
              </Btn>
            </div>
          </Resultado>
        ) : (
          <Resultado>
            <p className="text-[15px] text-muted">{p.activo && entrada >= precio ? 'La entrada debe ser menor que el precio.' : 'Ingrese un monto y un plazo para calcular la cuota.'}</p>
          </Resultado>
        )}
      </div>

      {tabla && s && (
        <div className="max-h-[320px] overflow-auto rounded-lg border border-[#E6EBF0] lg:col-span-2">
          <table className="num w-full text-right text-[14px]">
            <thead className="sticky top-0 bg-[#F1F5F9] text-[13px] text-muted">
              <tr>
                {['N.º', 'Cuota', 'Capital', 'Interés', 'Saldo'].map((h, i) => (
                  <th key={h} className={`px-3 py-2 font-semibold ${i ? '' : 'text-left'}`}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {s.tabla.map((f) => (
                <tr key={f.n} className="border-t border-[#EEF2F5]">
                  <td className="px-3 py-1.5 text-left text-muted">{f.n}</td>
                  <td className="px-3 py-1.5 font-semibold">{usd(f.cuota, 2)}</td>
                  <td className="px-3 py-1.5">{usd(f.capital, 2)}</td>
                  <td className="px-3 py-1.5">{usd(f.interes, 2)}</td>
                  <td className="px-3 py-1.5">{usd(f.saldo, 2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

/** Simulador de ahorro programado: aporte inicial, aporte mensual y plazo con la tasa del producto. */
export function SimAhorro({ p }) {
  const [inicial, setInicial] = useState(p.apertura ?? 0)
  const [aporte, setAporte] = useState(Math.max(p.aporteMin ?? 0, 50))
  const [meses, setMeses] = useState(p.plazo ?? 12)
  const s = useMemo(() => simularAhorro({ inicial, aporte, meses: Math.max(1, meses), tasa: p.tablaVista ? tasaVista : p.tasa }), [inicial, aporte, meses, p])
  const bajoMinimo = (p.aporteMin && aporte < p.aporteMin) || (p.apertura != null && inicial < p.apertura)
  const max = Math.max(...s.evolucion.map((e) => e.saldo), 1)
  const sim = { tipo: 'ahorro', productoId: p.id, inicial, aporte, meses, tasa: p.tablaVista ? null : p.tasa, aportado: s.aportado, interes: s.interes, saldoFinal: s.saldoFinal }
  return (
    <div className={`${marco} grid gap-6 p-6 lg:grid-cols-2`}>
      <div className="space-y-5">
        <Campo id="aho-inicial" etiqueta="Aporte inicial" valor={inicial} onChange={setInicial} min={0} max={5000} paso={5} />
        <Campo id="aho-aporte" etiqueta="Aporte mensual" valor={aporte} onChange={setAporte} min={0} max={1000} paso={5} />
        <Campo id="aho-meses" etiqueta="Duración" valor={meses} onChange={setMeses} min={p.plazo ?? 1} max={60} prefijo="" sufijo="meses" />
        {bajoMinimo && <p className="rounded-lg bg-[#FFF1C2] px-3 py-2 text-[14px] text-[#6B4E00]">Este producto pide una apertura de {usd(p.apertura ?? 0)}{p.aporteMin ? ` y un aporte mensual desde ${usd(p.aporteMin, 2)}` : ''}.</p>}
        <Nota>{SUPUESTOS.ahorro}{p.tablaVista ? ' En el ahorro a la vista la tasa de cada mes depende del saldo.' : ''}</Nota>
      </div>
      <Resultado>
        <p className="text-[14px] text-muted">Saldo final estimado</p>
        <p className="titulo num mt-1 text-[40px] font-extrabold leading-none text-tn">{usd(s.saldoFinal, 2)}</p>
        <div className="mt-4">
          <Dato k="Total aportado" v={usd(s.aportado, 2)} />
          <Dato k="Interés estimado" v={usd(s.interes, 2)} />
          <Dato k="Tasa referencial" v={p.tablaVista ? 'Según el saldo' : `${pct(p.tasa)} anual`} />
        </div>
        <div className="mt-4 flex h-20 items-end gap-[3px]" role="img" aria-label="Evolución mensual del saldo">
          {s.evolucion.map((e) => (
            <span key={e.n} title={`Mes ${e.n}: ${usd(e.saldo, 2)}`} className="flex-1 rounded-t-sm bg-tn/80" style={{ height: `${Math.max(4, (e.saldo / max) * 100)}%` }} />
          ))}
        </div>
        <p className="mt-1.5 flex justify-between text-[12.5px] text-muted"><span>Mes 1</span><span>Mes {meses}</span></p>
        <Descargar sim={sim} p={p} />
      </Resultado>
    </div>
  )
}

/** Simulador de depósito a plazo fijo: la tasa sale de la matriz oficial por monto y plazo. */
export function SimInversion({ p = producto('inv-dpf') }) {
  const [monto, setMonto] = useState(5000)
  const [dias, setDias] = useState(181)
  const s = simularInversion({ monto, dias })
  const sim = s && { tipo: 'inversion', productoId: p.id, monto, dias, tasa: s.tasa, interes: s.interes, total: s.total }
  return (
    <div className={`${marco} grid gap-6 p-6 lg:grid-cols-2`}>
      <div className="space-y-5">
        <Campo id="inv-monto" etiqueta="Monto a invertir" valor={monto} onChange={setMonto} min={0} max={80000} paso={100} />
        <Campo id="inv-dias" etiqueta="Plazo" valor={dias} onChange={setDias} min={1} max={720} prefijo="" sufijo="días" />
        <div className="flex flex-wrap gap-2">
          {DPF.plazos.map((d) => (
            <button key={d} type="button" onClick={() => setDias(d)} className={`h-8 rounded-md px-3 text-[14px] font-semibold transition-colors ${d === dias ? 'bg-tn text-white' : 'bg-[#E9EEF4] text-tn hover:bg-[#dde5ee]'}`}>
              {d} días
            </button>
          ))}
        </div>
        <Nota>{SUPUESTOS.inversion}</Nota>
      </div>
      <Resultado>
        {s ? (
          <>
            <p className="text-[14px] text-muted">Interés bruto estimado</p>
            <p className="titulo num mt-1 text-[40px] font-extrabold leading-none text-tn">{usd(s.interes, 2)}</p>
            <div className="mt-4">
              <Dato k="Capital invertido" v={usd(monto, 2)} />
              <Dato k="Tasa referencial aplicable" v={`${pct(s.tasa)} anual`} />
              <Dato k="Tramo de plazo" v={`Desde ${s.plazoBanda} días`} />
              <Dato k="Monto estimado al vencimiento" v={usd(s.total, 2)} />
            </div>
            <Descargar sim={sim} p={p} />
          </>
        ) : (
          <p className="text-[15px] text-muted">No hay una tasa publicada para ese caso: el depósito a plazo fijo parte de ${DPF.minimo} y {DPF.plazoMinimo} días. No se extrapolan tasas.</p>
        )}
      </Resultado>
    </div>
  )
}

/** Matriz oficial del plazo fijo, con la celda aplicable resaltada. */
export function MatrizDpf() {
  return (
    <div className="overflow-x-auto rounded-xl border border-[#DCE3EA] bg-white">
      <table className="num w-full min-w-[560px] text-right text-[14px]">
        <thead className="bg-[#F1F5F9] text-[13px] text-muted">
          <tr>
            <th className="px-3 py-2 text-left font-semibold">Monto</th>
            {DPF.plazos.map((d) => (
              <th key={d} className="px-3 py-2 font-semibold">{d} días o más</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {DPF.bandas.map((b) => (
            <tr key={b.desde} className="border-t border-[#EEF2F5]">
              <td className="px-3 py-2 text-left font-medium text-ink">{b.hasta === Infinity ? `Más de ${usd(55000)}` : `${usd(Math.floor(b.desde))} a ${usd(b.hasta)}`}</td>
              {b.tasas.map((t, i) => (
                <td key={i} className="px-3 py-2">{pct(t)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/** Comparación lado a lado: productos compatibles, plazos de un crédito o plazos de una inversión. */
export function Comparador({ p }) {
  const otros = comparables(p)
  const [ids, setIds] = useState(() => [p.id, ...otros.slice(0, 2).map((x) => x.id)])
  const [aporte, setAporte] = useState(100)
  const [monto, setMonto] = useState(p.ejemplo?.monto ?? (p.ejemplo ? p.ejemplo.precio - p.ejemplo.entrada : 5000))
  const alternar = (id) => setIds((v) => (v.includes(id) ? (v.length > 1 ? v.filter((x) => x !== id) : v) : v.length < 4 ? [...v, id] : v))
  const Chips = () => (
    <div className="flex flex-wrap gap-2">
      {[p, ...otros].map((x) => (
        <button key={x.id} type="button" onClick={() => alternar(x.id)} aria-pressed={ids.includes(x.id)} className={`h-8 rounded-md px-3 text-[14px] font-semibold transition-colors ${ids.includes(x.id) ? 'bg-tn text-white' : 'bg-[#E9EEF4] text-tn hover:bg-[#dde5ee]'}`}>
          {x.nombre}
        </button>
      ))}
    </div>
  )
  const Tabla = ({ cols, filas }) => (
    <div className="overflow-x-auto rounded-lg border border-[#E6EBF0]">
      <table className="num w-full min-w-[480px] text-right text-[14.5px]">
        <thead className="bg-[#F1F5F9] text-[13.5px]">
          <tr>
            <th className="px-4 py-2.5 text-left font-semibold text-muted">&nbsp;</th>
            {cols.map((c) => (
              <th key={c} className="titulo px-4 py-2.5 font-bold text-ink">{c}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {filas.map(([k, ...vs]) => (
            <tr key={k} className="border-t border-[#EEF2F5]">
              <td className="px-4 py-2 text-left text-muted">{k}</td>
              {vs.map((v, i) => (
                <td key={i} className="px-4 py-2 font-semibold text-ink">{v}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )

  if (p.sim === 'ahorro') {
    const xs = ids.map(producto)
    const res = xs.map((x) => simularAhorro({ inicial: x.apertura ?? 0, aporte: Math.max(aporte, x.aporteMin ?? 0), meses: x.plazo ?? 12, tasa: x.tablaVista ? tasaVista : x.tasa }))
    return (
      <div className="space-y-4">
        <Chips />
        <Campo id="cmp-aporte" etiqueta="Aporte mensual para comparar" valor={aporte} onChange={setAporte} min={10} max={500} paso={5} />
        <Tabla
          cols={xs.map((x) => x.nombre)}
          filas={[
            ['Tasa referencial', ...xs.map((x) => (x.tablaVista ? 'Según saldo' : pct(x.tasa)))],
            ['Plazo', ...xs.map((x) => (x.plazo ? `${x.plazo} meses` : 'Abierto (12 ilustr.)'))],
            ['Apertura', ...xs.map((x) => usd(x.apertura ?? 0))],
            ['Aporte mínimo', ...xs.map((x) => (x.aporteMin ? usd(x.aporteMin, 2) : '—'))],
            ['Aporte simulado', ...xs.map((x) => usd(Math.max(aporte, x.aporteMin ?? 0), 2))],
            ['Interés estimado', ...res.map((r) => usd(r.interes, 2))],
            ['Saldo final estimado', ...res.map((r) => usd(r.saldoFinal, 2))],
          ]}
        />
        <Nota>Si el aporte es menor al mínimo de un producto, se usa su mínimo. {SUPUESTOS.ahorro}</Nota>
      </div>
    )
  }
  if (p.sim === 'inversion') {
    const dias = [91, 181, 361]
    const res = dias.map((d) => simularInversion({ monto, dias: d }))
    return (
      <div className="space-y-4">
        <Campo id="cmp-monto" etiqueta="Monto a invertir" valor={monto} onChange={setMonto} min={100} max={80000} paso={100} />
        {res[0] ? (
          <Tabla cols={dias.map((d) => `${d} días`)} filas={[['Tasa referencial', ...res.map((r) => pct(r.tasa))], ['Interés bruto estimado', ...res.map((r) => usd(r.interes, 2))], ['Monto al vencimiento', ...res.map((r) => usd(r.total, 2))]]} />
        ) : (
          <Nota>La inversión mínima es de ${DPF.minimo}.</Nota>
        )}
        <Nota>{SUPUESTOS.inversion}</Nota>
      </div>
    )
  }
  const tasa = p.tasa ?? tasaDpf(5000, 181).tasa + p.margenDpf
  const res = compararPlazos({ monto, tasa, plazos: p.plazos })
  return (
    <div className="space-y-4">
      <Campo id="cmp-monto" etiqueta="Monto a financiar" valor={monto} onChange={setMonto} min={500} max={p.activo === 'inmueble' ? 200000 : 60000} paso={500} />
      <Tabla cols={p.plazos.map((m) => `${m} meses`)} filas={[['Cuota estimada', ...res.map((r) => usd(r.cuota, 2))], ['Interés total estimado', ...res.map((r) => usd(r.interesTotal, 2))], ['Total a pagar estimado', ...res.map((r) => usd(r.totalPagar, 2))]]} />
      <Nota>Tasa nominal anual referencial del {pct(tasa)} ({VIGENCIA.periodo}). Plazos ilustrativos. {SUPUESTOS.credito}</Nota>
    </div>
  )
}
