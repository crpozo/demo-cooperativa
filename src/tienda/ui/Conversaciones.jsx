import { useEffect, useMemo, useState } from 'react'
import { ArrowRight, CalendarClock, Database, MessageSquareText, Smartphone, UsersRound } from 'lucide-react'
import { usd } from '../calc/finanzas.js'
import { producto } from '../datos/catalogo.js'
import { nombreCompleto } from '../datos/socios.js'
import { ESCENARIOS, NOTA_DE_VOZ } from '../motor/conversacion.js'
import { nombreEtapa, oportunidades } from '../motor/oportunidades.js'
import * as E from '../estado/estado.js'
import { ID_CAMPANA } from '../estado/recorrido.js'
import { useTienda } from '../estado/TiendaContext.jsx'
import { descargarSimulacion, filasSimulacion } from '../pdfs.js'
import { Btn, Etiqueta, Nota, Segmento } from './base.jsx'
import Telefono from './Telefono.jsx'

export const ROLES = ['Agente de campañas', 'Agente de atención', 'Agente comercial', 'Agente de simulaciones', 'Agente de seguimiento', 'Asesor humano']
const PERSPECTIVAS = [
  { id: 'socio', nombre: 'Solo socio', icono: Smartphone },
  { id: 'agente', nombre: 'Socio y agente', icono: UsersRound },
  { id: 'sistema', nombre: 'Sistema comercial', icono: Database },
]

/** Abre la conversación de Andrés; si aún no hay campaña vehicular enviada, la prepara. */
function abrirAndres(s) {
  let c = s.campanas.find((x) => x.productoId === 'cred-vehicular' && x.reloj > 0)
  if (!c) {
    s = E.guardarCampana(E.generarBorrador(E.asistente(E.abrirAsistente(s, 'cred-vehicular'), { instruccion: E.INSTRUCCION_EJEMPLO })), 'enviada', { id: ID_CAMPANA })
    s = E.relojCampana(s, ID_CAMPANA, 100)
    c = E.campana(s, ID_CAMPANA)
  }
  return E.abrirConvCampana(s, c.id, 0)
}

/** Revela los mensajes del agente uno a uno, con el indicador de «escribiendo». */
function useRevelado(conv, rapido) {
  const total = conv?.mensajes.length ?? 0
  const [v, setV] = useState({ id: conv?.id, n: total })
  useEffect(() => {
    if (!conv) return
    if (v.id !== conv.id || v.n > total) return setV({ id: conv.id, n: total })
    if (v.n >= total) return
    const m = conv.mensajes[v.n]
    const espera = m.de === 'agente' ? (rapido ? 350 : Math.min(1500, 650 + m.texto.length * 4)) : 60
    const id = setTimeout(() => setV((x) => ({ ...x, n: x.n + 1 })), espera)
    return () => clearTimeout(id)
  }, [conv, total, v, rapido])
  const n = v.id === conv?.id ? Math.min(v.n, total) : total
  return { n, escribiendo: n < total && conv.mensajes[n].de === 'agente', completo: n >= total }
}

function Ajustes({ conv, decir }) {
  const p = producto(conv.productoId)
  const d = conv.datos
  const [cuota, setCuota] = useState(d.presupuesto ?? 350)
  if (p?.flujo !== 'credito' || !conv.sim) return null
  const chip = 'h-8 rounded-md bg-[#E9EEF4] px-2.5 text-[13.5px] font-semibold text-tn transition-colors hover:bg-[#dde5ee] disabled:opacity-40'
  return (
    <div className="rounded-xl border border-[#DCE3EA] bg-white p-4" data-ajustes>
      <p className="titulo text-[15px] font-bold text-ink">Cambiar los datos del socio</p>
      <Nota className="mt-0.5">Cada cambio se envía como un mensaje del socio y el agente recalcula.</Nota>
      <div className="mt-3 space-y-2.5 text-[14px]">
        {p.activo && (
          <>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="w-[74px] text-muted">Precio</span>
              {[-2000, -1000, 1000, 2000].map((x) => (
                <button key={x} type="button" className={chip} onClick={() => decir(`El ${p.activo} cuesta ${usd(d.precio + x)}.`)}>{x > 0 ? '+' : '−'}{usd(Math.abs(x))}</button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="w-[74px] text-muted">Entrada</span>
              {[-2000, -1000, 1000, 2000].map((x) => (
                <button key={x} type="button" className={chip} disabled={d.entrada + x < 0} onClick={() => decir(`Perdón, tengo ${usd(d.entrada + x)} de entrada.`)}>{x > 0 ? '+' : '−'}{usd(Math.abs(x))}</button>
              ))}
            </div>
          </>
        )}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="w-[74px] text-muted">Plazo</span>
          {p.plazos.map((m) => (
            <button key={m} type="button" className={`${chip} ${conv.sim.meses === m ? '!bg-tn !text-white' : ''}`} onClick={() => decir(`Mejor a ${m} meses.`)}>{m} meses</button>
          ))}
        </div>
        <form className="flex flex-wrap items-center gap-1.5" onSubmit={(e) => { e.preventDefault(); if (cuota > 0) decir(`Quiero pagar máximo ${usd(cuota)} mensuales.`) }}>
          <label htmlFor="cuota-max" className="w-[74px] text-muted">Cuota máx.</label>
          <span className="flex h-8 items-center rounded-md border border-[#CBD5DF] bg-white px-2">
            <span className="text-muted">$</span>
            <input id="cuota-max" type="number" min="50" step="10" value={cuota} onChange={(e) => setCuota(Number(e.target.value))} className="num w-16 bg-transparent text-right font-semibold outline-none" />
          </span>
          <button type="submit" className={chip}>Aplicar</button>
        </form>
      </div>
    </div>
  )
}

function PanelAgente({ conv, n, perspectiva, decir, irOportunidad }) {
  const { s } = useTienda()
  const acciones = conv.acciones.filter((a) => a.tras <= n)
  const actual = acciones[acciones.length - 1]
  const previas = acciones.slice(-5, -1).reverse()
  const rolActivo = actual?.rolFinal ?? actual?.rol
  const campos = useMemo(() => {
    const ultimo = [...acciones].reverse().find((a) => a.campos && !a.crm)
    return ultimo?.campos ?? []
  }, [acciones])
  const opp = useMemo(() => oportunidades(s).find((o) => o.convId === conv.id), [s, conv.id])
  return (
    <div className="flex min-h-0 flex-col gap-3 overflow-y-auto pr-1" data-panel-agente>
      <div className="flex flex-wrap gap-1.5" aria-label="Agentes del proceso comercial">
        {ROLES.map((r) => (
          <span key={r} className={`rounded-md px-2 py-1 text-[12.5px] font-semibold transition-colors ${r === rolActivo ? 'bg-tn text-white' : 'bg-white text-muted'}`}>{r}</span>
        ))}
      </div>

      <div className="rounded-xl border border-[#DCE3EA] bg-white p-4" data-accion-actual>
        {actual ? (
          <div key={acciones.length} className="tn-entra">
            <p className="text-[13px] font-semibold text-tn">{actual.rol}</p>
            <p className="titulo mt-0.5 text-[19px] font-bold leading-snug text-ink">{actual.texto}</p>
          </div>
        ) : (
          <p className="text-[15px] text-muted">Cuando el socio escriba, aquí verá qué hace cada agente.</p>
        )}
        {previas.length > 0 && (
          <ul className="mt-3 space-y-1.5 border-t border-[#E6EBF0] pt-3">
            {previas.map((a, i) => (
              <li key={i} className="flex gap-2 text-[13.5px] leading-snug text-muted">
                <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-[#B8C4CF]" aria-hidden />
                {a.texto}
              </li>
            ))}
          </ul>
        )}
      </div>

      {perspectiva === 'agente' && (
        <>
          <div className="rounded-xl border border-[#DCE3EA] bg-white p-4" data-campos>
            <p className="titulo text-[15px] font-bold text-ink">Lo que entendió de la conversación</p>
            {campos.length ? (
              <dl className="mt-2">
                {campos.map(([k, v]) => (
                  <div key={k + v} className="tn-campo flex items-baseline justify-between gap-3 rounded border-b border-[#EEF2F5] px-1 py-1.5 last:border-0">
                    <dt className="text-[14px] text-muted">{k}</dt>
                    <dd className="num text-[15.5px] font-bold text-ink">{v}</dd>
                  </div>
                ))}
              </dl>
            ) : (
              <Nota className="mt-1">Todavía no hay datos. Se completan solos a medida que el socio escribe.</Nota>
            )}
          </div>
          <Ajustes conv={conv} decir={decir} />
        </>
      )}

      {perspectiva === 'sistema' && (
        <div className="rounded-xl border border-[#DCE3EA] bg-white p-4" data-crm-vivo>
          <div className="flex items-center gap-2 text-[13px] font-semibold text-muted">
            <span className="inline-flex items-center gap-1.5 text-tn"><MessageSquareText size={15} aria-hidden /> Conversación</span>
            <span className="relative h-px flex-1 bg-[#CBD5DF]">{actual?.crm && <i key={acciones.length} className="tn-viaje absolute -top-[3px] left-0 h-[7px] w-[7px] rounded-full bg-ty" style={{ '--viaje': '110px' }} aria-hidden />}</span>
            <span className="inline-flex items-center gap-1.5 text-tn"><Database size={15} aria-hidden /> Sistema comercial</span>
          </div>
          {opp ? (
            <div className="mt-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="titulo text-[17px] font-bold text-ink">{opp.nombre}</p>
                <Etiqueta tono={opp.autorizado ? 'verde' : opp.etapa === 'sin-interes' ? 'rojo' : 'neutro'}>{nombreEtapa(opp.etapa)}</Etiqueta>
              </div>
              <dl className="mt-2 text-[14px]">
                {[
                  ['Referencia', opp.ref ?? 'Se genera al autorizar'],
                  ['Producto', producto(opp.productoId)?.nombre ?? '—'],
                  ['Origen', opp.campana],
                  ['Autorización de contacto', opp.autorizado ? 'Otorgada por el socio' : 'Pendiente'],
                  ['Asesor asignado', opp.asesor ?? 'Sin asignar'],
                  ...filasSimulacion(opp.sim).slice(-3),
                  ...(opp.cotizaciones?.length ? [['Cotizaciones solicitadas', opp.cotizaciones.map((c) => producto(c.productoId).nombre).join(', ')]] : []),
                ].map(([k, v]) => (
                  <div key={k} className="flex items-baseline justify-between gap-3 border-b border-[#EEF2F5] py-1.5 last:border-0">
                    <dt className="text-muted">{k}</dt>
                    <dd key={String(v)} className="tn-campo num rounded px-1 text-right font-semibold text-ink">{v}</dd>
                  </div>
                ))}
              </dl>
              <Btn variante="suave" tam="sm" icono={ArrowRight} className="mt-3" onClick={() => irOportunidad(opp.id)}>Abrir en oportunidades</Btn>
            </div>
          ) : (
            <Nota className="mt-3">Aún no hay registro: se crea cuando el socio responde. Sin su autorización, ningún asesor recibe sus datos.</Nota>
          )}
        </div>
      )}
    </div>
  )
}

export default function Conversaciones() {
  const { s, set, hacer, avisar, recorrido } = useTienda()
  const coop = s.ui.vista === 'coop'
  const perspectiva = coop ? s.ui.perspectiva : 'socio'
  const convs = Object.values(s.convs)
  const conv = s.convs[s.ui.convId] ?? null
  const { n, escribiendo, completo } = useRevelado(conv, recorrido?.rapido)
  const elegir = (id) => set((x) => ({ ...x, ui: { ...x.ui, convId: id } }))
  const decir = (texto) => completo && hacer(E.enviar, conv.id, { texto })
  const ultimo = conv && completo ? conv.mensajes[conv.mensajes.length - 1] : null
  const voz = conv && producto(conv.productoId)?.activo === 'vehículo' ? () => { hacer(E.enviar, conv.id, { texto: NOTA_DE_VOZ.texto, voz: NOTA_DE_VOZ.duracion }); avisar('Nota de voz de ejemplo: la transcripción es una muestra, no un servicio en vivo.') } : () => avisar('La nota de voz de ejemplo está disponible en las conversaciones de crédito vehicular.')

  const lista = (
    <aside className="flex min-h-0 flex-col gap-4 overflow-y-auto lg:pr-1" data-lista-conversaciones>
      <div>
        <h2 className="text-[13px] font-bold uppercase tracking-[0.06em] text-muted">Conversaciones</h2>
        <div className="mt-2 space-y-1">
          <button type="button" onClick={() => set(abrirAndres)} data-abrir-andres className={`block w-full rounded-lg px-3 py-2 text-left transition-colors ${conv?.socio.n === 0 ? 'bg-white shadow-sm ring-1 ring-tn/30' : 'hover:bg-white'}`}>
            <span className="block text-[15px] font-semibold text-ink">Andrés Torres</span>
            <span className="block truncate text-[13px] text-muted">Campaña · Crédito vehicular</span>
          </button>
          {convs.filter((c) => c.socio.n !== 0).map((c) => (
            <button key={c.id} type="button" onClick={() => elegir(c.id)} className={`block w-full rounded-lg px-3 py-2 text-left transition-colors ${conv?.id === c.id ? 'bg-white shadow-sm ring-1 ring-tn/30' : 'hover:bg-white'}`}>
              <span className="block text-[15px] font-semibold text-ink">{nombreCompleto(c.socio)}</span>
              <span className="block truncate text-[13px] text-muted">{producto(c.productoId)?.nombre ?? 'Sin producto aún'}{c.oportunidad ? ' · oportunidad' : c.baja ? ' · baja' : ''}</span>
            </button>
          ))}
        </div>
      </div>
      <div>
        <h2 className="text-[13px] font-bold uppercase tracking-[0.06em] text-muted">Otros escenarios</h2>
        <div className="mt-2 flex flex-wrap gap-1.5 lg:flex-col">
          {ESCENARIOS.map((e) => (
            <button key={e.id} type="button" onClick={() => hacer(E.abrirEscenario, e.id)} data-escenario={e.id} className={`rounded-lg px-3 py-1.5 text-left text-[14.5px] font-medium transition-colors ${conv?.id === `e-${e.id}` ? 'bg-white text-tn shadow-sm ring-1 ring-tn/30' : 'text-ink hover:bg-white'}`}>
              {e.titulo}
            </button>
          ))}
        </div>
      </div>
      {coop && (
        <div className="mt-auto border-t border-[#DCE3EA] pt-3">
          <Btn variante="linea" tam="sm" icono={CalendarClock} disabled={!convs.length} onClick={() => { hacer(E.simularDiaSiguiente); avisar('Día siguiente: el agente de seguimiento revisó cada conversación.') }} data-dia-siguiente className="w-full">
            Simular el día siguiente
          </Btn>
          <Nota className="mt-1.5">Solo escribe a quien mostró interés y no pidió la baja.</Nota>
        </div>
      )}
    </aside>
  )

  return (
    <div className="mx-auto max-w-[1440px] px-5 py-4 sm:px-8" data-conversaciones>
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3">
        <div className="min-w-0">
          <h1 className="text-[22px] font-extrabold text-tn-deep">{conv ? `Conversación con ${nombreCompleto(conv.socio)}` : 'Conversaciones por WhatsApp'}</h1>
          <p className="text-[14px] text-muted">Simulación guiada: el agente interpreta frases frecuentes en español. No es un servicio de IA en vivo ni WhatsApp real.</p>
        </div>
        {coop && <Segmento opciones={PERSPECTIVAS} valor={perspectiva} onChange={(v) => set((x) => ({ ...x, ui: { ...x.ui, perspectiva: v } }))} />}
      </div>

      <div className={`grid gap-5 lg:h-[calc(100dvh-var(--tn-alto,170px))] lg:min-h-[400px] lg:grid-rows-[minmax(0,1fr)] ${perspectiva === 'socio' ? 'lg:grid-cols-[230px_minmax(0,1fr)]' : 'lg:grid-cols-[230px_minmax(340px,400px)_minmax(0,1fr)]'}`}>
        {lista}
        {conv ? (
          <>
            <Telefono
              key={conv.id}
              className={`h-[640px] w-full max-w-[400px] justify-self-center lg:h-full ${perspectiva === 'socio' ? 'lg:max-w-[420px]' : ''}`}
              mensajes={conv.mensajes.slice(0, n)}
              escribiendo={escribiendo}
              botones={ultimo?.de === 'agente' ? (ultimo.botones ?? []) : []}
              onBoton={(b) => hacer(E.enviar, conv.id, { boton: b.id, texto: b.texto })}
              onTexto={(t) => completo && hacer(E.enviar, conv.id, { texto: t })}
              onVoz={voz}
              onDoc={() => conv.sim && descargarSimulacion(conv.sim, producto(conv.sim.productoId), nombreCompleto(conv.socio))}
              sugerencia={completo ? conv.sugerencia : null}
              inactivo={!completo}
              estado={conv.baja ? 'Promociones desactivadas' : 'Cuenta de empresa'}
            />
            {perspectiva !== 'socio' && <PanelAgente conv={conv} n={n} perspectiva={perspectiva} decir={decir} irOportunidad={(id) => set((x) => E.ir(x, 'oportunidades', { oppId: id }))} />}
          </>
        ) : (
          <div className="grid place-items-center rounded-2xl border border-dashed border-[#CBD5DF] bg-white p-10 text-center lg:col-span-2">
            <div className="max-w-[440px]">
              <p className="titulo text-[22px] font-bold text-ink">Elija una conversación</p>
              <p className="mt-2 text-[15.5px] leading-relaxed text-muted">Abra la conversación de Andrés Torres, que recibió la campaña de crédito vehicular, o pruebe otro escenario: vivienda, plazo fijo, ahorro escolar, microempresa o seguro.</p>
              <Btn className="mt-5" onClick={() => set(abrirAndres)}>Abrir la conversación de Andrés</Btn>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
