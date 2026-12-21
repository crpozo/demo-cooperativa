import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowRight, ArrowUpRight, Bot, CalendarClock, MapPin, Megaphone, MessageCircle, Phone, Search, SlidersHorizontal, X } from 'lucide-react'
import { CATEGORIAS, DESTACADOS, OBJETIVOS, PRODUCTOS, RANGOS_TASA, TIPOS, buscar, categoria, producto } from '../datos/catalogo.js'
import { VIGENCIA } from '../datos/tasas.js'
import { abrirAsistente, abrirAsistenteGeneral } from '../estado/estado.js'
import { OFICINA } from '../../ecosistema/datos/institucion.js'
import { useTienda } from '../estado/TiendaContext.jsx'
import { Btn, Etiqueta, Foto, Nota } from './base.jsx'
import Producto from './Producto.jsx'
import { CATEGORIAS as CATEGORIAS_MK } from '../../ecosistema/datos/marketplace.js'
import EnlaceMarketplace from './EnlaceMarketplace.jsx'
import { Isotipo } from './Telefono.jsx'
import { href } from '../../ecosistema/rutas.js'

/**
 * Cierre del catálogo: en lugar de seguir describiendo productos, abre los canales de contacto.
 * Teléfono, WhatsApp, horario y dirección son los que publica la Cooperativa; el chat es simulado.
 */
function ContactoAsesor() {
  const { set } = useTienda()
  const chat = (entrada) => set((x) => abrirAsistenteGeneral(x, entrada))
  const canales = [
    { icono: Bot, titulo: 'Asistente virtual', texto: 'Respuestas y simulaciones al instante, las 24 horas.', accion: 'Chatear ahora', fn: () => chat() },
    { icono: MessageCircle, titulo: 'WhatsApp', texto: '098 414 7829', accion: 'Escribir', fn: () => chat() },
    { icono: CalendarClock, titulo: 'Asesoría personalizada', texto: 'Un asesor te contacta para elegir el producto adecuado.', accion: 'Solicitar asesoría', fn: () => chat({ boton: 'asesor', texto: 'Quisiera hablar con un asesor.' }) },
    { icono: Phone, titulo: 'Contact Center 24 horas', texto: '(02) 373 0540', accion: null },
  ]
  return (
    <section className="mt-14 rounded-2xl border border-[#DCE3EA] bg-white p-6 sm:p-8" aria-label="Contacta con un asesor" data-contacto-asesor>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-[28px] font-extrabold text-tn-deep">Contacta con un asesor</h2>
          <p className="mt-1 max-w-[60ch] text-[16px] text-muted">¿No sabes qué producto elegir? Te ayudamos por el canal que prefieras.</p>
        </div>
        <p className="flex items-start gap-2 text-[14px] text-muted">
          <MapPin size={16} className="mt-0.5 shrink-0 text-tn" aria-hidden />
          <span>{OFICINA.nombre} · {OFICINA.direccion}<br />Lunes a viernes 8:30–16:30 · sábados 9:00–13:00</span>
        </p>
      </div>
      <ul className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {canales.map((c) => (
          <li key={c.titulo} className="flex flex-col rounded-xl bg-[#F5F7FA] p-4">
            <span className="grid h-10 w-10 place-items-center rounded-lg bg-tn text-white"><c.icono size={19} aria-hidden /></span>
            <span className="mt-3 text-[16px] font-bold text-ink">{c.titulo}</span>
            <span className="num mt-0.5 flex-1 text-[14.5px] text-muted">{c.texto}</span>
            {c.accion && (
              <button type="button" onClick={c.fn} className="mt-3 inline-flex w-fit items-center gap-1.5 text-[15px] font-semibold text-tn hover:underline">
                {c.accion} <ArrowRight size={15} aria-hidden />
              </button>
            )}
          </li>
        ))}
      </ul>
    </section>
  )
}

/** Franja de PoliMarket en la portada del portal. */
function FranjaMarketplace() {
  return (
    <section className="mt-14 grid gap-6 rounded-2xl bg-tn-deep p-6 text-white sm:p-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] lg:items-center" aria-label="PoliMarket" data-franja-marketplace>
      <div>
        <p className="text-[14px] font-semibold text-ty">PoliMarket</p>
        <h2 className="mt-1 text-[28px] font-extrabold leading-tight !text-white">Beneficios exclusivos para socios</h2>
        <p className="mt-2 max-w-[44ch] text-[16px] leading-relaxed text-white/80">Vehículos, tecnología, salud y más, con condiciones preferenciales de comercios aliados y financiamiento de tu Cooperativa.</p>
        <a href={href('/marketplace', { desde: 'portal' })} className="mt-5 inline-flex h-11 items-center gap-2 rounded-lg bg-ty px-5 text-[15.5px] font-bold text-tn-deep transition-colors hover:bg-[#ffc61a]">
          Explorar PoliMarket <ArrowRight size={16} aria-hidden />
        </a>
      </div>
      <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {CATEGORIAS_MK.map((c) => (
          <li key={c.id}>
            <a href={href('/marketplace', { categoria: c.id, desde: 'portal' })} className="flex h-12 items-center justify-between gap-2 rounded-lg border border-white/15 px-3.5 text-[15px] font-semibold text-white/90 transition-colors hover:border-white/40 hover:bg-white/5">
              {c.nombre} <ArrowUpRight size={15} className="shrink-0 text-white/50" aria-hidden />
            </a>
          </li>
        ))}
      </ul>
    </section>
  )
}

const SUGERENCIAS = ['carro', 'casa', 'negocio', 'navidad', 'jubilación', 'invertir', 'seguro']
const CON_FOTO = new Set(['creditos', 'ahorros', 'inversiones', 'seguros'])

function Tarjeta({ p, onAbrir, coop, onCampana }) {
  return (
    <article className="group flex flex-col overflow-hidden rounded-xl border border-[#DCE3EA] bg-white transition-colors hover:border-tn/60" data-producto={p.id}>
      <button type="button" onClick={() => onAbrir(p.id)} className="block text-left" aria-label={`Ver ${p.nombre}`} data-ag-abrir>
        <Foto img={p.img} alt={p.nombre} className="aspect-[2/1] w-full transition-transform duration-500 group-hover:scale-[1.03]" />
      </button>
      <div className="flex flex-1 flex-col p-4">
        <p className="text-[13px] font-semibold text-tn">{p.familia ?? (p.proveedor ? `Con ${p.proveedor}` : categoria(p.categoria).singular)}</p>
        <h3 className="mt-1 text-[17px] font-bold leading-tight text-ink">{p.nombre}</h3>
        <p className="mt-1 line-clamp-2 flex-1 text-[14.5px] leading-snug text-muted">{p.desc}</p>
        {p.tasaTexto && <p className="num mt-3 text-[14.5px] font-semibold text-ink">{p.tasaTexto}</p>}
        <div className="mt-4 flex items-center justify-between gap-2">
          <button type="button" onClick={() => onAbrir(p.id)} className="inline-flex items-center gap-1.5 text-[15px] font-semibold text-tn hover:underline">
            Ver detalle <ArrowRight size={15} aria-hidden />
          </button>
          {coop && (p.disponibilidad === 'comercial' || p.disponibilidad === 'cotizacion') && (
            <Btn variante="suave" tam="sm" icono={Megaphone} onClick={() => onCampana(p.id)}>
              Crear campaña
            </Btn>
          )}
        </div>
      </div>
    </article>
  )
}

const LOGOS = { Tigo: 'marcas/tigo.png' }
const BASE_URL = import.meta.env.BASE_URL
/** Marca del beneficio: el logo del aliado o, si es propio, el de la Cooperativa. */
const MarcaFila = ({ p }) => (
  <span className="grid h-11 w-14 shrink-0 place-items-center rounded-lg border border-[#E6EBF0] bg-white p-1.5" aria-hidden>
    {LOGOS[p.proveedor] ? <img src={`${BASE_URL}tienda/${LOGOS[p.proveedor]}`} alt="" className="max-h-full max-w-full object-contain" /> : <Isotipo lado={30} />}
  </span>
)
const Fila = ({ p, onAbrir }) => (
  <button type="button" onClick={() => onAbrir(p.id)} data-producto={p.id} className="group flex w-full min-w-0 items-center gap-4 border-b border-[#E6EBF0] px-1 py-3.5 text-left last:border-0 hover:bg-white">
    {p.categoria === 'beneficios' && <MarcaFila p={p} />}
    <span className="min-w-0 flex-1">
      <span className="block text-[16px] font-semibold text-ink group-hover:text-tn">{p.nombre}</span>
      <span className="block truncate text-[14.5px] text-muted">{p.desc}</span>
    </span>
    {p.tasaTexto && <span className="num hidden shrink-0 text-[14.5px] font-semibold text-ink sm:block">{p.tasaTexto}</span>}
    {p.proveedor && <Etiqueta>{p.proveedor}</Etiqueta>}
    <ArrowUpRight size={17} className="shrink-0 text-muted group-hover:text-tn" aria-hidden />
  </button>
)

/**
 * Catálogo de la tienda. Sin `control` funciona solo (pestaña Catálogo). Con `control` lo maneja el
 * agente dentro del navegador simulado: búsqueda, producto abierto y valores del simulador vienen de fuera.
 */
export default function Catalogo({ control, categoriaRuta } = {}) {
  const { s, set, hacer } = useTienda()
  // La tienda es la vista del socio: sin herramientas internas de la Cooperativa.
  const coop = false
  const [qLocal, setQLocal] = useState('')
  const q = control ? control.q : qLocal
  const setQ = control ? control.setQ ?? (() => {}) : setQLocal
  const [cat, setCat] = useState('todos')
  const [f, setF] = useState({})
  const [verFiltros, setVerFiltros] = useState(false)
  const lista = useRef(null)
  const abrir = control ? control.abrir ?? (() => {}) : (id) => set((x) => ({ ...x, ui: { ...x.ui, productoId: id } }))
  const campana = (id) => hacer(abrirAsistente, id)
  const abierto = control ? control.productoId : s.ui.productoId
  const activos = Object.values(f).filter(Boolean).length
  const filtrando = q.trim() !== '' || cat !== 'todos' || activos > 0
  const resultados = useMemo(() => buscar({ q, categoria: cat, ...f }), [q, cat, f])
  const irALista = () => setTimeout(() => lista.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 30)
  // Categoría elegida en la cabecera del portal (`#/portal?categoria=…`).
  useEffect(() => {
    if (control) return
    setCat(CATEGORIAS.some((c) => c.id === categoriaRuta) ? categoriaRuta : 'todos')
    if (categoriaRuta) irALista()
  }, [categoriaRuta]) // eslint-disable-line react-hooks/exhaustive-deps
  const limpiar = () => {
    setQ('')
    setCat('todos')
    setF({})
  }
  if (abierto && producto(abierto)) return <Producto p={producto(abierto)} onVolver={() => abrir(null)} onAbrir={abrir} control={control} />

  const [principal, ...otros] = DESTACADOS
  const grupos = CATEGORIAS.map((c) => ({ c, ps: resultados.filter((p) => p.categoria === c.id) })).filter((g) => g.ps.length)
  const sel = 'h-10 rounded-lg border border-[#CBD5DF] bg-white px-3 text-[14.5px] text-ink outline-none focus:border-tn'

  return (
    <div>
      {/* Portada */}
      <section className="bg-white">
        <div className="mx-auto grid max-w-[1440px] items-stretch gap-8 px-5 py-8 sm:px-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:py-10">
          <div className="flex flex-col justify-center">
            <span className="h-1 w-12 bg-ty" aria-hidden />
            <h1 className="mt-5 text-[40px] font-extrabold leading-[1.05] text-tn-deep sm:text-[52px]">¿Qué quieres hacer realidad?</h1>
            <p className="mt-4 max-w-[46ch] text-[18px] leading-relaxed text-muted">Encuentra una alternativa para comprar tu vehículo, financiar tu vivienda, ahorrar o invertir.</p>
            <form
              role="search"
              className="mt-6 flex h-14 max-w-[560px] items-center gap-3 rounded-xl border-2 border-[#CBD5DF] bg-white px-4 focus-within:border-tn"
              onSubmit={(e) => {
                e.preventDefault()
                irALista()
              }}
            >
              <Search size={20} className="shrink-0 text-muted" aria-hidden />
              <input
                type="search"
                data-buscar
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Buscar créditos, ahorros, inversiones y más..."
                aria-label="Buscar en el catálogo"
                className="h-full min-w-0 flex-1 bg-transparent text-[17px] text-ink outline-none placeholder:text-[#8696A5]"
              />
              {q && (
                <button type="button" onClick={() => setQ('')} aria-label="Borrar búsqueda" className="grid h-8 w-8 place-items-center rounded-md text-muted hover:bg-[#E9EEF4]">
                  <X size={17} aria-hidden />
                </button>
              )}
            </form>
            <p className="mt-3 flex flex-wrap items-center gap-x-1 gap-y-1 text-[14.5px] text-muted">
              Prueba con
              {SUGERENCIAS.map((x) => (
                <button key={x} type="button" onClick={() => { setQ(x); irALista() }} className="rounded-md px-1.5 py-0.5 font-semibold text-tn hover:bg-[#E9EEF4]">
                  {x}
                </button>
              ))}
            </p>
          </div>
          <button type="button" onClick={() => abrir(principal.id)} className="group relative block min-h-[220px] overflow-hidden rounded-2xl text-left lg:min-h-[290px]" aria-label={`Ver ${principal.nombre}`}>
            <Foto img={principal.img} alt="Vehículo en una avenida de Quito" grande prioridad className="absolute inset-0 h-full w-full transition-transform duration-700 group-hover:scale-[1.03]" />
            <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-tn-deep/95 via-tn-deep/60 to-transparent p-6 pt-24 text-white">
              <span className="text-[14px] font-semibold text-ty">Destacado · {principal.nombre}</span>
              <span className="titulo mt-1 block text-[28px] font-bold leading-tight sm:text-[32px]">Tu próximo vehículo, con cuotas fijas</span>
              <span className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-1 text-[16px] text-white/90">
                <span className="num font-semibold">{principal.tasaTexto} referencial</span>
                <span className="inline-flex items-center gap-1.5 font-semibold">Calcular mi cuota <ArrowRight size={16} aria-hidden /></span>
              </span>
            </span>
          </button>
        </div>
      </section>

      {/* Categorías */}
      <div className="sticky top-[var(--chrome,56px)] z-20 border-y border-[#DCE3EA] bg-white/95 backdrop-blur">
        <div className="no-scrollbar mx-auto flex max-w-[1440px] items-center gap-2 overflow-x-auto px-5 py-2.5 sm:px-8">
          {[{ id: 'todos', nombre: 'Todos' }, ...CATEGORIAS].map((c) => (
            <button
              key={c.id}
              type="button"
              data-categoria={c.id}
              onClick={() => { setCat(c.id); if (c.id !== 'todos') irALista() }}
              aria-pressed={cat === c.id}
              className={`h-9 shrink-0 rounded-full px-4 text-[15px] font-semibold transition-colors ${cat === c.id ? 'bg-tn text-white' : 'text-ink hover:bg-[#E9EEF4]'}`}
            >
              {c.nombre}
            </button>
          ))}
          <span className="ml-auto" />
          <Btn variante={activos ? 'suave' : 'linea'} tam="sm" icono={SlidersHorizontal} onClick={() => setVerFiltros((v) => !v)} aria-expanded={verFiltros}>
            Filtros{activos ? ` (${activos})` : ''}
          </Btn>
        </div>
        {verFiltros && (
          <div className="mx-auto flex max-w-[1440px] flex-wrap items-center gap-3 px-5 pb-3 sm:px-8">
            <select className={sel} aria-label="Objetivo financiero" value={f.objetivo ?? ''} onChange={(e) => setF((x) => ({ ...x, objetivo: e.target.value || undefined }))}>
              <option value="">Objetivo financiero</option>
              {OBJETIVOS.map((o) => <option key={o.id} value={o.id}>{o.nombre}</option>)}
            </select>
            <select className={sel} aria-label="Tasa de referencia" value={f.tasa ?? ''} onChange={(e) => setF((x) => ({ ...x, tasa: e.target.value || undefined }))}>
              <option value="">Tasa de referencia</option>
              {RANGOS_TASA.map((o) => <option key={o.id} value={o.id}>{o.nombre}</option>)}
            </select>
            <select className={sel} aria-label="Tipo de producto" value={f.tipo ?? ''} onChange={(e) => setF((x) => ({ ...x, tipo: e.target.value || undefined }))}>
              <option value="">Tipo de producto</option>
              {TIPOS.map((o) => <option key={o.id} value={o.id}>{o.nombre}</option>)}
            </select>
            {[['simulador', 'Con simulador'], ['asesor', 'Con asesoría']].map(([k, t]) => (
              <label key={k} className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-lg border border-[#CBD5DF] bg-white px-3 text-[14.5px] font-medium text-ink">
                <input type="checkbox" checked={!!f[k]} onChange={(e) => setF((x) => ({ ...x, [k]: e.target.checked || undefined }))} className="h-4 w-4 accent-[#073B63]" />
                {t}
              </label>
            ))}
            {filtrando && <Btn variante="texto" tam="sm" onClick={limpiar}>Quitar filtros</Btn>}
          </div>
        )}
      </div>

      <div className="mx-auto max-w-[1440px] px-5 pb-16 sm:px-8">
        {!filtrando && (
          <>
            {/* Destacados */}
            <section className="pt-10" aria-label="Productos destacados">
              <div className="grid gap-5 md:grid-cols-3">
                {otros.map((p) => (
                  <button key={p.id} type="button" onClick={() => abrir(p.id)} className="group relative block h-[160px] overflow-hidden rounded-2xl text-left" data-destacado={p.id}>
                    <Foto img={p.img} alt={p.nombre} grande className="absolute inset-0 h-full w-full transition-transform duration-700 group-hover:scale-[1.04]" />
                    <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-tn-deep/95 via-tn-deep/55 to-transparent p-5 pt-16 text-white">
                      <span className="titulo block text-[22px] font-bold leading-tight">{p.id === 'aho-escolar' ? 'Ahorro programado' : p.nombre}</span>
                      <span className="mt-0.5 block text-[15px] text-white/85">{p.desc}</span>
                    </span>
                  </button>
                ))}
              </div>
            </section>

            {!control && <FranjaMarketplace />}

          </>
        )}

        {/* Catálogo completo */}
        <section ref={lista} className="scroll-mt-[120px] pt-14" aria-label="Catálogo completo">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-[28px] font-extrabold text-tn-deep">{filtrando ? 'Resultados' : 'Todo el catálogo'}</h2>
              <p className="mt-1 text-[15.5px] text-muted" data-conteo>
                {resultados.length} {resultados.length === 1 ? 'producto' : 'productos'}{filtrando ? ` de ${PRODUCTOS.length}` : ' y servicios de la Cooperativa'}
                {q.trim() && <> para «{q.trim()}»</>}
              </p>
            </div>
            {filtrando && <Btn variante="linea" tam="sm" icono={X} onClick={limpiar}>Ver todo el catálogo</Btn>}
          </div>

          {resultados.length === 0 && (
            <div className="mt-8 rounded-xl border border-dashed border-[#CBD5DF] bg-white p-10 text-center">
              <p className="titulo text-[20px] font-bold text-ink">No encontramos productos con esa búsqueda</p>
              <p className="mt-1 text-[15.5px] text-muted">Prueba con otra palabra, por ejemplo «carro», «casa» o «ahorro», o revisa todo el catálogo.</p>
              <Btn className="mt-5" onClick={limpiar}>Ver todo el catálogo</Btn>
            </div>
          )}

          {grupos.map(({ c, ps }) => {
            // Las modalidades secundarias de ahorro solo aparecen al buscar: la portada no repite productos.
            const principales = filtrando ? ps : ps.filter((p) => !p.secundario)
            return (
              <div key={c.id} className="pt-9" data-grupo={c.id}>
                <h3 className="flex items-baseline gap-3 text-[21px] font-bold text-ink">
                  {c.nombre}
                  <span className="num text-[15px] font-medium text-muted">{principales.length}</span>
                </h3>
                {c.id === 'seguros' && <Nota className="mt-1">Servicios prestados por aliados de la Cooperativa. La Cooperativa no emite estos seguros.</Nota>}
                {c.id === 'beneficios' && <Nota className="mt-1">Beneficios para socios, no productos comerciales. Están sujetos al reglamento y no implican elegibilidad automática.</Nota>}
                {c.id === 'beneficios' && !control && <EnlaceMarketplace texto="Explorar todos los beneficios para socios" className="mt-2" />}
                {c.id === 'digitales' && <Nota className="mt-1">Canales de la Cooperativa. En esta demostración son informativos: no se ejecuta ninguna transacción.</Nota>}
                {CON_FOTO.has(c.id) ? (
                  <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                    {principales.map((p) => <Tarjeta key={p.id} p={p} onAbrir={abrir} coop={coop} onCampana={campana} />)}
                  </div>
                ) : (
                  <div className="mt-3 grid gap-x-10 md:grid-cols-2">{principales.map((p) => <Fila key={p.id} p={p} onAbrir={abrir} />)}</div>
                )}
              </div>
            )
          })}
          {!control && <ContactoAsesor />}
          <Nota className="mt-12 border-t border-[#DCE3EA] pt-5">
            Tasas y condiciones de referencia tomadas del {VIGENCIA.documento.toLowerCase()}, vigente desde {VIGENCIA.periodo}. Pueden cambiar y no constituyen una oferta. Demostración con datos simulados.
          </Nota>
        </section>
      </div>
    </div>
  )
}
