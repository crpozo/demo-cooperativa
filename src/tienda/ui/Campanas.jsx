import { useMemo, useState } from 'react'
import { ArrowLeft, ArrowRight, CalendarClock, Check, Megaphone, Play, RefreshCw, Save, Send, UsersRound } from 'lucide-react'
import { miles, pct } from '../calc/finanzas.js'
import { CATEGORIAS, PARA_CAMPANA, producto } from '../datos/catalogo.js'
import { LISTA_SIMULADA, audiencia, nombreAudiencia, nombreCompleto, resumenBase } from '../datos/socios.js'
import { VIGENCIA } from '../datos/tasas.js'
import { personalizar, resultado } from '../motor/campana.js'
import { enVivoDe } from '../motor/oportunidades.js'
import * as E from '../estado/estado.js'
import { useTienda } from '../estado/TiendaContext.jsx'
import { Btn, Dialogo, Etiqueta, Foto, Nota } from './base.jsx'
import Envio from './Envio.jsx'
import Telefono from './Telefono.jsx'

const PASOS = ['Producto', 'Audiencia', 'Mensaje', 'Vista previa', 'Lanzamiento']
const FOTOS = ['vehiculo', 'auto-seguro', 'vivienda', 'casa', 'familia', 'panaderia', 'taller', 'escolar', 'navidad', 'jubilacion', 'inversion', 'ahorro', 'asesor', 'salud']
const ESTADO = { borrador: ['Borrador', 'neutro'], programada: ['Programada', 'amarillo'], enviando: ['Envío en curso', 'azul'], enviada: ['Enviada', 'verde'] }

function Opcion({ activo, onClick, titulo, detalle, cifra, ...rest }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={activo} className={`flex w-full items-center gap-4 rounded-xl border-2 bg-white px-5 py-4 text-left transition-colors ${activo ? 'border-tn' : 'border-[#DCE3EA] hover:border-tn/50'}`} {...rest}>
      <span className={`grid h-5 w-5 shrink-0 place-items-center rounded-full border-2 ${activo ? 'border-tn bg-tn text-white' : 'border-[#B8C4CF]'}`}>{activo && <Check size={12} strokeWidth={3} aria-hidden />}</span>
      <span className="min-w-0 flex-1">
        <span className="block text-[16.5px] font-semibold text-ink">{titulo}</span>
        {detalle && <span className="block text-[14px] text-muted">{detalle}</span>}
      </span>
      {cifra != null && <span className="titulo num shrink-0 text-[22px] font-extrabold text-tn">{miles(cifra)}</span>}
    </button>
  )
}

function Asistente() {
  const { s, set, hacer, avisar } = useTienda()
  const a = s.ui.asistente
  const p = a.productoId ? producto(a.productoId) : null
  const base = useMemo(resumenBase, [])
  const destinatarios = useMemo(() => audiencia(a.audiencia), [a.audiencia])
  const [confirmar, setConfirmar] = useState(false)
  const [fecha, setFecha] = useState('')
  const poner = (c) => hacer(E.asistente, c)
  const b = a.borrador
  const editar = (c) => poner({ borrador: { ...b, ...c } })
  const muestra = destinatarios.slice(0, 6)
  const socioPrevia = muestra[a.vistaPrevia % Math.max(1, muestra.length)]
  const puede = [true, !!p, !!p && destinatarios.length > 0, !!b, !!b][a.paso - 1]
  const ir = (n) => {
    if (n >= 3 && !b) return set((x) => E.asistente(E.generarBorrador(x), { paso: n }))
    poner({ paso: n })
  }
  const cerrar = () => set((x) => ({ ...x, ui: { ...x.ui, asistente: null } }))

  return (
    <div className="mx-auto max-w-[1440px] px-5 py-5 sm:px-8" data-asistente={a.paso}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <button type="button" onClick={cerrar} className="inline-flex items-center gap-1.5 text-[14.5px] font-semibold text-tn hover:underline"><ArrowLeft size={15} aria-hidden /> Campañas</button>
          <h1 className="mt-1 text-[26px] font-extrabold text-tn-deep">Crear campaña</h1>
        </div>
        <ol className="flex flex-wrap items-center gap-1.5" aria-label="Pasos">
          {PASOS.map((t, i) => {
            const n = i + 1
            const hecho = n < a.paso
            return (
              <li key={t}>
                <button type="button" disabled={n > a.paso && !(n === a.paso + 1 && puede) && !b} onClick={() => ir(n)} aria-current={n === a.paso ? 'step' : undefined} className={`inline-flex h-9 items-center gap-2 rounded-lg px-3 text-[14px] font-semibold transition-colors disabled:opacity-40 ${n === a.paso ? 'bg-tn text-white' : hecho ? 'bg-[#DDF3E6] text-[#0B6B3A]' : 'bg-white text-muted'}`}>
                  <span className="num">{hecho ? <Check size={14} strokeWidth={3} aria-hidden /> : n}</span>
                  <span className="hidden sm:inline">{t}</span>
                </button>
              </li>
            )
          })}
        </ol>
      </div>

      <div className={`mt-5 grid gap-6 ${a.paso >= 3 ? 'lg:grid-cols-[minmax(0,1fr)_380px]' : ''}`}>
        <div className="min-w-0">
          {a.paso === 1 && (
            <section>
              <h2 className="text-[20px] font-bold text-ink">¿Qué producto desea promocionar?</h2>
              <Nota className="mt-1">Productos comerciales del catálogo. Los beneficios para socios y los servicios informativos no se usan en campañas.</Nota>
              {CATEGORIAS.map((c) => {
                const ps = PARA_CAMPANA.filter((x) => x.categoria === c.id)
                if (!ps.length) return null
                return (
                  <div key={c.id} className="mt-5">
                    <h3 className="text-[15px] font-bold text-muted">{c.nombre}</h3>
                    <div className="mt-2 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
                      {ps.map((x) => (
                        <button key={x.id} type="button" onClick={() => poner({ productoId: x.id, borrador: null })} aria-pressed={x.id === a.productoId} data-elegir={x.id} className={`flex items-center gap-3 overflow-hidden rounded-xl border-2 bg-white text-left transition-colors ${x.id === a.productoId ? 'border-tn' : 'border-[#DCE3EA] hover:border-tn/50'}`}>
                          <Foto img={x.img} alt="" className="h-[68px] w-[84px] shrink-0" />
                          <span className="min-w-0 pr-3">
                            <span className="block truncate text-[15px] font-semibold text-ink">{x.nombre}</span>
                            <span className="num block truncate text-[13px] text-muted">{x.tasa != null ? `${pct(x.tasa)} referencial` : x.proveedor ? `Con ${x.proveedor}` : x.tasaTexto}</span>
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )
              })}
            </section>
          )}

          {a.paso === 2 && (
            <section className="max-w-[860px]">
              <h2 className="text-[20px] font-bold text-ink">¿A quién se envía?</h2>
              <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4" data-base>
                {[['Total de socios', base.total], ['Autorizaron promociones', base.autorizados], ['Pidieron la baja', base.bajas], ['Sin autorización', base.sinAutorizacion]].map(([k, v]) => (
                  <div key={k} className="rounded-xl bg-white px-4 py-3">
                    <p className="text-[13px] text-muted">{k}</p>
                    <p className="titulo num text-[24px] font-extrabold text-ink">{miles(v)}</p>
                  </div>
                ))}
              </div>
              <div className="mt-4 space-y-2.5">
                <Opcion activo={a.audiencia.tipo === 'todos'} onClick={() => poner({ audiencia: { tipo: 'todos' } })} titulo="Todos los socios autorizados" detalle="Socios que aceptaron recibir promociones de la Cooperativa." cifra={base.autorizados} data-audiencia="todos" />
                <div className={`rounded-xl border-2 bg-white px-5 py-4 ${a.audiencia.tipo === 'interes' ? 'border-tn' : 'border-[#DCE3EA]'}`}>
                  <p className="text-[16.5px] font-semibold text-ink">Segmento por interés declarado</p>
                  <p className="text-[14px] text-muted">El interés lo indicó el propio socio. No se usan datos sensibles ni inferencias sobre su situación.</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {base.porInteres.map((i) => {
                      const on = a.audiencia.tipo === 'interes' && a.audiencia.interes === i.id
                      return (
                        <button key={i.id} type="button" onClick={() => poner({ audiencia: { tipo: 'interes', interes: i.id } })} aria-pressed={on} data-audiencia={i.id} className={`inline-flex h-10 items-center gap-2 rounded-lg px-3 text-[14.5px] font-semibold transition-colors ${on ? 'bg-tn text-white' : 'bg-[#E9EEF4] text-tn hover:bg-[#dde5ee]'}`}>
                          {i.nombre} <span className="num font-bold">{miles(i.n)}</span>
                        </button>
                      )
                    })}
                  </div>
                </div>
                <Opcion activo={a.audiencia.tipo === 'lista'} onClick={() => poner({ audiencia: { tipo: 'lista' } })} titulo="Lista personalizada (simulada)" detalle="Una lista de ejemplo cargada por el equipo comercial, solo con socios autorizados." cifra={LISTA_SIMULADA} data-audiencia="lista" />
              </div>
              <p className="mt-4 rounded-lg bg-[#DDF3E6] px-4 py-3 text-[15px] text-[#0B6B3A]" data-destinatarios>
                <strong className="num">{miles(destinatarios.length)}</strong> destinatarios. Quedan fuera automáticamente los {miles(base.bajas)} socios que pidieron la baja y los {miles(base.sinAutorizacion)} que no han autorizado promociones.
              </p>
            </section>
          )}

          {a.paso === 3 && (
            <section className="max-w-[820px]">
              <h2 className="text-[20px] font-bold text-ink">Describa la campaña con sus palabras</h2>
              <textarea value={a.instruccion} onChange={(e) => poner({ instruccion: e.target.value })} rows={3} placeholder={E.INSTRUCCION_EJEMPLO} aria-label="Instrucción de la campaña" data-instruccion className="mt-3 w-full rounded-xl border-2 border-[#CBD5DF] bg-white p-4 text-[16px] leading-relaxed text-ink outline-none focus:border-tn" />
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <Btn icono={RefreshCw} onClick={() => hacer(E.generarBorrador, 0)} data-preparar>Preparar mensaje</Btn>
                <Btn variante="linea" onClick={() => hacer(E.generarBorrador, (a.variante ?? 0) + 1)} disabled={!b} data-alternativa>Generar una versión alternativa</Btn>
                {!a.instruccion && <Btn variante="texto" tam="sm" onClick={() => poner({ instruccion: E.INSTRUCCION_EJEMPLO })}>Usar un ejemplo</Btn>}
              </div>
              <Nota className="mt-2">Redacción asistida por plantillas según el producto elegido: es una simulación, no un modelo de IA generando texto en vivo. Todo el contenido es editable.</Nota>
              {b && (
                <div className="tn-entra mt-5 space-y-4 rounded-xl bg-white p-5" data-borrador>
                  <label className="block">
                    <span className="text-[13.5px] font-semibold text-muted">Nombre de la campaña</span>
                    <input value={b.nombre} onChange={(e) => editar({ nombre: e.target.value })} className="mt-1 h-10 w-full rounded-lg border border-[#CBD5DF] px-3 text-[15.5px] outline-none focus:border-tn" />
                  </label>
                  <label className="block">
                    <span className="text-[13.5px] font-semibold text-muted">Titular comercial</span>
                    <input value={b.titular} onChange={(e) => editar({ titular: e.target.value })} className="mt-1 h-10 w-full rounded-lg border border-[#CBD5DF] px-3 text-[15.5px] font-semibold outline-none focus:border-tn" />
                  </label>
                  <label className="block">
                    <span className="text-[13.5px] font-semibold text-muted">Mensaje de WhatsApp · <code className="rounded bg-[#E9EEF4] px-1 text-[12.5px] text-tn">{'{nombre}'}</code> se reemplaza por el nombre de cada socio</span>
                    <textarea value={b.mensaje} onChange={(e) => editar({ mensaje: e.target.value })} rows={9} data-mensaje className="mt-1 w-full rounded-lg border border-[#CBD5DF] p-3 text-[15px] leading-relaxed outline-none focus:border-tn" />
                  </label>
                </div>
              )}
            </section>
          )}

          {a.paso === 4 && b && (
            <section className="max-w-[820px] space-y-5">
              <h2 className="text-[20px] font-bold text-ink">Revise cómo lo verá cada socio</h2>
              <div className="rounded-xl bg-white p-5">
                <p className="text-[14px] font-semibold text-muted">Ver el mensaje como</p>
                <div className="mt-2 flex flex-wrap gap-2" data-personalizacion>
                  {muestra.map((x, i) => (
                    <button key={x.id} type="button" onClick={() => poner({ vistaPrevia: i })} aria-pressed={i === a.vistaPrevia} className={`h-9 rounded-lg px-3 text-[14.5px] font-semibold transition-colors ${i === a.vistaPrevia % muestra.length ? 'bg-tn text-white' : 'bg-[#E9EEF4] text-tn hover:bg-[#dde5ee]'}`}>{nombreCompleto(x)}</button>
                  ))}
                </div>
              </div>
              <div className="rounded-xl bg-white p-5">
                <p className="text-[14px] font-semibold text-muted">Fotografía destacada</p>
                <div className="mt-2 flex gap-2 overflow-x-auto pb-1" data-fotos>
                  {[...new Set([p.img, ...FOTOS])].map((f) => (
                    <button key={f} type="button" onClick={() => editar({ img: f })} aria-pressed={b.img === f} aria-label={`Usar fotografía ${f}`} className={`shrink-0 overflow-hidden rounded-lg border-[3px] ${b.img === f ? 'border-tn' : 'border-transparent opacity-80 hover:opacity-100'}`}>
                      <Foto img={f} alt="" className="h-[60px] w-[90px]" />
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid gap-5 sm:grid-cols-2">
                <div className="rounded-xl bg-white p-5">
                  <p className="text-[14px] font-semibold text-muted">Condiciones de referencia</p>
                  <dl className="mt-2">
                    {(b.condiciones.length ? b.condiciones : [['Condiciones', 'Las confirma un asesor']]).map(([k, v]) => (
                      <div key={k} className="flex justify-between gap-3 border-b border-[#EEF2F5] py-1.5 text-[14.5px] last:border-0"><dt className="text-muted">{k}</dt><dd className="num text-right font-semibold">{v}</dd></div>
                    ))}
                  </dl>
                  <Nota className="mt-2">Fuente: {p.fuente}{p.vigencia ? `, ${p.vigencia}` : ''}. Valores referenciales, no garantizados.</Nota>
                </div>
                <div className="rounded-xl bg-white p-5">
                  <p className="text-[14px] font-semibold text-muted">Audiencia</p>
                  <p className="titulo num mt-1 text-[26px] font-extrabold text-tn">{miles(destinatarios.length)}</p>
                  <p className="text-[14.5px] text-ink">{nombreAudiencia(a.audiencia)}</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Btn variante="linea" tam="sm" icono={UsersRound} onClick={() => poner({ paso: 2 })}>Cambiar audiencia</Btn>
                    <Btn variante="linea" tam="sm" onClick={() => poner({ paso: 3 })}>Editar mensaje</Btn>
                  </div>
                </div>
              </div>
            </section>
          )}

          {a.paso === 5 && b && (
            <section className="max-w-[820px]">
              <h2 className="text-[20px] font-bold text-ink">Todo listo para lanzar</h2>
              <dl className="mt-3 rounded-xl bg-white p-5">
                {[['Campaña', b.nombre], ['Producto', p.nombre], ['Audiencia', `${nombreAudiencia(a.audiencia)} · ${miles(destinatarios.length)} socios`], ['Respuestas rápidas', b.respuestas.join(' · ')], ['Baja de promociones', 'Incluida en cada mensaje']].map(([k, v]) => (
                  <div key={k} className="flex flex-wrap justify-between gap-x-6 gap-y-0.5 border-b border-[#EEF2F5] py-2.5 text-[15.5px] last:border-0"><dt className="text-muted">{k}</dt><dd className="text-right font-semibold text-ink">{v}</dd></div>
                ))}
              </dl>
              <div className="mt-5 grid gap-3 sm:grid-cols-3">
                <Btn variante="linea" tam="lg" icono={Save} onClick={() => { hacer(E.guardarCampana, 'borrador'); avisar('Campaña guardada como borrador.') }} data-guardar>Guardar borrador</Btn>
                <div className="flex gap-2">
                  <input type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} aria-label="Fecha de envío programado" className="h-12 min-w-0 flex-1 rounded-lg border border-[#CBD5DF] bg-white px-2 text-[14.5px] outline-none focus:border-tn" />
                  <Btn variante="linea" tam="lg" icono={CalendarClock} disabled={!fecha} onClick={() => { hacer(E.guardarCampana, 'programada', { programada: fecha }); avisar('Campaña programada (simulación): no se enviará ningún mensaje real.') }} data-programar>Programar</Btn>
                </div>
                <Btn variante="acento" tam="lg" icono={Send} onClick={() => setConfirmar(true)} data-simular-envio>Simular envío masivo</Btn>
              </div>
              <Nota className="mt-3">Nada de esto sale de la demostración: no se envía ningún mensaje real ni se contacta a ninguna persona.</Nota>
            </section>
          )}

          <div className="mt-6 flex items-center gap-2">
            {a.paso > 1 && <Btn variante="linea" icono={ArrowLeft} onClick={() => poner({ paso: a.paso - 1 })}>Atrás</Btn>}
            {a.paso < 5 && <Btn disabled={!puede || (a.paso === 1 && !p)} onClick={() => ir(a.paso + 1)} data-continuar>Continuar <ArrowRight size={16} aria-hidden /></Btn>}
          </div>
        </div>

        {a.paso >= 3 && (
          <aside className="lg:sticky lg:top-[72px] lg:self-start">
            <p className="mb-2 text-center text-[13.5px] font-semibold text-muted">Así llega a {socioPrevia ? nombreCompleto(socioPrevia) : 'cada socio'}</p>
            {b ? (
              <Telefono compacto className="mx-auto h-[560px] w-full max-w-[330px]" inactivo mensajes={[{ de: 'agente', tipo: 'campana', img: b.img, titular: b.titular, texto: socioPrevia ? personalizar(b.mensaje, socioPrevia) : b.mensaje, hora: '10:14' }]} botones={b.respuestas.map((r) => ({ id: r, texto: r }))} />
            ) : (
              <div className="mx-auto grid h-[560px] max-w-[330px] place-items-center rounded-[38px] border-2 border-dashed border-[#CBD5DF] p-8 text-center text-[15px] text-muted">Pulse «Preparar mensaje» para ver la vista previa.</div>
            )}
          </aside>
        )}
      </div>

      {confirmar && (
        <Dialogo titulo="Confirmar la simulación de envío" onClose={() => setConfirmar(false)} pie={<><Btn variante="linea" onClick={() => setConfirmar(false)}>Revisar</Btn><Btn variante="acento" icono={Play} onClick={() => { setConfirmar(false); hacer(E.guardarCampana, 'enviando') }} data-confirmar-envio>Iniciar la simulación</Btn></>}>
          <p className="text-[16px] leading-relaxed text-ink">Se simulará el envío de <strong>{b.nombre}</strong> a <strong className="num">{miles(destinatarios.length)}</strong> socios ficticios que autorizaron promociones.</p>
          <p className="mt-3 rounded-lg border-l-4 border-ty bg-[#FFF8E1] px-4 py-3 text-[15px] text-[#5C4300]">Es una simulación local. No se envía ningún mensaje de WhatsApp real ni se contacta a personas reales.</p>
        </Dialogo>
      )}
    </div>
  )
}

export default function Campanas() {
  const { s, set, hacer } = useTienda()
  if (s.ui.envioId && E.campana(s, s.ui.envioId)) return <Envio c={E.campana(s, s.ui.envioId)} />
  if (s.ui.asistente) return <Asistente />
  const lista = [...s.campanas].reverse()
  return (
    <div className="mx-auto max-w-[1440px] px-5 py-6 sm:px-8" data-campanas>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[30px] font-extrabold text-tn-deep">Campañas</h1>
          <p className="mt-1 max-w-[62ch] text-[16px] text-muted">Promocione un producto entre miles de socios por WhatsApp. Cada socio recibe un mensaje personal y conversa a su ritmo.</p>
        </div>
        <Btn variante="acento" tam="lg" icono={Megaphone} onClick={() => hacer(E.abrirAsistente)} data-crear-campana>Crear campaña</Btn>
      </div>
      <div className="mt-6 grid gap-4">
        {lista.map((c) => {
          const p = producto(c.productoId)
          const r = resultado(c, c.reloj ?? 0, enVivoDe(c, s.convs))
          const [et, tono] = ESTADO[c.estado] ?? ESTADO.borrador
          return (
            <article key={c.id} className="grid items-center gap-5 overflow-hidden rounded-xl border border-[#DCE3EA] bg-white sm:grid-cols-[200px_minmax(0,1fr)]" data-campana={c.id}>
              <Foto img={c.img} alt={p.nombre} className="h-full min-h-[130px] w-full" />
              <div className="flex flex-wrap items-center gap-x-8 gap-y-4 p-5 sm:pl-0">
                <div className="min-w-[220px] flex-1">
                  <p className="flex flex-wrap items-center gap-2"><Etiqueta tono={tono}>{et}</Etiqueta><span className="text-[13.5px] text-muted">{c.fecha ?? (c.programada ? `Programada para ${c.programada}` : 'Campaña simulada')}</span></p>
                  <h2 className="mt-1.5 text-[20px] font-bold text-ink">{c.nombre}</h2>
                  <p className="text-[14.5px] text-muted">{p.nombre} · {nombreAudiencia(c.audiencia)} · <span className="num">{miles(r.audiencia)}</span> socios</p>
                </div>
                {c.reloj > 0 && (
                  <dl className="flex gap-6">
                    {[['Leídos', r.leido], ['Respuestas', r.respondio], ['Oportunidades', r.oportunidades]].map(([k, v]) => (
                      <div key={k}><dt className="text-[13px] text-muted">{k}</dt><dd className="titulo num text-[22px] font-extrabold text-tn">{miles(v)}</dd></div>
                    ))}
                  </dl>
                )}
                <div className="flex flex-wrap gap-2">
                  {c.reloj > 0 ? (
                    <>
                      <Btn variante="linea" tam="sm" onClick={() => set((x) => ({ ...x, ui: { ...x.ui, envioId: c.id } }))}>{c.estado === 'enviando' ? 'Continuar el envío' : 'Ver el envío'}</Btn>
                      <Btn variante="suave" tam="sm" onClick={() => set((x) => E.ir(x, 'resultados'))}>Ver resultados</Btn>
                    </>
                  ) : (
                    <Btn variante="primario" tam="sm" icono={Send} onClick={() => set((x) => ({ ...E.relojCampana(x, c.id, 0.01), ui: { ...x.ui, envioId: c.id } }))}>Simular envío masivo</Btn>
                  )}
                </div>
              </div>
            </article>
          )
        })}
      </div>
      <Nota className="mt-6">Campañas, audiencias y resultados son simulados. Tasas referenciales de {VIGENCIA.periodo}.</Nota>
    </div>
  )
}
