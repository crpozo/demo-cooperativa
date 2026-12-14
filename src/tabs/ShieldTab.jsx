import { useEffect, useRef, useState } from 'react'
import { Check, Headset, Lock, ShieldCheck, TriangleAlert } from 'lucide-react'
import AgentHeader from '../components/Pipeline.jsx'
import CoreWindow from '../components/CoreWindow.jsx'
import Phone from '../components/Phone.jsx'
import { useAgent } from '../agent/AgentContext.jsx'
import { ACCIONES, ALERTA, ETAPAS, IMPACTO, INTERCEPTADA as T, RECIENTES, SOCIO, TICKET } from '../data/shield.js'

const CORE_TABS = [{ id: 'mon', label: 'Monitor en vivo' }, { id: 'dis', label: 'Dispositivos' }, { id: 'can', label: 'Canales' }]
const RETENCION = 120 // segundos de retención preventiva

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

  // Cuenta regresiva real mientras la transferencia está retenida.
  useEffect(() => {
    if (fase !== 'retenida') return
    const t = setInterval(() => setSegundos((s) => Math.max(0, s - 1)), 1000)
    return () => clearInterval(t)
  }, [fase])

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
      a.stage(1, `Transferencia saliente de ${T.monto} a las ${T.hora}: evaluando el riesgo…`)
      setFase('detectada')
      await a.go('trx', 'interceptando')
      await a.wait(500)
      for (const [i, s] of T.senales.entries()) {
        await a.go(`senal-${s.id}`, 'evaluando')
        setSenales(i + 1)
        await a.wait(160)
      }

      a.stage(2, 'Riesgo alto: retención preventiva de 2 minutos antes del débito…')
      await a.go('sello', 'reteniendo')
      await a.click()
      setFase('retenida')
      await a.wait(900)

      a.stage(3, 'Consultando al socio por WhatsApp…')
      await a.go('telefono-escudo', 'alertando')
      setMsgs([{ id: 'alerta', from: 'in', text: ALERTA, time: '22:41' }])
      setPreguntando(true)
      a.say('Esperando la respuesta del socio (puedes pulsar un botón en el teléfono)…')
      const respuesta = await Promise.race([new Promise((r) => (responder.current = r)), a.wait(3200).then(() => 'no')])
      responder.current = null
      setPreguntando(false)
      setMsgs((m) => [...m, { id: 'resp', from: 'out', text: respuesta === 'no' ? 'No, bloquear ahora' : 'Sí, fui yo', time: '22:42' }])
      await a.wait(500)

      if (respuesta === 'si') {
        setFase('liberada')
        setMsgs((m) => [...m, { id: 'fin', from: 'in', text: 'Gracias por confirmar. Liberamos tu transferencia.', time: '22:42' }])
        a.done('Transferencia liberada: el socio confirmó que fue él')
        return
      }

      a.stage(4, 'El socio no la reconoce: bloqueando y protegiendo la cuenta…')
      await a.go('trx', 'bloqueando')
      await a.click()
      setFase('bloqueada')
      setAcciones(1)
      await a.wait(600)
      await a.go('accion-canal', 'congelando canal')
      setAcciones(2)
      await a.wait(700)
      setProtegido(true)
      setMsgs((m) => [...m, { id: 'fin', from: 'in', text: 'Listo. Bloqueamos la transferencia y tu dinero está seguro. Un asesor te llamará en unos minutos.', time: '22:42' }])
      await a.wait(700)
      await a.go('ticket', 'creando ticket')
      setTicket(true)
      await a.wait(600)
      a.done('$3,800 protegidos · estafa detenida antes del débito')
    })
  }

  const mm = String(Math.floor(segundos / 60)).padStart(2, '0')
  const ss = String(segundos % 60).padStart(2, '0')
  const estado = { inicio: null, detectada: ['amber', 'En evaluación'], retenida: ['amber', `Retención preventiva · ${mm}:${ss}`], bloqueada: ['red', 'Bloqueada'], liberada: ['green', 'Liberada'] }[fase]

  return (
    <div className="space-y-4">
      <AgentHeader agent={agent} onPlay={play} title="Escudo Anti-Estafas" description="Alertas activas contra estafas a socios · seguridad en tiempo real" stages={ETAPAS} impact={IMPACTO} />

      <div className="grid items-start gap-4 md:grid-cols-[minmax(0,1fr)_236px] xl:grid-cols-[minmax(0,1fr)_236px_minmax(0,286px)]">
        <CoreWindow url="core.coacpolitecnica.fin.ec/seguridad/monitor" tabs={CORE_TABS} active="mon">
          <ul>
            {RECIENTES.map((r) => (
              <li key={r.hora} className="flex items-center gap-3 border-b border-zinc-100 px-3.5 py-2.5 text-[12.5px]">
                <span className="num text-[11.5px] text-zinc-600">{r.hora}</span>
                <span className="min-w-0 flex-1">
                  <span className="font-medium text-ink">{r.detalle}</span> <span className="text-muted">· {r.canal}</span>
                </span>
                <span className="num text-ink">{r.monto}</span>
                <Check size={13} strokeWidth={2.5} className="text-emerald-600" aria-label="Sin riesgo" />
              </li>
            ))}
          </ul>

          {fase === 'inicio' ? (
            <p className="px-4 py-10 text-center text-[12.5px] text-muted">Monitoreando las operaciones de {SOCIO} en tiempo real. Sin alertas.</p>
          ) : (
            <div data-agent="trx" className={`animate-rise m-3 rounded-lg border-2 p-3.5 transition-colors duration-300 ${agent.on('trx') ? 'agent-focus' : ''} ${fase === 'bloqueada' ? 'border-red-300 bg-red-50/50' : fase === 'liberada' ? 'border-emerald-300 bg-emerald-50/40' : 'border-amber-300 bg-amber-50/50'}`}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="flex items-center gap-1.5 text-[11.5px] font-medium text-amber-800">
                    <TriangleAlert size={13} aria-hidden /> Transferencia saliente interceptada · {T.id}
                  </p>
                  <p className={`num mt-1 text-[28px] font-semibold leading-none text-ink ${fase === 'bloqueada' ? 'line-through decoration-red-500 decoration-2' : ''}`}>{T.monto}</p>
                  <p className="mt-1 text-[12px] text-zinc-600">
                    <span className="num">{T.hora}</span> · {T.destino}
                  </p>
                </div>
                <span
                  data-agent="sello"
                  key={fase}
                  className={`stamp num whitespace-nowrap rounded-md border-2 bg-white px-2.5 py-1.5 text-[11.5px] font-semibold uppercase tracking-wider ${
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
                        <span className={`block text-[12px] font-medium leading-snug ${on ? 'text-ink' : 'text-zinc-400'}`}>{s.titulo}</span>
                        <span className={`block text-[11px] leading-snug ${on ? 'text-zinc-600' : 'text-zinc-300'}`}>{s.detalle}</span>
                      </span>
                    </li>
                  )
                })}
              </ul>
              <div className="mt-3 flex items-center gap-3">
                <span className="whitespace-nowrap text-[11.5px] font-medium text-muted">Riesgo</span>
                <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-white">
                  <span className="block h-full rounded-full bg-red-600 transition-[width] duration-500 ease-out" style={{ width: `${[0, 31, 58, 79, 94][senales]}%` }} />
                </span>
                <span className="num w-10 text-right text-[13px] font-semibold text-ink">{[0, 31, 58, 79, 94][senales]}</span>
              </div>
            </div>
          )}
        </CoreWindow>

        <div data-agent="telefono-escudo" className={agent.on('telefono-escudo') ? 'agent-focus !rounded-[36px]' : ''}>
          <Phone name="Coop. Politécnica" initials="CP" status="cuenta oficial" messages={msgs} scrollKey={`${preguntando}`} className="h-[480px] max-w-[236px]">
            {preguntando && (
              <div className="animate-rise space-y-1 pt-0.5">
                <button type="button" onClick={() => responder.current?.('si')} className="block w-full rounded-lg bg-white px-2 py-2 text-center text-[11.5px] font-medium text-sky-700 shadow-sm transition-colors hover:bg-sky-50">
                  Sí, fui yo
                </button>
                <button type="button" onClick={() => responder.current?.('no')} className="block w-full rounded-lg bg-white px-2 py-2 text-center text-[11.5px] font-semibold text-red-700 shadow-sm transition-colors hover:bg-red-50">
                  No, bloquear ahora
                </button>
              </div>
            )}
            {!msgs.length && <p className="mx-auto mt-6 max-w-[85%] text-center text-[10.5px] leading-snug text-zinc-500">Teléfono de {SOCIO}. Sin mensajes nuevos.</p>}
          </Phone>
        </div>

        <div className="space-y-3 md:col-span-2 xl:col-span-1">
          <p className="font-mono text-[10.5px] font-medium uppercase tracking-[0.1em] text-muted">Acción y respaldo</p>
          {!acciones && fase !== 'liberada' && <p className="rounded-xl border border-dashed border-zinc-200 px-4 py-6 text-center text-[12.5px] text-muted">Las acciones de protección aparecen aquí si el socio no reconoce la operación.</p>}
          {fase === 'liberada' && <p className="animate-rise rounded-xl border border-emerald-200 bg-emerald-50/60 px-4 py-3 text-[12.5px] font-medium text-emerald-800">El socio confirmó la operación. La transferencia se liberó sin fricción.</p>}

          {ACCIONES.slice(0, acciones).map((x) => (
            <div key={x.id} data-agent={`accion-${x.id}`} className={`animate-rise flex items-start gap-2.5 rounded-xl border bg-white p-3 ${agent.on(`accion-${x.id}`) ? 'agent-focus border-brand' : 'border-zinc-200'}`}>
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-zinc-100 text-ink">
                <Lock size={14} strokeWidth={1.75} aria-hidden />
              </span>
              <span>
                <span className="block text-[13px] font-semibold leading-snug text-ink">{x.titulo}</span>
                <span className="block text-[12px] leading-snug text-zinc-600">{x.detalle}</span>
              </span>
            </div>
          ))}

          {protegido && (
            <div className="animate-rise rounded-xl border-2 border-emerald-600 bg-emerald-50 px-4 py-3.5 text-center" role="status">
              <ShieldCheck size={22} className="mx-auto text-emerald-700" aria-hidden />
              <p className="num mt-1 text-[22px] font-semibold leading-tight text-emerald-800">$3,800 PROTEGIDOS</p>
              <p className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.12em] text-emerald-700">Estafa detenida</p>
            </div>
          )}

          <div data-agent="ticket" className={`rounded-xl ${agent.on('ticket') ? 'agent-focus' : ''}`}>
            {ticket && (
              <article className="animate-rise rounded-xl border border-zinc-200 bg-white p-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="flex items-center gap-1.5 text-[12.5px] font-semibold text-ink">
                    <Headset size={14} strokeWidth={1.75} aria-hidden /> Contact Center 24 h
                  </p>
                  <span className="num text-[10.5px] text-muted">{TICKET.id}</span>
                </div>
                <p className="mt-1 text-[12px] leading-snug text-zinc-600">{TICKET.texto}</p>
                <p className="mt-1.5 inline-block rounded-md bg-red-50 px-1.5 py-0.5 text-[11px] font-medium text-red-700">Prioridad alta · llamar en 10 min</p>
              </article>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
