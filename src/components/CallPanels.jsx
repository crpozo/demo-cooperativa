import { persona } from '../voice/callConfig.js'
import { memo, useEffect, useRef, useState } from 'react'
import { AlertTriangle, ArrowRight, Check, CircleSlash, Lock, Play, UserCheck } from 'lucide-react'
import { CAMINO_ACUERDO, ESTADOS_ACUERDO, compromisoVigente } from '../voice/casoLlamada.js'
import { fmtUSD } from '../lib/format.js'
import { reloj } from './CallParts.jsx'

const DESVIO = { modificado: 'amber', cancelado: 'zinc', escalado: 'amber' }
const TONO_ESTADO = {
  propuesto: 'border-line bg-subtle text-ink',
  validado: 'border-[#b9d3ea] bg-brand-tint text-brand',
  espera: 'border-amber-300 bg-amber-50 text-amber-900',
  confirmado: 'border-[#b9d3ea] bg-brand-tint text-brand',
  registrado: 'border-emerald-300 bg-emerald-50 text-emerald-800',
  modificado: 'border-amber-300 bg-amber-50 text-amber-900',
  cancelado: 'border-zinc-300 bg-zinc-100 text-zinc-700',
  escalado: 'border-amber-300 bg-amber-50 text-amber-900',
}

/** Reloj de la llamada: se actualiza solo, sin volver a pintar el resto de la pantalla. */
export function Reloj({ inicio, fijo }) {
  const [, tic] = useState(0)
  useEffect(() => {
    if (fijo != null || !inicio) return
    const id = setInterval(() => tic((n) => n + 1), 500)
    return () => clearInterval(id)
  }, [inicio, fijo])
  return (
    <span className="num" data-duracion>
      {reloj(fijo ?? (inicio ? Date.now() - inicio : 0))}
    </span>
  )
}

/** Etiqueta del estado del acuerdo: la misma en la conversación, en lo entendido y en el sistema. */
export function ChipAcuerdo({ estado }) {
  return (
    <span className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-[1px] text-[12.5px] font-semibold ${TONO_ESTADO[estado]}`} data-chip-acuerdo={estado}>
      {estado === 'registrado' && <Check size={12} strokeWidth={3} aria-hidden />}
      {ESTADOS_ACUERDO[estado].etiqueta}
    </span>
  )
}

/** Dónde va el acuerdo: propuesto → validado → espera confirmación → confirmado → registrado. */
export const EstadoAcuerdo = memo(function EstadoAcuerdo({ acuerdo }) {
  const a = acuerdo
  const idx = CAMINO_ACUERDO.indexOf(a.estado)
  const hechos = idx >= 0 ? idx + 1 : 0
  return (
    <section className="animate-rise border-t border-line px-4 py-3" data-acuerdo-estado={a.estado} aria-label="Estado del acuerdo de pago">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-[13px] font-medium text-muted">Acuerdo de pago</h3>
        <ChipAcuerdo estado={a.estado} />
      </div>
      <ol className="mt-2 flex gap-1" aria-hidden>
        {CAMINO_ACUERDO.map((e, i) => (
          <li key={e} title={ESTADOS_ACUERDO[e].etiqueta} className={`h-1.5 flex-1 rounded-full transition-colors duration-500 ${i < hechos ? (a.estado === 'registrado' ? 'bg-emerald-500' : 'bg-brand') : DESVIO[a.estado] ? 'bg-zinc-200' : 'bg-zinc-200'}`} />
        ))}
      </ol>
      <p className="mt-1 flex justify-between text-[11.5px] text-muted" aria-hidden>
        <span>Propuesto</span>
        <span>Confirmado</span>
        <span>Registrado</span>
      </p>
      <p key={a.estado} className="animate-rise mt-1.5 text-[14px] leading-snug text-ink">
        {ESTADOS_ACUERDO[a.estado].detalle}
      </p>
      {a.vigente && a.estado !== 'registrado' && <p className="mt-1 text-[13px] leading-snug text-muted">Sigue registrado el compromiso del {a.vigente.fecha}.</p>}
    </section>
  )
})

/** Valor captado. Si el socio lo corrige, muestra un momento el valor anterior tachado. */
function Valor({ v, corrige }) {
  const previo = useRef(v)
  const [antes, setAntes] = useState(null)
  useEffect(() => {
    if (previo.current === v) return
    const viejo = previo.current
    previo.current = v
    if (!viejo || !v || !corrige) return
    setAntes(viejo)
    const t = setTimeout(() => setAntes(null), 3600)
    return () => clearTimeout(t)
  }, [v])
  return (
    <>
      {antes && (
        <span className="animate-rise flex items-center gap-1 text-[13.5px] text-muted" data-antes>
          <span className="line-through">{antes}</span>
          <ArrowRight size={12} aria-hidden />
          <span className="sr-only">se actualizó a</span>
        </span>
      )}
      <span key={v} className={`block ${antes ? 'dato-corregido' : 'animate-rise'}`} data-corregido={antes ? '' : undefined}>
        {v}
      </span>
    </>
  )
}

/**
 * Área 2 · Lo que entendió el agente. Los campos aparecen cuando hay algo que mostrar:
 * no hay filas vacías ni "pendientes" que contradigan el estado del acuerdo.
 */
export const Entendido = memo(function Entendido({ filas, nuevos, acuerdo, pendiente, activa }) {
  const visibles = filas.filter((f) => f.v)
  return (
    <section className="flex min-h-0 flex-col overflow-hidden rounded-xl border border-line bg-white" data-area="entiende">
      <h2 className="shrink-0 border-b border-line px-4 py-2.5 text-[15px] font-semibold text-ink">Lo que entendió {persona().nombre}</h2>
      <div className="min-h-0 flex-1 overflow-y-auto">
        {visibles.length === 0 && <p className="px-4 py-3 text-[14.5px] leading-snug text-muted">Aquí aparece cada dato en cuanto el socio lo dice.</p>}
        <dl>
          {visibles.map(({ k, label, v, tono, nota, corrige }) => {
            const nuevo = nuevos.includes(k)
            return (
              <div key={k} data-campo={k} data-nuevo={nuevo || undefined} className={`animate-rise border-b border-zinc-100 px-4 py-2.5 transition-colors duration-500 ${nuevo ? 'bg-[#fff6dc]' : ''}`}>
                <dt className="text-[13px] font-medium text-muted">{label}</dt>
                <dd className="mt-0.5 text-[15.5px] font-medium leading-snug text-ink">
                  <Valor v={v} corrige={corrige} />
                </dd>
                {nota && <p className={`mt-0.5 text-[13px] font-medium ${tono === 'ok' ? 'text-emerald-700' : 'text-amber-700'}`}>{nota}</p>}
              </div>
            )
          })}
        </dl>
        {acuerdo && <EstadoAcuerdo acuerdo={acuerdo} />}
      </div>
      {activa && (
        <div className="shrink-0 border-t border-line bg-subtle/60 px-4 py-2.5" data-campo="pendiente">
          <p className="text-[13px] font-medium text-muted">Falta para cerrar</p>
          <p className="mt-1 flex flex-wrap gap-1.5">
            {pendiente.length ? (
              pendiente.map((p) => (
                <span key={p} className="rounded-full border border-line bg-white px-2.5 py-0.5 text-[13.5px] text-zinc-700">
                  {p}
                </span>
              ))
            ) : (
              <span className="flex items-center gap-1.5 text-[14.5px] font-medium text-emerald-700">
                <Check size={14} strokeWidth={2.5} aria-hidden /> Nada pendiente
              </span>
            )}
          </p>
        </div>
      )}
    </section>
  )
})

/* ───────────── Área 3 · Sistema de cobranza simulado ───────────── */

const marco = 'border border-[#9aa7b4] bg-white'
const cab = 'flex items-center justify-between gap-2 border-b border-[#aab4be] bg-[#d5dbe1] px-2.5 py-1 text-[12.5px] font-semibold text-[#33404d]'
const ROTULO = { hecho: 'Listo', curso: 'En preparación', alerta: 'Requiere a una persona', espera: 'En espera' }

function Bloque({ id, titulo, estado, foco, haciendo, children }) {
  const activo = foco === id
  return (
    <section data-bloque={id} data-estado={estado} data-activo={activo || undefined} className={`${marco} transition-shadow duration-300 ${activo ? 'relative z-[1] shadow-[0_0_0_3px_#0c5795]' : ''}`}>
      <h3 className={`${cab} ${children ? '' : 'border-b-0'}`}>
        <span>{titulo}</span>
        <span className={`font-medium ${activo ? 'text-[#0c5795]' : estado === 'hecho' ? 'text-emerald-800' : estado === 'curso' ? 'text-[#0c5795]' : estado === 'alerta' ? 'text-amber-800' : 'text-[#7a8794]'}`}>{activo ? haciendo || 'El agente trabaja aquí' : ROTULO[estado]}</span>
      </h3>
      {children && <div className="px-2.5 py-2 text-[14px] leading-snug text-[#101820]">{children}</div>}
    </section>
  )
}

const Dato = ({ k, v, i = 0 }) => (
  <div className="animate-rise flex justify-between gap-3 py-[1px]" style={{ animationDelay: `${i * 110}ms` }}>
    <dt className="text-[#55626f]">{k}</dt>
    <dd className="num text-right font-medium">{v}</dd>
  </div>
)

const TEXTO_COMPROMISO = {
  propuesto: 'Borrador: fecha propuesta por el socio. No está registrado.',
  validado: 'Borrador validado con la regla. No está registrado.',
  espera: 'Listo para registrar. Falta que el socio lo confirme.',
  confirmado: 'El socio confirmó. Registrando…',
  modificado: 'El socio pidió cambiar la fecha. Se espera la nueva.',
  cancelado: 'Propuesta descartada: el socio no la confirmó.',
  escalado: 'Propuesta sin registrar: la revisa un asesor.',
}

/** El sistema donde actúa el agente. Cada bloque se abre cuando el agente lo usa. */
export const SistemaCobranza = memo(function SistemaCobranza({ sis, caso, foco }) {
  const caja = useRef(null)
  const verificada = sis.identidad === 'verificada'
  const a = sis.acuerdo
  const vigente = compromisoVigente(sis)
  const registrado = a?.estado === 'registrado'

  // Mantiene a la vista el bloque donde trabaja el agente, sin mover el resto de la página.
  useEffect(() => {
    const c = caja.current
    const b = foco && c?.querySelector(`[data-bloque="${foco}"]`)
    if (!b) return
    const mostrar = () => {
      const arriba = b.offsetTop - 8
      const abajo = b.offsetTop + b.offsetHeight + 8
      if (arriba < c.scrollTop) c.scrollTo({ top: arriba, behavior: 'smooth' })
      else if (abajo > c.scrollTop + c.clientHeight) c.scrollTo({ top: Math.min(arriba, abajo - c.clientHeight), behavior: 'smooth' })
    }
    mostrar()
    const t = setTimeout(mostrar, 450) // el bloque crece mientras aparecen sus datos
    return () => clearTimeout(t)
  }, [foco, sis])

  return (
    <section data-sistema data-area="sistema" className="flex min-h-0 flex-col overflow-hidden rounded-lg border border-[#6b7a89] bg-[#e7ebef]">
      <div className="flex shrink-0 items-center justify-between gap-3 bg-[#1f3a5c] px-3 py-1.5 text-white">
        <p className="truncate text-[13.5px] font-semibold">Sistema de cobranza</p>
        <p className="shrink-0 text-[12px] text-white/70">Entorno simulado</p>
      </div>
      <div ref={caja} className="relative min-h-0 flex-1 space-y-2 overflow-y-auto p-2">
        <Bloque id="perfil" titulo="Perfil del socio" estado={verificada ? 'hecho' : sis.identidad === 'equivocado' || sis.identidad === 'fallida' ? 'alerta' : 'espera'} foco={foco} haciendo="Abriendo el perfil…">
          {verificada ? (
            <dl>
              <Dato k="Socio" v={caso.socio} />
              <Dato i={1} k="Operación" v={caso.operacion} />
              <Dato i={2} k="Cuota vencida" v={`${caso.numeroCuota} · ${fmtUSD(caso.cuota, true)}`} />
              <Dato i={3} k="Atraso" v={`${caso.diasMora} días`} />
            </dl>
          ) : (
            <p className="flex items-start gap-2 text-[#55626f]">
              <Lock size={14} className="mt-0.5 shrink-0" aria-hidden />
              {sis.identidad === 'equivocado' ? 'Contestó otra persona. El perfil no se abrió.' : sis.identidad === 'fallida' ? 'Identidad sin verificar. El perfil no se abrió.' : 'Bloqueado hasta verificar la identidad del socio.'}
            </p>
          )}
        </Bloque>

        <Bloque id="historial" titulo="Historial de pagos y regla" estado={sis.historial ? 'hecho' : 'espera'} foco={foco} haciendo="Revisando el historial…">
          {sis.historial && (
            <>
              <div className="flex flex-wrap gap-1" aria-label={`${caso.puntuales} cuotas puntuales y una vencida`}>
                {Array.from({ length: caso.puntuales + 1 }, (_, i) => (
                  <span key={i} className={`num animate-rise grid h-6 w-6 place-items-center text-[11.5px] font-semibold text-white ${i < caso.puntuales ? 'bg-emerald-600' : 'bg-amber-500'}`} style={{ animationDelay: `${i * 70}ms` }}>
                    {i + 1}
                  </span>
                ))}
              </div>
              <p className="mt-1.5 text-[#55626f]">
                {caso.puntuales} cuotas pagadas a tiempo. La {caso.puntuales + 1} está vencida.
              </p>
              <p className="animate-rise mt-1.5 border-t border-[#d5dbe1] pt-1.5" style={{ animationDelay: '900ms' }}>
                {caso.politica}
              </p>
              <p className="animate-rise mt-1 flex items-start gap-1.5 font-medium text-emerald-800" style={{ animationDelay: '1100ms' }}>
                <Check size={14} strokeWidth={3} className="mt-0.5 shrink-0" aria-hidden /> Cumple. Fecha máxima: {caso.limite}.
              </p>
            </>
          )}
        </Bloque>

        <Bloque id="compromiso" titulo="Compromiso de pago" estado={registrado ? 'hecho' : a?.estado === 'escalado' ? 'alerta' : a ? 'curso' : 'espera'} foco={foco} haciendo={registrado ? 'Guardando el compromiso…' : 'Preparando el acuerdo…'}>
          {a && (
            <div className="relative" data-compromiso={a.estado}>
              {vigente && !registrado && (
                <p className="mb-1.5 flex items-start gap-1.5 border-b border-[#d5dbe1] pb-1.5 text-[13.5px] text-emerald-800">
                  <Check size={14} strokeWidth={3} className="mt-0.5 shrink-0" aria-hidden />
                  Registrado: {vigente.id} · {vigente.fecha}
                </p>
              )}
              <dl key={`${a.fecha}-${registrado}`}>
                {a.id && registrado && <Dato k="N.º" v={a.id} />}
                <Dato i={1} k={registrado ? 'Paga el' : vigente ? 'Cambio propuesto' : 'Fecha propuesta'} v={a.fecha} />
                <Dato i={2} k="Monto" v={fmtUSD(a.monto, true)} />
                <Dato i={3} k="Recargo" v="$0.00" />
              </dl>
              <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1">
                {registrado ? (
                  <span key={a.fecha} className="stamp inline-block rounded border-2 border-emerald-600 px-1.5 py-[1px] text-[11.5px] font-bold uppercase tracking-[0.08em] text-emerald-700" data-chip-acuerdo="registrado">
                    Registrado
                  </span>
                ) : (
                  <ChipAcuerdo estado={a.estado} />
                )}
                {!a.dentro && a.estado === 'propuesto' && sis.historial && <span className="text-[13px] font-medium text-amber-800">Supera la regla: no se puede registrar.</span>}
              </div>
              {registrado ? (
                <p className="mt-1 text-[13px] text-[#55626f]">{a.cambio ? `Fecha actualizada a pedido del socio. Antes: ${a.anterior}.` : 'Con la confirmación verbal del socio.'}</p>
              ) : (
                <p key={a.estado} className="animate-rise mt-1 text-[13px] text-[#55626f]">
                  {TEXTO_COMPROMISO[a.estado]}
                </p>
              )}
            </div>
          )}
        </Bloque>

        <Bloque id="notas" titulo="Notas del caso" estado={sis.notas.length ? 'hecho' : 'espera'} foco={foco} haciendo="Anotando…">
          {sis.notas.length > 0 && (
            <ul className="space-y-1">
              {sis.notas.length > 2 && <li className="text-[13px] text-[#7a8794]">{sis.notas.length - 2} notas anteriores</li>}
              {sis.notas.slice(-2).map((n) => (
                <li key={n} className="animate-rise border-l-2 border-[#9aa7b4] pl-2">
                  {n}
                </li>
              ))}
            </ul>
          )}
        </Bloque>

        <Bloque id="seguimiento" titulo="Seguimiento" estado={sis.derivado ? 'alerta' : sis.seguimiento ? 'hecho' : 'espera'} foco={foco} haciendo="Programando el seguimiento…">
          {(sis.derivado || sis.seguimiento) && (
            <>
              {sis.derivado && (
                <p className="animate-rise mb-1 flex items-start gap-1.5 font-semibold text-amber-900" role="status">
                  <UserCheck size={15} className="mt-0.5 shrink-0" aria-hidden /> Pasa a un asesor: {sis.derivado.pedido}
                </p>
              )}
              {sis.seguimiento && <p className="animate-rise">{sis.seguimiento}</p>}
            </>
          )}
        </Bloque>
      </div>
      <p className="shrink-0 border-t border-[#aab4be] bg-[#d5dbe1] px-3 py-1 text-[12px] text-[#33404d]">Datos ficticios. Nada se registra en sistemas reales.</p>
    </section>
  )
})

/* ───────────── Resumen y línea de tiempo al terminar ───────────── */

const TONO_RESULTADO = {
  ok: { caja: 'border-emerald-200 bg-emerald-50', texto: 'text-emerald-900', icono: Check },
  alerta: { caja: 'border-amber-200 bg-amber-50', texto: 'text-amber-900', icono: AlertTriangle },
  neutro: { caja: 'border-line bg-subtle', texto: 'text-ink', icono: CircleSlash },
}

export function ResumenLlamada({ resumen, eventos, simulada }) {
  const [paso, setPaso] = useState(-1) // índice del evento resaltado al reproducir
  const lista = useRef(null)
  useEffect(() => {
    if (paso < 0) return
    lista.current?.children[paso]?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
    if (paso >= eventos.length - 1) {
      const t = setTimeout(() => setPaso(-1), 1400)
      return () => clearTimeout(t)
    }
    const t = setTimeout(() => setPaso((p) => p + 1), 750)
    return () => clearTimeout(t)
  }, [paso, eventos.length])

  const r = TONO_RESULTADO[resumen.resultado.tono]
  const filas = [
    ['Motivo de la llamada', resumen.motivo],
    ['Información confirmada', resumen.confirmada],
    ['Solicitud del socio', resumen.solicitud],
    ['Acuerdo', resumen.acuerdo],
    ['Seguimiento pendiente', resumen.seguimiento],
    ['Intervención humana', resumen.humano],
  ]
  return (
    <section className="animate-rise rounded-xl border border-line bg-white" data-resumen>
      <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-b border-line px-5 py-3.5">
        <div className="min-w-0">
          <h2 className="text-[20px] font-semibold leading-tight text-ink">Resumen de la llamada</h2>
          <p className="mt-0.5 text-[14px] text-muted">
            {simulada ? 'Simulación guiada: no hubo voz real.' : 'Llamada con voz real sobre datos ficticios.'} Duración: <span className="num">{resumen.duracion}</span>. No se guardó el audio.
          </p>
        </div>
        <div className={`flex min-w-0 items-start gap-2.5 rounded-lg border px-3.5 py-2 ${r.caja}`} data-resultado-llamada={resumen.resultado.tono}>
          <r.icono size={18} strokeWidth={2.25} className={`mt-0.5 shrink-0 ${r.texto}`} aria-hidden />
          <div className="min-w-0">
            <p className={`flex flex-wrap items-center gap-2 text-[16.5px] font-semibold leading-tight ${r.texto}`}>
              {resumen.resultado.titulo}
              {resumen.estadoAcuerdo && <ChipAcuerdo estado={resumen.estadoAcuerdo} />}
            </p>
            <p className="mt-0.5 text-[14.5px] leading-snug text-zinc-700">{resumen.resultado.detalle}</p>
          </div>
        </div>
      </header>
      <div className="grid items-start gap-x-6 gap-y-4 p-5 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        <dl className="min-w-0 divide-y divide-line">
          {filas.map(([k, v]) => (
            <div key={k} className="grid grid-cols-[minmax(0,170px)_minmax(0,1fr)] gap-3 py-2.5 first:pt-0">
              <dt className="text-[14.5px] text-muted">{k}</dt>
              <dd className="text-[15.5px] leading-snug text-ink">
                {Array.isArray(v) ? (
                  <ul className="space-y-0.5">
                    {v.map((x) => (
                      <li key={x}>{x}</li>
                    ))}
                  </ul>
                ) : (
                  v
                )}
              </dd>
            </div>
          ))}
        </dl>
        <div className="min-w-0">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-[16.5px] font-semibold text-ink">Línea de tiempo</h3>
            <button type="button" onClick={() => setPaso(0)} disabled={paso >= 0 || !eventos.length} className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line px-3 text-[14px] font-medium text-ink transition-colors hover:bg-subtle disabled:opacity-40">
              <Play size={14} aria-hidden /> {paso >= 0 ? 'Reproduciendo…' : 'Reproducir'}
            </button>
          </div>
          <ol ref={lista} className="mt-2 max-h-[clamp(220px,calc(100dvh-420px),420px)] divide-y divide-line overflow-y-auto rounded-lg border border-line" data-linea-tiempo>
            {eventos.map((e, i) => (
              <li key={i} className={`grid grid-cols-[52px_minmax(0,1fr)] gap-2 px-3 py-2 transition-colors duration-200 ${i === paso ? 'bg-brand-tint' : ''}`} aria-current={i === paso || undefined}>
                <span className="num text-[13px] leading-[22px] text-muted">{reloj(e.t)}</span>
                <span className="min-w-0">
                  <span className={`block text-[12px] font-semibold uppercase tracking-[0.05em] ${e.tipo === 'sistema' ? 'text-brand' : e.tipo === 'aviso' ? 'text-amber-700' : 'text-muted'}`}>{e.quien}</span>
                  <span className="block text-[14.5px] leading-snug text-ink">{e.texto}</span>
                </span>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  )
}
