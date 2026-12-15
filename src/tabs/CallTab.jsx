import { useEffect, useMemo, useRef, useState } from 'react'
import { Check, Headphones, Mic, PhoneCall, PhoneOff, UserRound, Volume2 } from 'lucide-react'
import { Card, PageHeader, Pill, StepTitle } from '../components/ui.jsx'
import { buildCaso } from '../voice/callConfig.js'
import { useVoiceAgent } from '../voice/useVoiceAgent.js'
import { fmtUSD } from '../lib/format.js'
import Orquesta, { LineaTecnica } from '../components/Orquesta.jsx'
import { useAgentShell } from '../agent/AgentContext.jsx'

/**
 * Llamada real de cobranza preventiva: el agente de voz llama al socio y el visitante
 * contesta por el micrófono. Las herramientas del agente se resuelven aquí, con los datos de la demo.
 */
export default function CallTab({ visible }) {
  const caso = useMemo(() => buildCaso(), [])
  const [entendido, setEntendido] = useState({})
  const [resultado, setResultado] = useState(null) // { tipo: 'acuerdo' | 'gestor', ... }
  const fin = useRef(null)
  const { report, emitir, tecnico } = useAgentShell()
  // Eventos reales de la llamada para el flujo de agentes y la vista técnica.
  const vivo = (n, extra) => emitir('llamada', { n, vivo: true, ...extra })

  const onToolCall = (name, args) => {
    if (name === 'consultar_historial') {
      setEntendido((e) => ({ ...e, historial: `${caso.puntuales} cuotas pagadas a tiempo` }))
      vivo(2, { tipo: 'herramienta', nombre, texto: `${caso.puntuales} cuotas puntuales · puede acordar hasta el ${caso.limite}` })
      agent.note(`Historial consultado · ${caso.puntuales} cuotas puntuales · puede acordar hasta el ${caso.limite}`)
      return { cuotas_puntuales: caso.puntuales, dias_de_atraso: caso.diasMora, cuota_usd: caso.cuota, politica: caso.politica, fecha_maxima: caso.limite, recargo_si_cumple_usd: 0 }
    }
    if (name === 'registrar_acuerdo') {
      const id = `AC-${String(Math.floor(1000 + Math.random() * 9000))}`
      setEntendido((e) => ({ ...e, motivo: args.motivo, fecha: args.fecha_pago }))
      setResultado({ tipo: 'acuerdo', id, fecha: args.fecha_pago })
      vivo(3, { tipo: 'herramienta', nombre, args: `"${args.fecha_pago}"`, texto: `Acuerdo ${id} registrado, sin recargo` })
      agent.note(`Acuerdo ${id} registrado en el sistema · pago el ${args.fecha_pago} · sin recargo`)
      return { acuerdo_id: id, fecha_pago: args.fecha_pago, monto_usd: caso.cuota, recargo_usd: 0, confirmacion_por_whatsapp: true }
    }
    if (name === 'derivar_a_gestor') {
      setEntendido((e) => ({ ...e, motivo: args.motivo ?? e.motivo, pedido: args.pedido }))
      setResultado({ tipo: 'gestor', pedido: args.pedido })
      vivo(3, { tipo: 'herramienta', nombre, texto: 'Caso derivado a un gestor de cobranza' })
      agent.note('Caso derivado a un gestor de cobranza · llamará mañana')
      return { derivado: true, un_asesor_llamara: 'mañana' }
    }
    return { error: `Herramienta desconocida: ${name}` }
  }

  const agent = useVoiceAgent({ onToolCall })
  const { status, error, messages, partial, agentSpeaking } = agent
  const live = status === 'live'
  const connecting = status === 'connecting'

  useEffect(() => {
    const box = fin.current?.parentElement
    if (box) box.scrollTo({ top: box.scrollHeight, behavior: 'smooth' })
  }, [messages.length, partial])

  // Si el presentador cambia de sección, la llamada se cuelga: no queda un micrófono abierto.
  useEffect(() => {
    if (!visible && (live || connecting)) agent.stop()
  }, [visible]) // eslint-disable-line react-hooks/exhaustive-deps

  const llamar = () => {
    setEntendido({})
    setResultado(null)
    emitir('llamada', { tipo: 'inicio', n: 0, vivo: true })
    vivo(1, { tipo: 'etapa', texto: 'Llamada iniciada: micrófono y voz reales' })
    agent.start()
  }

  const estado = connecting ? 'Conectando la llamada…' : live ? (agentSpeaking ? 'El agente está hablando' : 'El agente le escucha: hable ahora') : status === 'error' ? 'No se pudo conectar' : messages.length ? 'Llamada terminada' : 'Lista para empezar'
  // Estado del flujo de agentes, derivado de lo que realmente pasa en la llamada.
  const fase = connecting || live ? 'running' : !messages.length ? 'idle' : resultado?.tipo === 'gestor' ? 'awaiting' : 'done'
  const etapa = resultado ? 3 : entendido.historial ? 2 : 1
  useEffect(() => {
    report('llamada', { phase: fase, stage: fase === 'idle' ? 0 : etapa, status: estado })
    if (fase === 'done' || fase === 'awaiting') vivo(etapa, { tipo: fase === 'done' ? 'fin' : 'aprobacion', texto: 'Llamada terminada' })
  }, [fase, etapa]) // eslint-disable-line react-hooks/exhaustive-deps

  const filas = [
    ['Historial del socio', entendido.historial],
    ['Motivo del atraso', entendido.motivo],
    ['Fecha de pago acordada', entendido.fecha],
    ...(entendido.pedido ? [['Pedido especial', entendido.pedido]] : []),
  ]

  return (
    <div className="space-y-4">
      <PageHeader
        title="Llamada en vivo con el agente"
        description="Cobranza preventiva por teléfono: el agente llama, escucha y responde con voz. Usted hace de socio."
        right={<Pill tone="green" icon={Mic}>Voz real</Pill>}
      />

      <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,340px)]">
        <Card className="flex items-start gap-3 p-4">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-brand-tint text-brand">
            <UserRound size={18} strokeWidth={1.75} aria-hidden />
          </span>
          <div className="min-w-0 text-[16px] leading-snug text-zinc-700">
            <p>
              <span className="font-semibold text-ink">Usted es {caso.socio}.</span> Su cuota de <span className="num font-semibold text-ink">{fmtUSD(caso.cuota, true)}</span> venció hace {caso.diasMora} días y la Cooperativa le llama para ayudarle a ponerse al día.
            </p>
            <p className="mt-1 text-[14.5px] text-muted">Conteste como lo haría un socio. Por ejemplo: «Sí, soy yo. Tuve un atraso con un cliente, puedo pagar el viernes».</p>
          </div>
        </Card>
        <Card className="flex items-center justify-between gap-3 p-4">
          <div className="min-w-0">
            <p className="text-[15px] font-semibold text-ink" aria-live="polite">
              {estado}
            </p>
            <p className="mt-0.5 flex items-center gap-1.5 text-[13.5px] text-muted">
              <Headphones size={13} aria-hidden /> Mejor con audífonos, para que el agente no se escuche a sí mismo.
            </p>
          </div>
          {live || connecting ? (
            <button type="button" onClick={agent.stop} className="inline-flex h-11 shrink-0 items-center gap-2 whitespace-nowrap rounded-full bg-red-600 px-5 text-[16px] font-semibold text-white transition-colors hover:bg-red-700">
              <PhoneOff size={16} aria-hidden /> Colgar
            </button>
          ) : (
            <button type="button" onClick={llamar} className="inline-flex h-11 shrink-0 items-center gap-2 whitespace-nowrap rounded-full bg-emerald-600 px-5 text-[16px] font-semibold text-white transition-colors hover:bg-emerald-700">
              <PhoneCall size={16} aria-hidden /> {messages.length ? 'Llamar de nuevo' : 'Iniciar llamada'}
            </button>
          )}
        </Card>
      </div>

      <Card className="px-4 py-3">
        <Orquesta demo="llamada" etapas={['Conversación', 'Historial y política', 'Registro']} />
      </Card>
      {tecnico && <LineaTecnica demo="llamada" />}

      {error && (
        <p role="alert" className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-[14.5px] text-amber-900">
          {error}
        </p>
      )}

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,340px)]">
        <div className="min-w-0">
          <StepTitle n="1">La conversación, palabra por palabra</StepTitle>
          <Card className="overflow-hidden">
            <div className={`flex items-center gap-2.5 border-b border-zinc-200 px-4 py-2.5 text-[14px] ${live ? 'bg-emerald-50/70 text-emerald-800' : 'bg-zinc-50 text-muted'}`}>
              {live && agentSpeaking ? <Volume2 size={15} aria-hidden /> : <Mic size={15} aria-hidden />}
              <span className="font-medium">{live ? (agentSpeaking ? 'Habla el agente' : 'Micrófono abierto') : 'Llamada telefónica'}</span>
              {live && (
                <span className="flex h-4 items-center gap-[2px]" aria-hidden>
                  {[6, 11, 8, 14, 9, 12, 7].map((h, i) => (
                    <i key={i} className="wave w-[2.5px] rounded-full bg-emerald-600" style={{ height: h, animationDelay: `${i * 90}ms` }} />
                  ))}
                </span>
              )}
              <span className="num ml-auto">{caso.operacion}</span>
            </div>
            <ol className="no-scrollbar flex h-[420px] flex-col gap-2.5 overflow-y-auto px-4 py-4">
              {!messages.length && !partial && (
                <li className="m-auto max-w-[420px] text-center text-[15px] leading-relaxed text-muted">
                  Pulse <span className="font-semibold text-ink">Iniciar llamada</span> y permita el micrófono. El agente saluda primero; después hable con normalidad, como en una llamada.
                </li>
              )}
              {messages.map((m, i) =>
                m.who === 's' ? (
                  <li key={i} className="animate-rise flex justify-center">
                    <span className="flex items-center gap-1.5 rounded-md border border-emerald-200 bg-emerald-50/70 px-2.5 py-1 text-[13.5px] font-medium text-emerald-800">
                      <Check size={13} strokeWidth={2.5} className="shrink-0" aria-hidden /> {m.text}
                    </span>
                  </li>
                ) : (
                  <li key={i} className={`animate-rise flex ${m.who === 'c' ? 'justify-end' : ''}`}>
                    <div className={`max-w-[82%] rounded-2xl px-3.5 py-2.5 text-[16px] leading-snug ${m.who === 'a' ? 'rounded-tl-sm bg-brand text-white' : 'rounded-tr-sm border border-zinc-200 bg-white text-ink'}`}>
                      <p className={`mb-0.5 text-[12.5px] font-medium ${m.who === 'a' ? 'text-white/70' : 'text-muted'}`}>{m.who === 'a' ? 'Agente de la Cooperativa' : 'Usted (socio)'}</p>
                      {m.text}
                    </div>
                  </li>
                ),
              )}
              {partial && (
                <li className="flex justify-end">
                  <div className="max-w-[82%] rounded-2xl rounded-tr-sm border border-dashed border-zinc-300 px-3.5 py-2.5 text-[16px] leading-snug text-zinc-500">{partial}</div>
                </li>
              )}
              <li ref={fin} aria-hidden />
            </ol>
          </Card>
        </div>

        <div className="min-w-0 space-y-3">
          <div>
            <StepTitle n="2">Lo que entendió el agente</StepTitle>
            <Card>
              <dl>
                {filas.map(([k, v]) => (
                  <div key={k} className="border-b border-zinc-100 px-4 py-2.5 last:border-0">
                    <dt className="text-[13px] font-medium text-muted">{k}</dt>
                    <dd className={`mt-0.5 text-[15px] ${v ? 'animate-rise font-medium text-ink' : 'text-zinc-300'}`}>{v || 'Pendiente'}</dd>
                  </div>
                ))}
              </dl>
            </Card>
          </div>

          <div>
            <StepTitle n="3">Lo que hizo en el sistema</StepTitle>
            {resultado?.tipo === 'acuerdo' ? (
              <div className="animate-rise rounded-xl border-2 border-emerald-600 bg-emerald-50 p-4" role="status">
                <p className="flex items-center gap-1.5 text-[15px] font-semibold text-emerald-800">
                  <Check size={16} strokeWidth={2.5} aria-hidden /> Acuerdo de pago registrado
                </p>
                <dl className="mt-2 space-y-1 text-[14.5px] text-zinc-700">
                  <Fila k="Acuerdo" v={resultado.id} mono />
                  <Fila k="Paga el" v={resultado.fecha} />
                  <Fila k="Monto" v={fmtUSD(caso.cuota, true)} mono />
                  <Fila k="Recargo por mora" v="$0.00 · exonerado" mono />
                </dl>
                <p className="mt-2 border-t border-emerald-200 pt-2 text-[13.5px] text-emerald-800">Confirmación enviada por WhatsApp (simulada).</p>
              </div>
            ) : resultado?.tipo === 'gestor' ? (
              <div className="animate-rise rounded-xl border-2 border-amber-400 bg-amber-50 p-4" role="status">
                <p className="text-[15px] font-semibold text-amber-900">Caso derivado a un gestor humano</p>
                <p className="mt-1 text-[14.5px] leading-snug text-zinc-700">El socio pidió algo fuera de la política: {resultado.pedido}. El agente no lo aprobó; un asesor le llamará mañana.</p>
              </div>
            ) : (
              <p className="rounded-xl border border-dashed border-zinc-200 px-4 py-5 text-center text-[14px] leading-snug text-muted">Aquí aparecerá el acuerdo cuando el agente lo registre. Si el socio pide algo fuera de la política, el agente lo pasa a una persona.</p>
            )}
          </div>

          <p className="rounded-xl bg-subtle px-4 py-3 text-[13.5px] leading-snug text-muted">
            <span className="font-medium text-zinc-700">Regla que aplica el agente:</span> {caso.politica}
          </p>
        </div>
      </div>
    </div>
  )
}

const Fila = ({ k, v, mono }) => (
  <div className="flex justify-between gap-3">
    <dt className="text-muted">{k}</dt>
    <dd className={`text-right font-medium text-ink ${mono ? 'num' : ''}`}>{v}</dd>
  </div>
)
