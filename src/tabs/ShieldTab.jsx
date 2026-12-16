import { useEffect, useRef, useState } from 'react'
import { Check, Headset, Lock, ShieldCheck, TriangleAlert } from 'lucide-react'
import AgentHeader from '../components/Pipeline.jsx'
import CoreWindow from '../components/CoreWindow.jsx'
import Phone from '../components/Phone.jsx'
import { StepTitle } from '../components/ui.jsx'
import { useAgent } from '../agent/AgentContext.jsx'
import { ACCIONES, ALERTA, CASO, ETAPAS, IMPACTO, INTERCEPTADA as T, RECIENTES, SOCIO, TICKET } from '../data/shield.js'

const CORE_TABS = [{ id: 'mon', label: 'Movimientos en vivo' }, { id: 'dis', label: 'Celulares del socio' }, { id: 'can', label: 'Canales' }]
const RETENCION = 120 // segundos que el dinero queda en pausa

export default function ShieldTab() {
  const [fase, setFase] = useState('inicio') // inicio | detectada | retenida | bloqueada | liberada
  const [senales, setSenales] = useState(0)
  const [segundos, setSegundos] = useState(RETENCION)
  const [msgs, setMsgs] = useState([])
  const [preguntando, setPreguntando] = useState(false)
  const [acciones, setAcciones] = useState(0)
  const [protegido, setProtegido] = useState(false)
  const [ticket, setTicket] = useState(false)
  const responder = useRef(null)
  const agent = useAgent('escudo', { needs: 'tables' })

  // Cuenta regresiva real mientras el dinero está en pausa (se congela si el presentador se detiene a explicar).
  const enPausa = agent.phase === 'paused'
  useEffect(() => {
    if (fase !== 'retenida' || enPausa) return
    const t = setInterval(() => setSegundos((s) => Math.max(0, s - 1)), 1000)
    return () => clearInterval(t)
  }, [fase, enPausa])

  const play = () => {
    setFase('inicio')
    setSenales(0)
    setSegundos(RETENCION)
    setMsgs([])
    setPreguntando(false)
    setAcciones(0)
    setProtegido(false)
    setTicket(false)
    agent.start(async (a) => {
      await a.stage(1, `Alguien pide transferir ${T.monto} desde la cuenta de Patricio. El agente revisa si es normal…`)
      setFase('detectada')
      await a.go('trx', 'revisando')
      await a.wait(900)
      for (const [i, s] of T.senales.entries()) {
        a.say(`Señal ${i + 1} de ${T.senales.length}: ${s.titulo.toLowerCase()}. ${s.detalle}.`)
        await a.observar(`senal-${s.id}`, 'revisando', 0)
        setSenales(i + 1)
        await a.wait(1000)
      }
      await a.evidencia(700) // las cuatro señales juntas

      await a.stage(2, 'El agente pone el dinero en pausa: no sale de la cuenta hasta confirmar con el socio…', 'El agente encontró 4 señales de que esta transferencia no la está haciendo Patricio.')
      await a.go('sello', 'pausando')
      await a.click()
      setFase('retenida')
      await a.wait(1400)

      await a.stage(3, 'El agente le escribe a Patricio por WhatsApp para preguntarle si fue él…', 'El dinero quedó en pausa por 2 minutos. Sigue en la cuenta de Patricio.')
      await a.go('telefono-escudo', 'escribiendo al socio')
      setMsgs([{ id: 'alerta', from: 'in', text: ALERTA, time: '22:41' }])
      await a.wait(900)
      setPreguntando(true)
      a.hide()
      a.say('Esperando la respuesta de Patricio. Pulse un botón en el teléfono para responder por él.')
      const respuesta = await Promise.race([new Promise((r) => (responder.current = r)), a.wait(7000).then(() => 'no')])
      responder.current = null
      setPreguntando(false)
      setMsgs((m) => [...m, { id: 'resp', from: 'out', text: respuesta === 'no' ? 'No fui yo, bloquéenla' : 'Sí, fui yo', time: '22:42' }])
      await a.wait(900)

      if (respuesta === 'si') {
        setFase('liberada')
        setMsgs((m) => [...m, { id: 'fin', from: 'in', text: 'Gracias por confirmar. Su transferencia ya está en camino.', time: '22:42' }])
        a.done('Patricio confirmó que fue él: la transferencia siguió su curso sin molestias')
        return
      }

      await a.stage(4, 'Patricio dice que no fue él: el agente cancela la transferencia y protege la cuenta…', 'Patricio respondió que él no hizo esa transferencia.')
      await a.go('trx', 'cancelando')
      await a.click()
      setFase('bloqueada')
      setAcciones(1)
      a.say('Transferencia cancelada: los $3,800 nunca salieron de la cuenta.')
      await a.wait(1300)
      await a.go('accion-canal', 'cerrando el acceso')
      setAcciones(2)
      a.say('El celular del estafador queda desconectado y la clave robada, suspendida.')
      await a.wait(1400)
      setProtegido(true)
      setMsgs((m) => [...m, { id: 'fin', from: 'in', text: 'Listo, Patricio. Cancelamos la transferencia y su dinero está seguro. Un asesor le llamará en unos minutos.', time: '22:42' }])
      await a.wait(1300)
      a.say('El agente avisa a un asesor para que llame a Patricio y le dé una clave nueva.')
      await a.go('ticket', 'avisando al asesor')
      setTicket(true)
      await a.wait(1200)
      a.done('$3,800 protegidos · la estafa se detuvo antes de que saliera el dinero')
    })
  }

  const mm = String(Math.floor(segundos / 60)).padStart(2, '0')
  const ss = String(segundos % 60).padStart(2, '0')
  const estado = { inicio: null, detectada: ['amber', 'En revisión'], retenida: ['amber', `Dinero en pausa · ${mm}:${ss}`], bloqueada: ['red', 'Cancelada'], liberada: ['green', 'Aprobada'] }[fase]
  const sospecha = T.sospecha[senales]

  // Mientras el agente trabaja, lo que aún no toca queda atenuado para guiar la mirada.
  const enCurso = agent.phase === 'running' || agent.phase === 'paused'
  const tenue = (n) => `transition-[opacity,filter] duration-500 ${enCurso && agent.state.stage < n ? 'opacity-35 saturate-50' : ''}`

  return (
    <div className="space-y-4">
      <AgentHeader agent={agent} onPlay={play} title="Escudo Anti-Estafas" description={`El agente vigila la cuenta de ${SOCIO} y detiene una estafa antes de que salga el dinero`} stages={ETAPAS} impact={IMPACTO} />

      <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50/60 px-4 py-3">
        <TriangleAlert size={18} className="mt-0.5 shrink-0 text-amber-600" aria-hidden />
        <p className="text-[16px] leading-snug text-zinc-700">
          <span className="font-semibold text-ink">{CASO.titulo}.</span> {CASO.texto}
        </p>
      </div>

      <div className="grid items-start gap-4 md:grid-cols-[minmax(0,1fr)_236px] xl:grid-cols-[minmax(0,1fr)_236px_minmax(0,286px)]">
        <div className={`min-w-0 ${tenue(1)}`}>
        <StepTitle n="1">Lo que ve el agente en la cuenta</StepTitle>
        <CoreWindow url="core.coacpolitecnica.fin.ec/seguridad/monitor" tabs={CORE_TABS} active="mon">
          <ul>
            {RECIENTES.map((r) => (
              <li key={r.hora} className="flex items-center gap-3 border-b border-zinc-100 px-3.5 py-2.5 text-[14px]">
                <span className="num text-[13px] text-zinc-600">{r.hora}</span>
                <span className="min-w-0 flex-1">
                  <span className="font-medium text-ink">{r.detalle}</span> <span className="text-muted">· {r.canal}</span>
                </span>
                <span className="num text-ink">{r.monto}</span>
                <span className="flex items-center gap-1 whitespace-nowrap text-[13px] font-medium text-emerald-700">
                  <Check size={13} strokeWidth={2.5} aria-hidden /> Normal
                </span>
              </li>
            ))}
          </ul>

          {fase === 'inicio' ? (
            <p className="px-4 py-10 text-center text-[14px] text-muted">Hasta ahora, todos los movimientos de Patricio son los de siempre. El agente sigue vigilando.</p>
          ) : (
            <div data-agent="trx" className={`animate-rise m-3 rounded-lg border-2 p-3.5 transition-colors duration-300 ${agent.on('trx') ? 'agent-focus' : ''} ${fase === 'bloqueada' ? 'border-red-300 bg-red-50/50' : fase === 'liberada' ? 'border-emerald-300 bg-emerald-50/40' : 'border-amber-300 bg-amber-50/50'}`}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="flex items-center gap-1.5 text-[13px] font-medium text-amber-800">
                    <TriangleAlert size={13} aria-hidden /> Transferencia sospechosa detectada · {T.id}
                  </p>
                  <p className={`num mt-1 text-[32px] font-semibold leading-none text-ink ${fase === 'bloqueada' ? 'line-through decoration-red-500 decoration-2' : ''}`}>{T.monto}</p>
                  <p className="mt-1 text-[13.5px] text-zinc-600">
                    <span className="num">{T.hora}</span> · {T.destino}
                  </p>
                </div>
                <span
                  data-agent="sello"
                  key={fase}
                  className={`stamp num whitespace-nowrap rounded-md border-2 bg-white px-2.5 py-1.5 text-[13px] font-semibold uppercase tracking-wider ${
                    estado[0] === 'red' ? 'border-red-600 text-red-700' : estado[0] === 'green' ? 'border-emerald-600 text-emerald-700' : 'border-amber-500 text-amber-700'
                  }`}
                  role="status"
                >
                  {estado[1]}
                </span>
              </div>

              <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                {T.senales.map((s, i) => {
                  const on = senales > i
                  return (
                    <li key={s.id} data-agent={`senal-${s.id}`} className={`flex items-start gap-2 rounded-md border bg-white px-2.5 py-2 transition-colors duration-200 ${agent.on(`senal-${s.id}`) ? 'agent-focus border-brand' : on ? 'border-amber-300' : 'border-zinc-200'}`}>
                      <span className={`mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full ${on ? 'bg-amber-500 text-white' : 'bg-zinc-100 text-zinc-300'}`}>
                        <TriangleAlert size={9} aria-hidden />
                      </span>
                      <span className="min-w-0">
                        <span className={`block text-[13.5px] font-medium leading-snug ${on ? 'text-ink' : 'text-zinc-400'}`}>{s.titulo}</span>
                        <span className={`block text-[12.5px] leading-snug ${on ? 'text-zinc-600' : 'text-zinc-300'}`}>{s.detalle}</span>
                      </span>
                    </li>
                  )
                })}
              </ul>
              <div className="mt-3 flex items-center gap-3">
                <span className="whitespace-nowrap text-[13.5px] font-medium text-muted">¿Qué tan sospechosa es?</span>
                <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-white">
                  <span className="block h-full rounded-full bg-red-600 transition-[width] duration-500 ease-out" style={{ width: `${sospecha.pct}%` }} />
                </span>
                <span className={`w-[72px] whitespace-nowrap text-right text-[14.5px] font-semibold ${senales >= 3 ? 'text-red-700' : 'text-ink'}`}>{sospecha.nivel}</span>
              </div>
            </div>
          )}
        </CoreWindow>
        </div>

        <div className={tenue(3)}>
        <StepTitle n="2">Lo que recibe Patricio</StepTitle>
        <div data-agent="telefono-escudo" className={agent.on('telefono-escudo') ? 'agent-focus !rounded-[36px]' : ''}>
          <Phone name="Coop. Politécnica" initials="CP" status="cuenta oficial" messages={msgs} scrollKey={`${preguntando}`} className="h-[480px] max-w-[236px]">
            {preguntando && (
              <div className="animate-rise space-y-1 pt-0.5">
                <button type="button" onClick={() => responder.current?.('si')} className="block w-full rounded-lg bg-white px-2 py-2 text-center text-[13px] font-medium text-sky-700 shadow-sm transition-colors hover:bg-sky-50">
                  Sí, fui yo
                </button>
                <button type="button" onClick={() => responder.current?.('no')} className="block w-full rounded-lg bg-white px-2 py-2 text-center text-[13px] font-semibold text-red-700 shadow-sm transition-colors hover:bg-red-50">
                  No fui yo, bloquéenla
                </button>
              </div>
            )}
            {!msgs.length && <p className="mx-auto mt-6 max-w-[85%] text-center text-[12px] leading-snug text-zinc-500">Celular de Patricio. Aún no sabe lo que está pasando.</p>}
          </Phone>
        </div>
        </div>

        <div className={`space-y-3 md:col-span-2 xl:col-span-1 ${tenue(4)}`}>
          <StepTitle n="3">Cómo queda protegido</StepTitle>
          {!acciones && fase !== 'liberada' && <p className="rounded-xl border border-dashed border-zinc-200 px-4 py-6 text-center text-[14px] text-muted">Si Patricio responde que no fue él, aquí se verá cómo el agente protege su cuenta.</p>}
          {fase === 'liberada' && <p className="animate-rise rounded-xl border border-emerald-200 bg-emerald-50/60 px-4 py-3 text-[14px] font-medium text-emerald-800">Patricio confirmó que fue él. La transferencia siguió su curso y no se le molestó más.</p>}

          {ACCIONES.slice(0, acciones).map((x) => (
            <div key={x.id} data-agent={`accion-${x.id}`} className={`animate-rise flex items-start gap-2.5 rounded-xl border bg-white p-3 ${agent.on(`accion-${x.id}`) ? 'agent-focus border-brand' : 'border-zinc-200'}`}>
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-zinc-100 text-ink">
                <Lock size={14} strokeWidth={1.75} aria-hidden />
              </span>
              <span>
                <span className="block text-[14.5px] font-semibold leading-snug text-ink">{x.titulo}</span>
                <span className="block text-[13.5px] leading-snug text-zinc-600">{x.detalle}</span>
              </span>
            </div>
          ))}

          {protegido && (
            <div className="animate-rise rounded-xl border-2 border-emerald-600 bg-emerald-50 px-4 py-3.5 text-center" role="status">
              <ShieldCheck size={22} className="mx-auto text-emerald-700" aria-hidden />
              <p className="num mt-1 text-[28px] font-semibold leading-tight text-emerald-800">$3,800 PROTEGIDOS</p>
              <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-emerald-700">Estafa detenida</p>
            </div>
          )}

          <div data-agent="ticket" className={`rounded-xl ${agent.on('ticket') ? 'agent-focus' : ''}`}>
            {ticket && (
              <article className="animate-rise rounded-xl border border-zinc-200 bg-white p-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="flex items-center gap-1.5 text-[14px] font-semibold text-ink">
                    <Headset size={14} strokeWidth={1.75} aria-hidden /> Aviso a un asesor
                  </p>
                  <span className="num text-[12px] text-muted">{TICKET.id}</span>
                </div>
                <p className="mt-1 text-[13.5px] leading-snug text-zinc-600">{TICKET.texto}</p>
                <p className="mt-1.5 inline-block rounded-md bg-red-50 px-1.5 py-0.5 text-[12.5px] font-medium text-red-700">Urgente · llamarlo en 10 minutos</p>
              </article>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
