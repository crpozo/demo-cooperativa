import { useEffect, useRef, useState } from 'react'
import { BookOpen, Check, FileText, Flag, Search } from 'lucide-react'
import AgentHeader from '../components/Pipeline.jsx'
import CoreWindow from '../components/CoreWindow.jsx'
import { Approval, Button, Card, CardHeader, Modal, Pill, Stamp } from '../components/ui.jsx'
import { useAgent } from '../agent/AgentContext.jsx'
import { ALERTA, ETAPAS, IMPACTO, MOVIMIENTOS, NOTA_CITA, PREGUNTAS, REPORTE_OFICIAL as RO, ROII } from '../data/compliance.js'
import { fmtUSD } from '../lib/format.js'

const COLS = 'grid grid-cols-[98px_minmax(0,1fr)_88px_124px] items-center gap-x-3 px-3.5'
const CORE_TABS = [{ id: 'mov', label: 'Movimientos' }, { id: 'per', label: 'Perfil del socio' }, { id: 'rep', label: 'Reportes', count: 1 }]
const SOSPECHOSOS = MOVIMIENTOS.filter((m) => m.sospechoso)

export default function ComplianceTab() {
  const [estados, setEstados] = useState({}) // id → 'ok' | 'alerta'
  const [perfil, setPerfil] = useState(false)
  const [roii, setRoii] = useState(null) // { campos, resumen, senales, sello }
  const [pidiendo, setPidiendo] = useState(false)
  const [decision, setDecision] = useState(null)
  const agent = useAgent('cumplimiento', { needs: 'tables' })
  const marcados = SOSPECHOSOS.filter((m) => estados[m.id] === 'alerta')

  const play = () => {
    setEstados({})
    setPerfil(false)
    setRoii(null)
    setPidiendo(false)
    setDecision(null)
    agent.start(async (a) => {
      await a.stage(1, 'Monitoreando los movimientos de la cuenta ••4471…')
      await a.go('tabla', 'abriendo movimientos')
      await a.wait(500)

      await a.stage(2, 'Buscando patrones de fraccionamiento fila por fila…')
      for (const m of MOVIMIENTOS) {
        await a.go(`fila-${m.id}`, 'verificando')
        if (m.sospechoso) await a.click()
        setEstados((s) => ({ ...s, [m.id]: m.sospechoso ? 'alerta' : 'ok' }))
      }

      await a.stage(3, 'Comparando con el perfil del socio y conectando agencias y horarios…')
      await a.go('mapa', 'conectando depósitos')
      await a.wait(500)
      setPerfil(true)
      await a.wait(1200)

      await a.stage(4, 'Redactando el borrador del ROII para la UAFE…')
      setRoii({ campos: 0, resumen: '', senales: 0 })
      await a.go('roii-datos', 'llenando reporte')
      for (let i = 1; i <= ROII.campos.length; i++) {
        setRoii((r) => ({ ...r, campos: i }))
        await a.wait(150)
      }
      await a.go('roii-resumen', 'escribiendo')
      await a.type(ROII.resumen, (t) => setRoii((r) => ({ ...r, resumen: t })), 2200)
      for (let i = 1; i <= ROII.senales.length; i++) {
        setRoii((r) => ({ ...r, senales: i }))
        await a.wait(200)
      }
      setRoii((r) => ({ ...r, sello: true }))
      a.hide()
      await a.wait(500)
      if (a.perms().auto) {
        setDecision('auto')
        a.done('ROII archivado sin revisión humana')
      } else {
        setPidiendo(true)
        a.awaiting()
      }
    })
  }

  const decidir = (d) => {
    setDecision(d)
    agent.finish(d === 'approved' ? 'ROII aprobado y archivado · pendiente de firma del Oficial' : 'Borrador rechazado · la alerta sigue abierta')
  }

  return (
    <div className="space-y-4">
      <AgentHeader agent={agent} onPlay={play} title="Monitoreo transaccional" description={`${ALERTA.socio} · ${ALERTA.cuenta} · Alerta ${ALERTA.id}`} stages={ETAPAS} impact={IMPACTO} />

      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,400px)]">
        <CoreWindow url={`core.coacpolitecnica.fin.ec/cumplimiento/${ALERTA.id}`} tabs={CORE_TABS} active="mov">
          <div data-agent="tabla" className="overflow-x-auto">
            <div className="min-w-[500px]" role="table" aria-label="Movimientos recientes">
              <div className={`${COLS} border-b border-zinc-200/80 bg-subtle py-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.08em] text-muted`} role="row">
                <span>Fecha</span>
                <span>Movimiento</span>
                <span className="text-right">Monto</span>
                <span>Revisión</span>
              </div>
              {MOVIMIENTOS.map((m) => {
                const e = estados[m.id]
                return (
                  <div
                    key={m.id}
                    role="row"
                    data-agent={`fila-${m.id}`}
                    className={`${COLS} border-b border-zinc-100 py-[7px] text-[12.5px] transition-colors duration-200 last:border-0 ${agent.on(`fila-${m.id}`) ? 'agent-focus' : e === 'alerta' ? 'bg-red-50/60' : ''}`}
                  >
                    <span className="num text-[11.5px] text-zinc-600">
                      {m.dia} {m.hora}
                    </span>
                    <span className="line-clamp-2 min-w-0 leading-snug">
                      <span className="font-medium text-ink">{m.detalle}</span> <span className="text-muted">· {m.canal}</span>
                    </span>
                    <span className={`num text-right ${m.monto < 0 ? 'text-zinc-600' : 'text-ink'}`}>
                      {m.monto < 0 ? '−' : '+'}
                      {fmtUSD(Math.abs(m.monto), true)}
                    </span>
                    <span>
                      {e === 'alerta' ? (
                        <Pill tone="red" icon={Flag} className="animate-rise">
                          Fraccionamiento
                        </Pill>
                      ) : e === 'ok' ? (
                        <span className="animate-rise flex items-center gap-1 text-[11.5px] text-muted">
                          <Check size={12} strokeWidth={2.5} className="text-emerald-600" aria-hidden /> Acorde al perfil
                        </span>
                      ) : (
                        <span className="text-[11.5px] text-zinc-300">Sin revisar</span>
                      )}
                    </span>
                  </div>
                )
              })}
            </div>
          </div>
          <Mapa marcados={marcados} perfil={perfil} activo={agent.on('mapa')} />
        </CoreWindow>

        <div className="space-y-3">
          <Reporte roii={roii} decision={decision} agent={agent} />
          {(pidiendo || decision) && (
            <Approval
              description={`Aprobar el borrador ROII de ${ALERTA.id} y archivarlo para firma del Oficial de Cumplimiento.`}
              approveLabel="Aprobar y archivar"
              decision={decision}
              onApprove={() => decidir('approved')}
              onReject={() => decidir('rejected')}
              done="ROII archivado. La remisión a la UAFE requiere la firma del Oficial."
            />
          )}
        </div>
      </div>

      <ReporteOficial />

      <Normativa />
    </div>
  )
}

/** Línea de tiempo por día y ventanilla: conecta los depósitos señalados. */
function Mapa({ marcados, perfil, activo }) {
  const W = 520
  const x = (hora) => {
    const [h, min] = hora.split(':').map(Number)
    return 78 + ((h + min / 60 - 8) / 10) * (W - 100)
  }
  const y = (dia) => (dia === '10 dic' ? 34 : 70)
  const puntos = marcados.map((m) => ({ ...m, x: x(m.hora), y: y(m.dia) }))
  return (
    <div data-agent="mapa" className={`border-t border-zinc-200 px-3.5 py-2.5 ${activo ? 'agent-focus' : ''}`}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <p className="text-[12px] font-semibold text-ink">Agencias y horarios · Matriz</p>
        <p className="text-[11.5px] text-zinc-600">
          <span className="num font-semibold text-ink">{marcados.length}</span> depósitos · <span className="num font-semibold text-ink">{fmtUSD(marcados.length * 1850)}</span>
          {perfil && (
            <span className="animate-rise">
              {' '}
              · <span className="num font-semibold text-red-700">7.9×</span> su perfil mensual de {fmtUSD(ALERTA.perfilMensual)}
            </span>
          )}
        </p>
      </div>
      <svg viewBox={`0 0 ${W} 92`} className="mt-1 w-full" role="img" aria-label="Línea de tiempo de los depósitos por día y ventanilla">
        {[8, 10, 12, 14, 16, 18].map((h) => (
          <g key={h}>
            <line x1={x(`${h}:00`)} x2={x(`${h}:00`)} y1="16" y2="80" stroke="#F1F1F3" />
            <text x={x(`${h}:00`)} y="90" textAnchor="middle" fontSize="8.5" fill="#A1A1AA" fontFamily="JetBrains Mono, monospace">
              {h}:00
            </text>
          </g>
        ))}
        {[
          ['Jue 10 dic', 34],
          ['Vie 11 dic', 70],
        ].map(([d, yy]) => (
          <g key={d}>
            <text x="0" y={yy + 3} fontSize="9.5" fill="#71717A">
              {d}
            </text>
            <line x1="70" x2={W - 14} y1={yy} y2={yy} stroke="#E4E4E7" />
          </g>
        ))}
        {perfil && puntos.length > 1 && <polyline className="animate-rise" points={puntos.map((p) => `${p.x},${p.y}`).join(' ')} fill="none" stroke="#B91C1C" strokeWidth="1.5" strokeDasharray="4 3" />}
        {puntos.map((p) => (
          <g key={p.id} className="animate-rise">
            <circle cx={p.x} cy={p.y} r="6.5" fill="#B91C1C" stroke="#fff" strokeWidth="2" />
            <text x={p.x} y={p.y - 10} textAnchor="middle" fontSize="8.5" fontWeight="600" fill="#09090B" fontFamily="JetBrains Mono, monospace">
              V{p.v}
            </text>
          </g>
        ))}
      </svg>
    </div>
  )
}

/** Documento visual del ROII que el agente llena en vivo. */
function Reporte({ roii, decision, agent }) {
  const aprobado = decision === 'approved' || decision === 'auto'
  return (
    <article className="overflow-hidden rounded-xl border border-zinc-300/80 bg-white shadow-[0_12px_32px_-18px_rgba(9,9,11,0.3)]">
      <header className="flex items-start justify-between gap-3 border-b-2 border-ink px-4 py-3">
        <div>
          <p className="font-mono text-[9.5px] font-medium uppercase tracking-[0.12em] text-muted">UAFE · Formato simulado</p>
          <h2 className="mt-0.5 text-[14px] font-semibold leading-tight text-ink">Reporte de Operación Inusual e Injustificada</h2>
          <p className="text-[11.5px] text-muted">Cooperativa de Ahorro y Crédito Politécnica Ltda. · Segmento 2</p>
        </div>
        <p className="shrink-0 whitespace-nowrap text-right">
          <span className="block font-mono text-[9.5px] uppercase tracking-wider text-muted">Caso</span>
          <span className="num text-[12.5px] font-semibold text-ink">{ALERTA.id}</span>
        </p>
      </header>

      <dl data-agent="roii-datos" className={`grid grid-cols-2 gap-x-4 gap-y-2 px-4 py-3 ${agent.on('roii-datos') ? 'agent-focus' : ''}`}>
        {ROII.campos.map((c, i) => (
          <div key={c.k} className={i === 2 ? 'col-span-2' : ''}>
            <dt className="font-mono text-[9.5px] uppercase tracking-wider text-muted">{c.k}</dt>
            <dd className={`text-[12.5px] font-medium ${i === 2 || i === 4 ? 'num' : ''}`}>
              {roii && roii.campos > i ? <span className="animate-rise block text-ink">{c.v}</span> : <span className="block h-[18px] w-24 rounded bg-zinc-100" />}
            </dd>
          </div>
        ))}
      </dl>

      <div data-agent="roii-resumen" className={`border-t border-zinc-200 px-4 py-3 ${agent.on('roii-resumen') ? 'agent-focus' : ''}`}>
        <p className="font-mono text-[9.5px] uppercase tracking-wider text-muted">Resumen del análisis</p>
        {roii ? (
          <p className={`mt-1 min-h-[112px] text-[12.5px] leading-relaxed text-ink ${agent.on('roii-resumen') ? 'caret' : ''}`}>{roii.resumen}</p>
        ) : (
          <div className="mt-2 min-h-[112px] space-y-2" aria-label="Pendiente">
            {[100, 92, 96, 70].map((w) => (
              <span key={w} className="block h-2.5 rounded bg-zinc-100" style={{ width: `${w}%` }} />
            ))}
          </div>
        )}
        <ul className="mt-2 space-y-1">
          {ROII.senales.slice(0, roii?.senales ?? 0).map((s) => (
            <li key={s} className="animate-rise flex items-start gap-1.5 text-[12px] text-zinc-700">
              <Check size={12} strokeWidth={2.5} className="mt-0.5 shrink-0 text-emerald-600" aria-hidden /> {s}
            </li>
          ))}
        </ul>
      </div>

      <footer className="flex min-h-[46px] items-center justify-between gap-3 border-t border-zinc-200 bg-subtle px-4 py-2">
        <p className="truncate text-[11px] text-muted">Firma: Oficial</p>
        {roii?.sello ? (
          <span className={`stamp shrink-0 whitespace-nowrap rounded-md border-2 bg-white px-2 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider ${aprobado ? 'border-emerald-600 text-emerald-700' : 'border-amber-500 text-amber-700'}`}>
            {aprobado ? 'Archivado · para firma' : 'Listo para firma del oficial'}
          </span>
        ) : (
          <p className="font-mono text-[10px] uppercase tracking-wider text-muted">Sin generar</p>
        )}
      </footer>
    </article>
  )
}

/** Reporte interno dirigido a la Oficial de Cumplimiento: se genera y se lee en pantalla. */
function ReporteOficial() {
  const [estado, setEstado] = useState('idle') // idle | generando | listo
  const timer = useRef(null)
  useEffect(() => () => clearTimeout(timer.current), [])

  const generar = () => {
    setEstado('generando')
    timer.current = setTimeout(() => setEstado('listo'), 1100)
  }

  return (
    <Card>
      <CardHeader
        title="Reporte para la Oficial de Cumplimiento"
        description="Resume las operaciones inusuales del periodo y lo que requiere su decisión"
        right={
          <Button icon={FileText} loading={estado === 'generando'} onClick={generar}>
            {estado === 'generando' ? 'Generando' : estado === 'listo' ? 'Generar de nuevo' : 'Generar reporte'}
          </Button>
        }
      />
      {estado !== 'listo' ? (
        <p className="px-5 py-6 text-center text-[12.5px] text-muted">
          {estado === 'generando' ? 'El agente está consolidando las operaciones del periodo…' : 'Pulse «Generar reporte» para verlo aquí. Nada se envía fuera de la Cooperativa.'}
        </p>
      ) : (
        <article className="animate-rise p-5">
          <header className="flex flex-wrap items-start justify-between gap-3 border-b-2 border-ink pb-3">
            <div className="min-w-0">
              <p className="font-mono text-[9.5px] font-medium uppercase tracking-[0.12em] text-muted">Reporte interno · Datos simulados</p>
              <h3 className="mt-0.5 font-display text-[15px] font-semibold leading-tight text-ink">Operaciones inusuales del periodo</h3>
              <p className="mt-0.5 text-[12px] text-muted">
                Para: <span className="font-medium text-ink">{RO.para}</span> · De: Agente de monitoreo transaccional · Periodo: {RO.periodo}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-3">
              <p className="whitespace-nowrap text-right">
                <span className="block font-mono text-[9.5px] uppercase tracking-wider text-muted">Reporte</span>
                <span className="num text-[12.5px] font-semibold text-ink">{RO.numero}</span>
              </p>
              <Stamp tone="amber">Para revisión de la Oficial</Stamp>
            </div>
          </header>

          <dl className="grid grid-cols-2 gap-x-4 gap-y-3 border-b border-zinc-200 py-3.5 md:grid-cols-4">
            {RO.cifras.map((c) => (
              <div key={c.k}>
                <dt className="font-mono text-[9.5px] uppercase tracking-wider text-muted">{c.k}</dt>
                <dd className="num text-[18px] font-semibold leading-tight text-ink">{c.v}</dd>
              </div>
            ))}
          </dl>

          <div className="overflow-x-auto py-3.5">
            <table className="w-full min-w-[640px] text-left text-[12.5px]">
              <thead>
                <tr className="font-mono text-[10px] uppercase tracking-[0.08em] text-muted">
                  <th className="pb-1.5 pr-4 font-medium">Caso</th>
                  <th className="pb-1.5 pr-4 font-medium">Socio</th>
                  <th className="pb-1.5 pr-4 font-medium">Agencia</th>
                  <th className="pb-1.5 pr-4 font-medium">Tipología</th>
                  <th className="pb-1.5 pr-4 text-right font-medium">Monto</th>
                  <th className="pb-1.5 font-medium">Estado</th>
                </tr>
              </thead>
              <tbody>
                {RO.casos.map((c) => (
                  <tr key={c.id} className="border-t border-zinc-100">
                    <td className="num py-2 pr-4 text-[11.5px] text-zinc-600">{c.id}</td>
                    <td className="py-2 pr-4 font-medium text-ink">{c.socio}</td>
                    <td className="py-2 pr-4 text-zinc-700">{c.agencia}</td>
                    <td className="py-2 pr-4 text-zinc-700">{c.tipologia}</td>
                    <td className="num py-2 pr-4 text-right text-ink">{fmtUSD(c.monto)}</td>
                    <td className="py-2">
                      <Pill tone={c.tone}>{c.estado}</Pill>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="border-t border-zinc-200 pt-3">
            <p className="font-mono text-[9.5px] uppercase tracking-wider text-muted">Acciones que requieren su decisión</p>
            <ol className="mt-1.5 space-y-1.5">
              {RO.acciones.map((a, i) => (
                <li key={a} className="flex items-start gap-2 text-[12.5px] leading-snug text-zinc-700">
                  <span className="num mt-px grid h-4 w-4 shrink-0 place-items-center rounded-full bg-brand text-[9.5px] font-semibold text-white">{i + 1}</span>
                  {a}
                </li>
              ))}
            </ol>
          </div>
        </article>
      )}
    </Card>
  )
}

function Normativa() {
  const [activa, setActiva] = useState(null)
  const [texto, setTexto] = useState('')
  const [cita, setCita] = useState(null)
  const timer = useRef(null)
  const escribiendo = activa && texto.length < activa.respuesta.length

  useEffect(() => () => clearInterval(timer.current), [])

  const preguntar = (q) => {
    clearInterval(timer.current)
    setActiva(q)
    setTexto('')
    let i = 0
    timer.current = setInterval(() => {
      i += 4
      setTexto(q.respuesta.slice(0, i))
      if (i >= q.respuesta.length) clearInterval(timer.current)
    }, 16)
  }

  return (
    <Card>
      <CardHeader title="Normativa SEPS · Segmento 2" description="Cada respuesta cita su fuente. Abra una cita para ver el artículo resaltado." />
      <div className="p-4">
        <div className="flex h-9 items-center gap-2.5 rounded-lg border border-zinc-200 bg-white px-3">
          <Search size={15} strokeWidth={1.75} className="shrink-0 text-muted" aria-hidden />
          <span className={`truncate text-[13.5px] ${activa ? 'text-ink' : 'text-zinc-400'}`}>{activa ? activa.pregunta : 'Elija una pregunta frecuente…'}</span>
        </div>
        <div className="mt-2.5 flex flex-wrap gap-2">
          {PREGUNTAS.map((q) => (
            <button
              key={q.id}
              type="button"
              onClick={() => preguntar(q)}
              className={`rounded-full border px-3 py-1.5 text-left text-[12.5px] font-medium transition-colors ${activa?.id === q.id ? 'border-brand bg-brand text-white' : 'border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50'}`}
            >
              {q.pregunta}
            </button>
          ))}
        </div>

        {activa && (
          <p className={`mt-4 max-w-[90ch] border-t border-zinc-200/80 pt-3.5 text-[13.5px] leading-relaxed text-ink ${escribiendo ? 'caret' : ''}`}>
            {texto}
            {!escribiendo &&
              activa.citas.map((c, i) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setCita(c)}
                  className="animate-rise ml-1.5 inline-flex items-center gap-1 rounded-md border border-zinc-200 bg-brand-tint px-1.5 py-0.5 align-baseline text-[11.5px] font-medium text-brand transition-colors hover:border-brand"
                >
                  <BookOpen size={11} aria-hidden />
                  <span className="num">{i + 1}</span> {c.etiqueta}
                </button>
              ))}
          </p>
        )}
      </div>

      {cita && (
        <Modal title={cita.etiqueta} onClose={() => setCita(null)}>
          <p className="font-mono text-[10px] uppercase tracking-wider text-muted">{cita.doc}</p>
          <blockquote className="mt-2 text-[14px] leading-relaxed text-ink">
            {cita.fragmento.split(cita.marca)[0]}
            <mark className="rounded-sm bg-yellow-200 px-0.5 text-ink">{cita.marca}</mark>
            {cita.fragmento.split(cita.marca)[1]}
          </blockquote>
          <p className="mt-3 border-t border-zinc-200 pt-2.5 text-[11.5px] text-muted">{NOTA_CITA}</p>
        </Modal>
      )}
    </Card>
  )
}
