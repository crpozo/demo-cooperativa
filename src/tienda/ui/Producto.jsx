import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, Calculator, Check, ClipboardList, ExternalLink, GitCompareArrows, MessageCircle, Share2, UserRound } from 'lucide-react'
import { CONSULTE, categoria, comparables, producto } from '../datos/catalogo.js'
import { SEGURO_VIDA } from '../datos/tasas.js'
import { usd } from '../calc/finanzas.js'
import { abrirConsulta } from '../estado/estado.js'
import { useTienda } from '../estado/TiendaContext.jsx'
import { Btn, Dato, Dialogo, Etiqueta, Foto, Nota } from './base.jsx'
import { Comparador, MatrizDpf, SimAhorro, SimCredito, SimInversion } from './Simuladores.jsx'
import { useVentana } from './ventana.js'
import { DESDE_PORTAL } from '../../ecosistema/datos/marketplace.js'
import EnlaceMarketplace from './EnlaceMarketplace.jsx'

const Seccion = ({ titulo, children, id }) => (
  <section id={id} className="scroll-mt-[80px] border-t border-[#DCE3EA] py-8">
    <h2 className="text-[22px] font-bold text-ink">{titulo}</h2>
    <div className="mt-4">{children}</div>
  </section>
)

/** Ficha de producto: fotografía, condiciones de referencia, simulador, preguntas y acciones. */
export default function Producto({ p, onVolver, onAbrir, control }) {
  const { set, avisar } = useTienda()
  const ventana = useVentana()
  const [comparar, setComparar] = useState(false)
  const sim = useRef(null)
  useEffect(() => {
    if (ventana) ventana.arriba()
    else window.scrollTo({ top: 0 })
  }, [p.id]) // eslint-disable-line react-hooks/exhaustive-deps
  const destino = p.accion === 'simular-credito' ? producto('cred-consumo') : p.accion === 'simular-inversion' ? producto('inv-dpf') : p
  const conSim = !!destino.sim
  const puedeComparar = conSim && (destino.sim !== 'ahorro' || comparables(destino).length > 0)
  // Consultas del socio desde la tienda: se abren en un teléfono simulado, sin salir del catálogo.
  const whatsapp = () => (control ? undefined : set((x) => abrirConsulta(x, p.id)))
  const asesoria = () => (control ? undefined : set((x) => abrirConsulta(x, p.id, { boton: 'asesor', texto: 'Quisiera hablar con un asesor.' })))
  const compartir = async () => {
    const texto = `${p.nombre} · Cooperativa Politécnica: ${p.desc}`
    try {
      await navigator.clipboard.writeText(texto)
      avisar('Texto del producto copiado para compartir.')
    } catch {
      avisar('No se pudo copiar. Comparta el nombre del producto: ' + p.nombre)
    }
  }
  const irSim = () => sim.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })

  return (
    <article className="bg-white" data-ficha={p.id}>
      <div className="mx-auto max-w-[1440px] px-5 pb-16 sm:px-8">
        <button type="button" onClick={onVolver} className="inline-flex h-12 items-center gap-2 text-[15px] font-semibold text-tn hover:underline">
          <ArrowLeft size={16} aria-hidden /> Volver al catálogo
        </button>
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1.5fr)_minmax(340px,1fr)]">
          <div className="min-w-0">
            <Foto img={p.img} alt={p.nombre} grande prioridad className="aspect-[16/9] w-full rounded-2xl" />
            <div className="pt-7">
              <p className="flex flex-wrap items-center gap-2 text-[14px] font-semibold text-tn">
                {categoria(p.categoria).singular}
                {p.familia && <span className="text-muted">· {p.familia}</span>}
                {p.proveedor && <Etiqueta tono="amarillo">Servicio de {p.proveedor}</Etiqueta>}
                {p.tipo === 'beneficio' && <Etiqueta>Beneficio, no producto comercial</Etiqueta>}
              </p>
              <h1 className="mt-2 text-[36px] font-extrabold leading-[1.08] text-tn-deep sm:text-[44px]">{p.nombre}</h1>
              <p className="mt-3 max-w-[60ch] text-[19px] leading-relaxed text-muted">{p.desc}</p>
            </div>

            <Seccion titulo="¿Para qué sirve?">
              <p className="max-w-[68ch] text-[16.5px] leading-relaxed text-ink">{p.util}</p>
              {p.beneficios.length > 0 && (
                <ul className="mt-5 grid gap-2.5 sm:grid-cols-2">
                  {p.beneficios.map((b) => (
                    <li key={b} className="flex items-start gap-2.5 text-[15.5px] text-ink">
                      <Check size={17} className="mt-0.5 shrink-0 text-[#0B6B3A]" aria-hidden /> {b}
                    </li>
                  ))}
                </ul>
              )}
              {p.aviso && <p className="mt-5 max-w-[68ch] rounded-lg border-l-4 border-ty bg-[#FFF8E1] px-4 py-3 text-[15px] leading-relaxed text-[#5C4300]">{p.aviso}</p>}
            </Seccion>

            {p.matrizDpf && (
              <Seccion titulo="Tasas de referencia por monto y plazo">
                <MatrizDpf />
              </Seccion>
            )}
            {p.tablaVida && (
              <Seccion titulo="Costo mensual de referencia por cobertura">
                <div className="grid max-w-[420px] gap-0">
                  {SEGURO_VIDA.map(([c, v]) => <Dato key={c} k={`Hasta ${usd(c)}`} v={`${usd(v, 2)} al mes`} />)}
                </div>
                <Nota className="mt-3">Valores publicados en el tarifario de servicios complementarios. La contratación y las condiciones las confirma el proveedor.</Nota>
              </Seccion>
            )}

            {conSim && (
              <section ref={sim} className="scroll-mt-[72px] border-t border-[#DCE3EA] py-8" data-simulador>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="text-[22px] font-bold text-ink">{destino.sim === 'credito' ? 'Calcula tu cuota' : destino.sim === 'ahorro' ? 'Calcula tu ahorro' : 'Calcula tu inversión'}{destino !== p ? ` · ${destino.nombre}` : ''}</h2>
                  {puedeComparar && <Btn variante="linea" tam="sm" icono={GitCompareArrows} onClick={() => setComparar(true)}>Comparar</Btn>}
                </div>
                <div className="mt-4">
                  {destino.sim === 'credito' && <SimCredito key={destino.id} p={destino} valores={destino === p ? control?.sim : undefined} onValores={destino === p ? control?.setSim : undefined} />}
                  {destino.sim === 'ahorro' && <SimAhorro key={destino.id} p={destino} />}
                  {destino.sim === 'inversion' && <SimInversion p={destino} />}
                </div>
              </section>
            )}

            <Seccion titulo="Requisitos">
              <p className="text-[16px] text-ink">{p.requisitos ?? CONSULTE}</p>
              <Nota className="mt-2">La Cooperativa no publica los requisitos de este producto en las fuentes consultadas, por eso no se muestran aquí.</Nota>
            </Seccion>

            <Seccion titulo="Preguntas frecuentes">
              <div className="max-w-[760px] divide-y divide-[#E6EBF0] border-y border-[#E6EBF0]">
                {p.faq.map(([q, a]) => (
                  <details key={q} className="group py-1">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-3 text-[16.5px] font-semibold text-ink [&::-webkit-details-marker]:hidden">
                      {q}
                      <span className="text-[22px] font-normal leading-none text-tn transition-transform group-open:rotate-45" aria-hidden>+</span>
                    </summary>
                    <p className="pb-4 text-[15.5px] leading-relaxed text-muted">{a}</p>
                  </details>
                ))}
              </div>
            </Seccion>

            {p.relacionados.length > 0 && (
              <Seccion titulo="También te puede interesar">
                <div className="grid gap-4 sm:grid-cols-3">
                  {p.relacionados.map(producto).map((r) => (
                    <button key={r.id} type="button" onClick={() => onAbrir(r.id)} className="group overflow-hidden rounded-xl border border-[#DCE3EA] text-left hover:border-tn/60" data-relacionado={r.id}>
                      <Foto img={r.img} alt={r.nombre} className="aspect-[16/9] w-full" />
                      <span className="block p-4">
                        <span className="block text-[16px] font-bold text-ink group-hover:text-tn">{r.nombre}</span>
                        <span className="mt-0.5 block text-[14px] text-muted">{r.desc}</span>
                      </span>
                    </button>
                  ))}
                </div>
              </Seccion>
            )}
          </div>

          {/* Columna de decisión */}
          <aside className="lg:sticky lg:top-[calc(var(--chrome,56px)+16px)] lg:self-start">
            <div className="rounded-2xl border border-[#DCE3EA] bg-[#F5F7FA] p-6">
              {p.tasaTexto && (
                <>
                  <p className="text-[14px] text-muted">Tasa de referencia</p>
                  <p className="titulo num mt-0.5 text-[26px] font-extrabold leading-tight text-tn" data-ag="tasa">{p.tasaTexto}</p>
                </>
              )}
              <div className={p.tasaTexto ? 'mt-4' : ''}>
                {p.condiciones.length > 0 ? p.condiciones.map(([k, v]) => <Dato key={k} k={k} v={v} />) : <p className="text-[15.5px] text-ink">{CONSULTE}</p>}
              </div>
              {p.nota && <Nota className="mt-3">{p.nota}</Nota>}
              <Nota className="mt-3">
                {p.vigencia ? `Valores de referencia de ${p.vigencia}. No están garantizados y pueden cambiar.` : 'Información general publicada por la Cooperativa.'}
              </Nota>

              <div className="mt-5 grid gap-2.5">
                {control?.solicitar && <Btn variante="primario" tam="lg" icono={ClipboardList} onClick={control.solicitar} data-accion="solicitar">Iniciar solicitud</Btn>}
                <Btn variante="whatsapp" tam="lg" icono={MessageCircle} onClick={whatsapp} data-accion="whatsapp">Consultar por WhatsApp</Btn>
                <div className="grid grid-cols-2 gap-2.5">
                  {conSim && <Btn variante="linea" icono={Calculator} onClick={irSim} data-accion="simular">Simular</Btn>}
                  {puedeComparar && <Btn variante="linea" icono={GitCompareArrows} onClick={() => setComparar(true)} data-accion="comparar">Comparar</Btn>}
                  {p.asesor && <Btn variante="linea" icono={UserRound} onClick={asesoria} data-accion="asesoria">Solicitar asesoría</Btn>}
                  <Btn variante="linea" icono={Share2} onClick={compartir} data-accion="compartir">Compartir producto</Btn>
                </div>
              </div>
            </div>
            {!control && DESDE_PORTAL[p.id] && (
              <div className="mt-4 rounded-2xl border border-[#DCE3EA] bg-white p-5" data-acceso-marketplace>
                <p className="text-[13px] font-semibold text-muted">PoliMarket · Beneficios exclusivos para socios</p>
                <EnlaceMarketplace productoId={p.id} className="mt-1.5" />
              </div>
            )}
            <p className="mt-4 px-1 text-[13.5px] leading-relaxed text-muted">
              Fuente: {p.fuente}.{' '}
              <a href={p.url} target="_blank" rel="noreferrer noopener" className="inline-flex items-center gap-1 font-semibold text-tn hover:underline">
                Ver fuente oficial <ExternalLink size={13} aria-hidden />
              </a>
            </p>
          </aside>
        </div>
      </div>

      {comparar && (
        <Dialogo titulo={destino.sim === 'ahorro' ? 'Comparar productos de ahorro' : destino.sim === 'inversion' ? 'Comparar plazos de inversión' : `Comparar plazos · ${destino.nombre}`} onClose={() => setComparar(false)} ancho="max-w-[820px]">
          <Comparador p={destino} />
        </Dialogo>
      )}
    </article>
  )
}
