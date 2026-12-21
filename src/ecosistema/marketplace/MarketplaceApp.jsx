import { useEffect, useMemo, useState } from 'react'
import { ArrowLeft, ArrowRight, BadgeCheck, BadgePercent, Bot, Calculator, Car, Check, ChevronDown, ChevronLeft, ChevronRight, Gem, GraduationCap, Handshake, Heart, HeartPulse, Laptop, MapPin, Plane, Search, ShieldCheck, Smartphone, Sofa, Sparkles, Store, UserRound, X, Zap } from 'lucide-react'
import { cuotaFrancesa, usd } from '../../tienda/calc/finanzas.js'
import { producto } from '../../tienda/datos/catalogo.js'
import { abrirAsistenteGeneral, abrirConsulta, alternarFavorito } from '../../tienda/estado/estado.js'
import { useTienda } from '../../tienda/estado/TiendaContext.jsx'
import { Foto } from '../../tienda/ui/base.jsx'
import { ALIADOS, AVISO_CONVENIOS, CATEGORIAS, MARCAS_VEHICULOS, OFERTAS, VIGENCIA_CONVENIOS, ahorro, aliado, categoria as cat, cotizarSeguroVehicular, descuento, destacadas, oferta as buscarOferta, ofertasDe, precio } from '../datos/marketplace.js'
import { href, ir } from '../rutas.js'
import AppSwitcher, { IndicadorDemo } from '../AppSwitcher.jsx'
import AsistenteFlotante, { ConsultaWhatsApp } from '../AsistenteFlotante.jsx'

const ICONO = { vehiculos: Car, tecnologia: Laptop, telefonia: Smartphone, salud: HeartPulse, seguros: ShieldCheck, hogar: Sofa, educacion: GraduationCap, viajes: Plane, joyeria: Gem }
const BASE = import.meta.env.BASE_URL
const SOCIO = { n: 0, nombre: 'Andrés', apellido: 'Torres', intereses: ['vehiculo'] }
const norm = (t) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
const SERIF = "Georgia, 'Times New Roman', serif"
const ANCHO = 'mx-auto w-full max-w-[1520px] px-4 sm:px-8'

/** Logo de la marca; si es solo un símbolo va con el nombre, y sin archivo, el nombre como logotipo. */
export function LogoAliado({ a, alto = 'h-7' }) {
  if (a.logo)
    return (
      <span className="inline-flex items-center gap-2">
        <img src={`${BASE}tienda/${a.logo}`} alt={a.simbolo ? '' : a.nombre} className={`${alto} w-auto max-w-[120px] object-contain`} loading="lazy" />
        {a.simbolo && <span className="font-manrope text-[15px] font-extrabold tracking-[-0.01em] text-ink">{a.nombre}</span>}
      </span>
    )
  return <span className={`font-manrope leading-tight text-ink ${a.generico ? 'text-[13.5px] font-semibold' : 'text-[15.5px] font-extrabold tracking-[-0.02em]'}`}>{a.nombre}</span>
}

/* ───────── Cabecera ───────── */

function Marca() {
  return (
    <a href={href('/marketplace')} className="flex shrink-0 items-center gap-2" aria-label="PoliMarket · inicio">
      <span className="grid h-9 w-9 place-items-center rounded-md bg-tn-deep text-ty" aria-hidden>
        <BadgePercent size={21} strokeWidth={2.3} />
      </span>
      <span className="font-manrope text-[28px] font-extrabold leading-none tracking-[-0.04em] text-tn-deep">
        Poli<span className="text-tn">Market</span>
      </span>
    </a>
  )
}

function Buscador({ q, setQ, className = '' }) {
  const enviar = (e) => {
    e.preventDefault()
    if (q.trim()) ir('/marketplace', { q: q.trim() })
  }
  return (
    <form role="search" onSubmit={enviar} className={`h-12 min-w-0 items-center gap-3 rounded-full bg-[#EEF1F5] px-4 focus-within:bg-white focus-within:ring-2 focus-within:ring-tn-deep ${className}`}>
      <button type="submit" aria-label="Buscar" className="shrink-0 text-ink"><Search size={21} aria-hidden /></button>
      <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Kia Sportage con precio de socio" aria-label="Buscar en PoliMarket" className="h-full min-w-0 flex-1 bg-transparent text-[16.5px] text-ink outline-none placeholder:text-ink/60" />
    </form>
  )
}

const AVISOS = [
  ['Ofertas de diciembre: ahorra hasta $2.200 en tu vehículo.', { categoria: 'vehiculos' }, 'Ver ofertas'],
  ['Nuevo: cotiza el seguro de tu auto en un minuto.', { categoria: 'seguros', cotizar: 'vehiculo' }, 'Cotizar'],
  ['Planes Tigo para socios desde $19,90 al mes.', { categoria: 'telefonia' }, 'Ver planes'],
]

function BarraAvisos() {
  const [i, setI] = useState(0)
  useEffect(() => {
    const t = setInterval(() => setI((x) => (x + 1) % AVISOS.length), 7000)
    return () => clearInterval(t)
  }, [])
  const [texto, destino, accion] = AVISOS[i]
  const mover = (d) => setI((x) => (x + d + AVISOS.length) % AVISOS.length)
  return (
    <div className="flex h-11 items-center justify-between gap-2 bg-[#FFE38A] px-3 text-[15px] text-ink sm:px-[12%]" data-mk-avisos>
      <button type="button" onClick={() => mover(-1)} aria-label="Aviso anterior" className="grid h-8 w-8 shrink-0 place-items-center rounded-full hover:bg-black/5"><ChevronLeft size={18} aria-hidden /></button>
      <p className="min-w-0 truncate text-center">
        {texto}{' '}
        <a href={href('/marketplace', destino)} className="font-semibold underline underline-offset-2">{accion}</a>
      </p>
      <button type="button" onClick={() => mover(1)} aria-label="Aviso siguiente" className="grid h-8 w-8 shrink-0 place-items-center rounded-full hover:bg-black/5"><ChevronRight size={18} aria-hidden /></button>
    </div>
  )
}

function Cabecera({ categoria, favoritos, qInicial, onAyuda, ofertas }) {
  const [q, setQ] = useState(qInicial ?? '')
  useEffect(() => setQ(qInicial ?? ''), [qInicial])
  const link = (on) => `flex shrink-0 items-center gap-1.5 border-b-2 px-3 text-[15.5px] transition-colors ${on ? 'border-ink text-ink' : 'border-transparent text-ink hover:border-ink/30'}`
  return (
    <header className="sticky top-0 z-40 bg-white" data-mk-cabecera>
      <BarraAvisos />
      <div className="mx-auto hidden h-9 max-w-[1440px] items-center justify-between px-8 text-[14px] font-medium text-ink lg:flex">
        <span className="flex items-center gap-6">
          <a href={href('/marketplace', { seccion: 'promesa' })} className="inline-flex items-center gap-1.5 hover:underline"><ShieldCheck size={16} aria-hidden /> La promesa PoliMarket</a>
          <a href={href('/portal')} className="hover:underline">Portal financiero</a>
          <a href={href('/marketplace', { seccion: 'marcas' })} className="hover:underline">Marcas aliadas</a>
        </span>
        <span className="flex items-center gap-5">
          <span className="inline-flex items-center gap-1.5"><MapPin size={15} aria-hidden /> Matriz Quito</span>
          <IndicadorDemo />
        </span>
      </div>
      <div className="mx-auto flex h-[72px] max-w-[1440px] items-center gap-3 px-3 sm:gap-6 sm:px-8">
        <span className="flex shrink-0 items-center gap-2 sm:gap-3">
          <AppSwitcher />
          <Marca />
        </span>
        <Buscador q={q} setQ={setQ} className="hidden flex-1 md:flex" />
        <span className="ml-auto md:ml-0" />
        <button type="button" onClick={onAyuda} className="hidden text-[16.5px] font-medium text-ink hover:underline lg:block">¿Necesitas ayuda?</button>
        <a href={href('/portal')} className="hidden text-[16.5px] font-medium text-ink hover:underline xl:block">Financiar</a>
        <span className="relative grid h-10 w-10 place-items-center" title="Guardados en esta demostración">
          <Heart size={22} className={favoritos ? 'fill-tr text-tr' : 'text-ink'} aria-hidden />
          {favoritos > 0 && <span className="num absolute right-0 top-0 grid h-4 min-w-4 place-items-center rounded-full bg-tr px-1 text-[10.5px] font-bold text-white">{favoritos}</span>}
          <span className="sr-only">{favoritos} guardados</span>
        </span>
        <span className="grid h-10 w-10 place-items-center rounded-full text-ink" title="Andrés Torres · Socio S-00001"><UserRound size={22} aria-hidden /><span className="sr-only">Andrés Torres</span></span>
      </div>
      <nav aria-label="Categorías" className="border-b border-[#E6EBF0]">
        <div className="no-scrollbar mx-auto flex h-12 max-w-[1440px] items-stretch justify-start gap-1 overflow-x-auto px-3 sm:px-8 xl:justify-center">
          <a href={href('/marketplace', { seccion: 'ofertas' })} className={`${link(ofertas)} !text-tr`} data-mk-ofertas-mes>
            <Sparkles size={17} aria-hidden /> Ofertas del mes
          </a>
          {CATEGORIAS.filter((c) => c.barra).map((c) => (
            <a key={c.id} href={href('/marketplace', { categoria: c.id })} aria-current={categoria === c.id ? 'page' : undefined} data-mk-categoria={c.id} className={link(categoria === c.id)}>
              {c.nombre}
            </a>
          ))}
          <a href={href('/marketplace', { seccion: 'categorias' })} className={link(false)}>Más</a>
          <span className="mx-2 my-3 w-px shrink-0 bg-[#DCE3EA]" aria-hidden />
          <a href={href('/marketplace', { categoria: 'seguros', cotizar: 'vehiculo' })} className={link(false)}><ShieldCheck size={17} aria-hidden /> Cotizar seguro</a>
          <a href={href('/portal', { producto: 'cred-vehicular' })} className={link(false)}><Calculator size={17} aria-hidden /> Simular crédito</a>
        </div>
      </nav>
      <div className="border-b border-[#E6EBF0] px-3 py-2 md:hidden">
        <Buscador q={q} setQ={setQ} className="flex" />
      </div>
    </header>
  )
}

/* ───────── Piezas comunes ───────── */

/** Fondo pastel por categoría: los colores de la Cooperativa, suavizados. */
const PASTEL = { vehiculos: '#E8F0F8', seguros: '#EAF4EE', telefonia: '#FFF5D6', educacion: '#F1EDF8', viajes: '#E6F3F4', joyeria: '#FBEDEA', tecnologia: '#EEF1F5', salud: '#EAF4EE', hogar: '#FAF1E4' }

/** Versiones ilustrativas de cada vehículo: como elegir el estado o la capacidad en una tienda en línea. */
export const VERSIONES = [
  { id: 'base', nombre: 'Base', extra: 0 },
  { id: 'intermedia', nombre: 'Intermedia', extra: 1800 },
  { id: 'full', nombre: 'Full equipo', extra: 3900 },
]

/** Precio con los centavos en superíndice, como en las tiendas en línea. */
function PrecioGrande({ n, mensual, className = 'text-[26px]' }) {
  const [ent, dec] = n.toFixed(2).split('.')
  return (
    <span className={`num font-bold leading-none text-ink ${className}`}>
      <sup className="top-[-0.55em] text-[0.5em]">$</sup>
      {Number(ent).toLocaleString('es-EC')}
      <sup className="top-[-0.55em] text-[0.5em]">{dec}</sup>
      {mensual && <span className="ml-1 text-[0.5em] font-semibold text-muted">al mes</span>}
    </span>
  )
}

function Tarjeta({ o, fav, onFav, etiqueta = 'Convenio para socios', borde = true }) {
  const a = aliado(o.aliado)
  const ficha = (o.detalles ?? []).slice(0, 3).map(([, v]) => v).join(' · ')
  const [marca, ...resto] = o.nombre.split(' ')
  const titulo = o.categoria === 'vehiculos' ? `${o.nombre.replace(/\s\d{4}$/, '')} · ${o.nombre.match(/\d{4}$/)?.[0] ?? ''}` : o.nombre
  return (
    <article className={`group relative flex min-w-0 flex-col rounded-2xl bg-white p-5 ${borde ? 'border border-[#E4E9EF]' : ''} transition-shadow hover:shadow-[0_12px_32px_-18px_rgba(6,25,43,0.4)]`} data-oferta={o.id}>
      <p className="text-[14px] font-semibold text-tn">{etiqueta}</p>
      <button type="button" onClick={() => onFav(o.id)} aria-pressed={fav} aria-label={fav ? 'Quitar de guardados' : 'Guardar'} className="absolute right-4 top-4 grid h-9 w-9 place-items-center rounded-full text-ink transition-colors hover:bg-[#F1F4F7] hover:text-tr">
        <Heart size={18} className={fav ? 'fill-tr text-tr' : ''} aria-hidden />
      </button>
      <a href={href('/marketplace', { oferta: o.id })} className="mt-3 block overflow-hidden rounded-xl" aria-label={`Ver ${o.nombre}`}>
        <Foto img={o.img} alt={o.nombre} className="aspect-[4/3] w-full transition-transform duration-500 group-hover:scale-[1.03]" />
      </a>
      <a href={href('/marketplace', { oferta: o.id })} className="flex flex-1 flex-col pt-4">
        <span className="inline-flex w-fit items-center gap-1.5 bg-[#BFF0D4] px-2.5 py-1 text-[14px] font-medium text-[#0A5A33]"><Zap size={14} className="fill-current" aria-hidden /> Precio de socio</span>
        <h3 className="mt-2.5 text-[18px] font-medium leading-snug text-ink group-hover:underline">{titulo || `${marca} ${resto.join(' ')}`}</h3>
        <p className="mt-0.5 line-clamp-2 text-[15px] leading-snug text-muted">{ficha || `${a.nombre} · ${o.condicion}`}</p>
        <span className="flex-1" />
        <span className="mt-4"><PrecioGrande n={o.socio} mensual={o.mensual} /></span>
        <span className="num mt-1.5 text-[15px] font-medium text-[#0B7A43]">Ahorras {precio(ahorro(o), o.mensual)} con el convenio</span>
        <span className="num text-[14px] text-muted"><span className="line-through">{precio(o.precio, o.mensual)}</span> precio comercial</span>
      </a>
    </article>
  )
}

/** Carrusel de ofertas con flechas, como en las tiendas en línea; en móvil se desliza con el dedo. */
function FilaOfertas({ titulo, ofertas, ver, favs, onFav, id }) {
  const [caja, setCaja] = useState(null)
  if (!ofertas.length) return null
  const mover = (d) => caja?.scrollBy({ left: d * caja.clientWidth * 0.8, behavior: 'smooth' })
  return (
    <section className="mt-14" aria-label={titulo} data-mk-fila={id}>
      <div className="flex items-end justify-between gap-4">
        <h2 className="text-[26px] font-extrabold tracking-[-0.02em] text-ink">{titulo}</h2>
        <span className="flex shrink-0 items-center gap-2">
          {ver && (
            <a href={ver} className="mr-2 text-[15px] font-semibold text-ink underline underline-offset-4 hover:text-tn">
              Ver todo
            </a>
          )}
          <button type="button" onClick={() => mover(-1)} aria-label="Anteriores" className="hidden h-10 w-10 place-items-center rounded-full border border-[#CBD5DF] text-ink hover:border-tn-deep sm:grid"><ChevronLeft size={18} aria-hidden /></button>
          <button type="button" onClick={() => mover(1)} aria-label="Siguientes" className="hidden h-10 w-10 place-items-center rounded-full border border-[#CBD5DF] text-ink hover:border-tn-deep sm:grid"><ChevronRight size={18} aria-hidden /></button>
        </span>
      </div>
      <div ref={setCaja} className="no-scrollbar -mx-4 mt-5 grid snap-x auto-cols-[62%] grid-flow-col gap-4 overflow-x-auto scroll-smooth px-4 pb-2 sm:mx-0 sm:auto-cols-[38%] sm:px-0 lg:auto-cols-[calc((100%-3rem)/4)] 2xl:auto-cols-[calc((100%-4rem)/5)]">
        {ofertas.map((o) => (
          <div key={o.id} className="flex snap-start">
            <Tarjeta o={o} fav={favs.includes(o.id)} onFav={onFav} />
          </div>
        ))}
      </div>
    </section>
  )
}

function Rejilla({ ofertas, favs, onFav }) {
  return <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">{ofertas.map((o) => <Tarjeta key={o.id} o={o} fav={favs.includes(o.id)} onFav={onFav} />)}</div>
}

function MarcasVehiculos({ activa }) {
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8" data-mk-marcas>
      {MARCAS_VEHICULOS.map((a) => {
        const n = OFERTAS.filter((o) => o.aliado === a.id).length
        return (
          <li key={a.id}>
            <a href={href('/marketplace', { categoria: 'vehiculos', marca: a.id })} aria-current={activa === a.id ? 'true' : undefined} className={`flex h-[84px] flex-col items-center justify-center gap-1.5 rounded-2xl border bg-white px-3 transition-colors hover:border-tn-deep ${activa === a.id ? 'border-tn-deep ring-1 ring-tn-deep' : 'border-[#E4E9EF]'}`} data-aliado={a.id}>
              <LogoAliado a={a} alto="h-7" />
              <span className="text-[12px] text-muted">{n} {n === 1 ? 'modelo' : 'modelos'}</span>
            </a>
          </li>
        )
      })}
    </ul>
  )
}

/** Franja de garantías, como la de las tiendas de reacondicionados: por qué confiar en el convenio. */
function Garantias({ compacta = false }) {
  const xs = [
    { icono: BadgePercent, t: 'Precio exclusivo de socio', d: 'Descuentos negociados por la Cooperativa' },
    { icono: Calculator, t: 'Financia con tu Cooperativa', d: 'Simula la cuota antes de decidir' },
    { icono: BadgeCheck, t: 'Aliados verificados', d: 'Marcas y comercios con convenio vigente' },
    { icono: ShieldCheck, t: 'Sin compromiso', d: 'La compra la decides tú con el aliado' },
  ]
  return (
    <ul className={`grid gap-3 ${compacta ? 'grid-cols-2' : 'mt-10 grid-cols-2 lg:grid-cols-4'}`} aria-label="Garantías de PoliMarket" data-mk-garantias>
      {xs.map((x) => (
        <li key={x.t} className={`flex items-start gap-3 rounded-2xl ${compacta ? 'bg-[#F4F6F9] p-3' : 'border border-[#E4E9EF] bg-white p-4'}`}>
          <x.icono size={compacta ? 18 : 22} className="mt-0.5 shrink-0 text-tn" aria-hidden />
          <span>
            <span className={`block font-bold text-ink ${compacta ? 'text-[13.5px]' : 'text-[15px]'}`}>{x.t}</span>
            {!compacta && <span className="block text-[13.5px] text-muted">{x.d}</span>}
          </span>
        </li>
      ))}
    </ul>
  )
}

function ComoFunciona() {
  const pasos = [
    { icono: Store, t: 'Elige un convenio', d: 'Compara precios para socios de marcas aliadas.' },
    { icono: Calculator, t: 'Simula tu financiamiento', d: 'Calcula la cuota con tu crédito de la Cooperativa.' },
    { icono: Handshake, t: 'El aliado te atiende', d: 'Compras directamente con la marca; nosotros financiamos.' },
  ]
  return (
    <section className="mt-16" aria-label="Cómo funciona PoliMarket">
      <h2 className="text-[26px] font-extrabold tracking-[-0.02em] text-ink">Cómo funciona</h2>
      <div className="mt-5 grid gap-4 md:grid-cols-3">
        {pasos.map((p, i) => (
          <div key={p.t} className="rounded-2xl p-6" style={{ background: Object.values(PASTEL)[i] }}>
            <span className="grid h-11 w-11 place-items-center rounded-full bg-white text-tn-deep"><p.icono size={20} aria-hidden /></span>
            <p className="mt-4 text-[13px] font-semibold text-muted">Paso {i + 1}</p>
            <p className="text-[18px] font-bold text-ink">{p.t}</p>
            <p className="mt-1 text-[14.5px] text-ink/70">{p.d}</p>
          </div>
        ))}
      </div>
    </section>
  )
}

function Preguntas() {
  const xs = [
    ['¿Puedo comprar directamente en PoliMarket?', 'No. PoliMarket presenta los convenios que la Cooperativa negoció con marcas aliadas. La compra se hace con el aliado, que te atiende y entrega el producto.'],
    ['¿Cómo financio mi compra?', 'Con los créditos de la Cooperativa: simula la cuota en el Portal financiero o con el asistente y, si te conviene, inicia la solicitud.'],
    ['¿Quién responde por la garantía?', 'La marca o el comercio aliado, según sus condiciones. El convenio solo mejora el precio y los beneficios para socios.'],
    ['¿Quién puede usar los convenios?', 'Los socios activos de la Cooperativa Politécnica. El aliado puede pedirte que confirmes que eres socio.'],
  ]
  return (
    <section className="mt-16 grid gap-6 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.4fr)]" aria-label="Preguntas frecuentes" data-mk-preguntas>
      <h2 className="text-[26px] font-extrabold tracking-[-0.02em] text-ink">Preguntas frecuentes</h2>
      <div className="divide-y divide-[#E4E9EF] border-y border-[#E4E9EF]">
        {xs.map(([p, r]) => (
          <details key={p} className="group py-4">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[16.5px] font-semibold text-ink">
              {p}
              <ChevronDown size={18} className="shrink-0 transition-transform group-open:rotate-180" aria-hidden />
            </summary>
            <p className="mt-2 max-w-[70ch] text-[15px] text-muted">{r}</p>
          </details>
        ))}
      </div>
    </section>
  )
}

/* ───────── Cotizador del seguro vehicular ───────── */

function CotizadorSeguro({ valorInicial = 25000, marcaInicial = 'kia', onSolicitar }) {
  const [marca, setMarca] = useState(marcaInicial)
  const [anio, setAnio] = useState(2026)
  const [valor, setValor] = useState(valorInicial)
  const [uso, setUso] = useState('particular')
  const r = cotizarSeguroVehicular({ valor, anio, uso })
  const campo = 'h-11 w-full rounded-lg border border-[#CBD5DF] bg-white px-3 text-[15px] text-ink outline-none focus:border-tn'
  return (
    <section className="rounded-2xl border border-[#E1E7EE] bg-white" aria-label="Cotiza tu seguro vehicular" data-cotizador-seguro>
      <div className="grid gap-0 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.3fr)]">
        <div className="border-b border-[#E1E7EE] p-6 lg:border-b-0 lg:border-r">
          <p className="text-[13px] font-semibold uppercase tracking-[0.06em] text-tn">Seguro vehicular</p>
          <h2 className="mt-1 text-[24px] font-extrabold leading-tight text-ink">Cotiza tu seguro en un minuto</h2>
          <p className="mt-1 text-[14.5px] text-muted">Prima referencial con el descuento del convenio. La cotización formal la emite la aseguradora.</p>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <label className="block text-[14px] font-medium text-ink">
              Marca
              <select value={marca} onChange={(e) => setMarca(e.target.value)} className={`${campo} mt-1.5`} data-cot-marca>
                {MARCAS_VEHICULOS.map((a) => <option key={a.id} value={a.id}>{a.nombre}</option>)}
                <option value="otra">Otra marca</option>
              </select>
            </label>
            <label className="block text-[14px] font-medium text-ink">
              Año
              <select value={anio} onChange={(e) => setAnio(Number(e.target.value))} className={`${campo} mt-1.5`} data-cot-anio>
                {Array.from({ length: 10 }, (_, i) => 2026 - i).map((y) => <option key={y}>{y}</option>)}
              </select>
            </label>
            <label className="block text-[14px] font-medium text-ink sm:col-span-2">
              Valor del vehículo
              <span className="mt-1.5 flex items-center gap-3">
                <input type="range" min={8000} max={60000} step={500} value={valor} onChange={(e) => setValor(Number(e.target.value))} className="min-w-0 flex-1" aria-label="Valor del vehículo" />
                <span className="num w-[92px] shrink-0 text-right text-[17px] font-bold text-ink" data-cot-valor>{usd(valor)}</span>
              </span>
            </label>
            <div className="sm:col-span-2">
              <span className="text-[14px] font-medium text-ink">Uso</span>
              <div className="mt-1.5 inline-flex rounded-lg bg-[#EEF2F6] p-0.5">
                {[['particular', 'Particular'], ['trabajo', 'Trabajo o reparto']].map(([k, t]) => (
                  <button key={k} type="button" onClick={() => setUso(k)} aria-pressed={uso === k} className={`h-9 rounded-md px-3.5 text-[14px] font-semibold transition-colors ${uso === k ? 'bg-white text-tn-deep shadow-sm' : 'text-muted hover:text-ink'}`}>{t}</button>
                ))}
              </div>
            </div>
          </div>
        </div>
        <div className="p-6">
          <p className="text-[14px] text-muted">
            {marca === 'otra' ? 'Vehículo' : aliado(marca).nombre} {anio} · {usd(valor)} · uso {uso === 'trabajo' ? 'de trabajo' : 'particular'}
          </p>
          <ul className="mt-3 space-y-3" data-cot-resultados>
            {r.map((x, i) => (
              <li key={x.id} className={`rounded-xl border p-4 ${i === 0 ? 'border-tn bg-[#F5F8FB]' : 'border-[#E1E7EE]'}`}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="flex items-center gap-2 text-[16px] font-bold text-ink">
                      {x.nombre}
                      {i === 0 && <span className="rounded-md bg-ty px-1.5 py-0.5 text-[11.5px] font-bold text-tn-deep">Mejor precio</span>}
                    </p>
                    <p className="mt-0.5 text-[13.5px] text-muted">Deducible: {x.deducible} · {x.extra}</p>
                  </div>
                  <div className="text-right">
                    <p className="num text-[22px] font-extrabold leading-tight text-tn-deep">{usd(x.anual)}<span className="text-[13px] font-semibold text-muted"> al año</span></p>
                    <p className="num text-[13.5px] text-muted"><span className="line-through">{usd(x.comercial)}</span> · 12 cuotas de {usd(x.mensual, 2)}</p>
                  </div>
                </div>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button type="button" onClick={onSolicitar} className="inline-flex h-11 items-center gap-2 rounded-full bg-tn-deep px-5 text-[15px] font-semibold text-white hover:bg-tn" data-cot-solicitar>
              Solicitar cotización formal <ArrowRight size={16} aria-hidden />
            </button>
            <p className="text-[13px] text-muted">Cifras ilustrativas de la demostración. Incluye daños, robo y responsabilidad civil.</p>
          </div>
        </div>
      </div>
    </section>
  )
}

/* ───────── Portada ───────── */

const SLIDES = [
  { id: 'vehiculos', fondo: '#FFE38A', titulo: 'Tu próximo auto, a precio de socio.', texto: 'Hasta $2.200 de ahorro en 8 marcas y crédito vehicular de tu Cooperativa.', img: 'mk/toyota-corolla-cross.jpg', accion: 'Ver vehículos', destino: { categoria: 'vehiculos' } },
  { id: 'seguro', fondo: '#CDE8D6', titulo: 'Asegura tu auto, paga menos.', texto: 'Compara dos aseguradoras aliadas con descuento de socio en un minuto.', img: 'auto-seguro', accion: 'Cotizar ahora', destino: { categoria: 'seguros', cotizar: 'vehiculo' } },
  { id: 'tigo', fondo: '#D6E4F5', titulo: 'Conectados, por menos.', texto: 'Planes Tigo para socios desde $19,90 al mes.', img: 'celular', accion: 'Ver planes', destino: { categoria: 'telefonia' } },
]

/** Portada a todo el ancho, con titular grande y un solo botón, como la de las tiendas de referencia. */
function Hero() {
  const [i, setI] = useState(0)
  const [pausa, setPausa] = useState(false)
  useEffect(() => {
    if (pausa) return
    const t = setInterval(() => setI((x) => (x + 1) % SLIDES.length), 7000)
    return () => clearInterval(t)
  }, [pausa])
  const s = SLIDES[i]
  return (
    <section className="relative left-1/2 w-screen -translate-x-1/2 transition-colors duration-500" style={{ background: s.fondo }} aria-roledescription="carrusel" aria-label="Destacados" onMouseEnter={() => setPausa(true)} onMouseLeave={() => setPausa(false)} data-mk-hero>
      <div className="mx-auto grid min-h-[440px] max-w-[1440px] items-center gap-8 px-5 py-10 sm:px-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:px-[6%]" key={s.id}>
        <div className="eco-pop">
          <h1 style={{ fontFamily: SERIF }} className="max-w-[13ch] font-serif text-[44px] font-bold leading-[1.02] tracking-[-0.02em] text-ink sm:text-[64px]">{s.titulo}</h1>
          <p className="mt-5 max-w-[46ch] text-[18px] text-ink">{s.texto}</p>
          <a href={href('/marketplace', s.destino)} className="mt-7 inline-flex h-14 items-center rounded-lg bg-tn-deep px-6 text-[17px] font-semibold text-white hover:bg-ink" data-mk-hero-cta>
            {s.accion}
          </a>
        </div>
        <div className="eco-pop">
          <Foto img={s.img} alt={s.titulo} grande prioridad className="aspect-[16/11] w-full rounded-[28px] shadow-[0_30px_60px_-30px_rgba(6,25,43,0.5)]" />
        </div>
      </div>
      <div className="absolute bottom-4 left-1/2 flex -translate-x-1/2 items-center gap-2">
        {SLIDES.map((x, k) => (
          <button key={x.id} type="button" onClick={() => setI(k)} aria-label={`Ver destacado ${k + 1}`} aria-current={k === i} className={`h-2 rounded-full transition-all ${k === i ? 'w-7 bg-ink' : 'w-2 bg-ink/25 hover:bg-ink/50'}`} />
        ))}
      </div>
    </section>
  )
}

/** «Lo más buscado»: imágenes sueltas con su nombre y flechas, sin tarjetas. */
function MasBuscado() {
  const [caja, setCaja] = useState(null)
  const xs = [
    ...MARCAS_VEHICULOS.slice(0, 4).map((a) => ({ id: a.id, nombre: a.nombre, img: OFERTAS.find((o) => o.aliado === a.id).img, destino: { categoria: 'vehiculos', marca: a.id } })),
    ...CATEGORIAS.filter((c) => c.barra && c.id !== 'vehiculos').map((c) => ({ id: c.id, nombre: c.nombre, img: c.img, destino: { categoria: c.id } })),
  ]
  const mover = (d) => caja?.scrollBy({ left: d * caja.clientWidth * 0.7, behavior: 'smooth' })
  return (
    <section className="mt-14" aria-label="Lo más buscado" data-mk-explora>
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-[28px] font-medium tracking-[-0.01em] text-ink">Lo más buscado por los socios</h2>
        <span className="hidden items-center gap-3 sm:flex">
          <button type="button" onClick={() => mover(-1)} aria-label="Anteriores" className="grid h-12 w-12 place-items-center rounded-full bg-[#EEF1F5] text-ink hover:bg-[#E2E7EE]"><ChevronLeft size={20} aria-hidden /></button>
          <button type="button" onClick={() => mover(1)} aria-label="Siguientes" className="grid h-12 w-12 place-items-center rounded-full bg-ink text-white hover:bg-tn-deep"><ChevronRight size={20} aria-hidden /></button>
        </span>
      </div>
      <ul ref={setCaja} className="no-scrollbar mt-6 grid auto-cols-[38%] grid-flow-col gap-6 overflow-x-auto scroll-smooth sm:auto-cols-[22%] lg:auto-cols-[calc((100%-7.5rem)/6)]">
        {xs.map((x) => (
          <li key={x.id}>
            <a href={href('/marketplace', x.destino)} className="group block text-center" data-mk-tile={x.id}>
              <span className="block overflow-hidden rounded-2xl">
                <Foto img={x.img} alt={x.nombre} className="aspect-square w-full transition-transform duration-500 group-hover:scale-[1.05]" />
              </span>
              <span className="mt-3 block text-[19px] font-medium text-ink">{x.nombre}</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  )
}

/** Dos tarjetas promocionales con los logos de las marcas, como las alianzas de las tiendas de referencia. */
function PromosDobles({ onCotizar }) {
  const logo = (a, alto = 'h-8') => <LogoAliado a={aliado(a)} alto={alto} />
  return (
    <section className="mt-14 grid gap-5 md:grid-cols-2" aria-label="Promociones">
      <a href={href('/marketplace', { categoria: 'telefonia' })} className="group flex flex-col overflow-hidden rounded-3xl bg-[#F1F3F6]" data-mk-promo="tigo">
        <span className="block overflow-hidden"><Foto img="celular" alt="Planes Tigo" className="aspect-[16/8] w-full transition-transform duration-700 group-hover:scale-[1.03]" /></span>
        <span className="flex flex-1 flex-col p-7">
          <span className="flex items-center gap-4">
            <span className="font-manrope text-[22px] font-extrabold tracking-[-0.03em] text-tn-deep">PoliMarket</span>
            <span className="h-7 w-px bg-ink/20" aria-hidden />
            {logo('tigo', 'h-9')}
          </span>
          <span className="mt-5 block text-[30px] font-medium leading-tight text-ink">Conectados, por menos.</span>
          <span className="mt-2 block text-[17px] text-ink/80">Plan pospago de 30 GB a $19,90 al mes, solo para socios.</span>
          <span className="mt-6 inline-flex h-12 w-fit items-center rounded-lg bg-tn-deep px-5 text-[16px] font-semibold text-white group-hover:bg-ink">Ver planes</span>
        </span>
      </a>
      <div className="flex flex-col overflow-hidden rounded-3xl bg-[#F1F3F6]" data-mk-promo="seguro">
        <span className="block overflow-hidden"><Foto img="auto-seguro" alt="Seguro vehicular" className="aspect-[16/8] w-full" /></span>
        <span className="flex flex-1 flex-col p-7">
          <span className="flex flex-wrap items-center gap-5">
            {logo('kia', 'h-7')}
            {logo('toyota', 'h-6')}
            {logo('hyundai', 'h-5')}
          </span>
          <span className="mt-5 block text-[30px] font-medium leading-tight text-ink">El regalo que te lleva lejos.</span>
          <span className="mt-2 block text-[17px] text-ink/80">Tu auto con precio de socio, crédito vehicular y seguro con descuento.</span>
          <span className="mt-6 flex flex-wrap gap-3">
            <a href={href('/marketplace', { categoria: 'vehiculos' })} className="inline-flex h-12 items-center rounded-lg bg-tn-deep px-5 text-[16px] font-semibold text-white hover:bg-ink">Ver vehículos</a>
            <button type="button" onClick={onCotizar} className="inline-flex h-12 items-center rounded-lg border border-ink px-5 text-[16px] font-semibold text-ink hover:bg-white">Cotizar seguro</button>
          </span>
        </span>
      </div>
    </section>
  )
}

/** Ofertas del mes: título con vigencia, píldoras de categoría y tarjetas blancas sobre un fondo gris. */
function OfertasMes({ favs, onFav, completo = false }) {
  const tabs = CATEGORIAS.filter((c) => c.barra)
  const [tab, setTab] = useState('vehiculos')
  const lista = [...ofertasDe(tab)].sort((a, b) => descuento(b) - descuento(a))
  return (
    <section className="mt-14" aria-label="Ofertas del mes" data-mk-ofertas>
      <h2 className="text-[28px] font-medium tracking-[-0.01em] text-ink">Ofertas de diciembre: ahorra hasta $2.200</h2>
      <p className="mt-2 max-w-[90ch] text-[17px] text-muted">Convenios válidos del 1 al 31 de diciembre de 2026 para socios activos de la Cooperativa Politécnica. Precios y condiciones simulados para la demostración; la compra se realiza con cada aliado.</p>
      <div className="mt-6 rounded-3xl bg-[#F1F3F6] p-4 sm:p-7">
        <div className="no-scrollbar flex gap-3 overflow-x-auto pb-1" role="tablist" aria-label="Categorías de ofertas">
          {tabs.map((c) => (
            <button key={c.id} type="button" role="tab" aria-selected={tab === c.id} onClick={() => setTab(c.id)} className={`h-11 shrink-0 rounded-full px-5 text-[16px] font-medium transition-colors ${tab === c.id ? 'bg-[#D6E4F5] text-tn-deep' : 'bg-white text-ink hover:bg-[#E6ECF3]'}`} data-mk-pildora={c.id}>
              {c.nombre}
            </button>
          ))}
        </div>
        <div className={`mt-6 grid gap-4 ${completo ? 'grid-cols-1 sm:grid-cols-2 xl:grid-cols-4' : 'no-scrollbar auto-cols-[78%] grid-flow-col overflow-x-auto sm:auto-cols-[45%] lg:auto-cols-[calc((100%-3rem)/4)]'}`}>
          {lista.map((o) => <Tarjeta key={o.id} o={o} fav={favs.includes(o.id)} onFav={onFav} etiqueta="Ofertas de diciembre" borde={false} />)}
        </div>
        <a href={href('/marketplace', { categoria: tab })} className="mt-6 inline-flex h-12 items-center rounded-lg border border-ink bg-white px-5 text-[16px] font-semibold text-ink hover:bg-[#F7F9FB]">Ver todo en {cat(tab).nombre.toLowerCase()}</a>
      </div>
    </section>
  )
}

function Portada({ favs, onFav, onCotizar }) {
  return (
    <>
      <Hero />
      <MasBuscado />
      <PromosDobles onCotizar={onCotizar} />
      <OfertasMes favs={favs} onFav={onFav} />
      <section className="mt-14" aria-label="Marcas de vehículos">
        <div className="flex items-end justify-between gap-4">
          <h2 className="text-[28px] font-medium tracking-[-0.01em] text-ink">Compra por marca</h2>
          <a href={href('/marketplace', { seccion: 'marcas' })} className="shrink-0 text-[16px] font-semibold text-ink underline underline-offset-4 hover:text-tn">Todas las marcas</a>
        </div>
        <div className="mt-5"><MarcasVehiculos /></div>
      </section>
      <FilaOfertas id="seguros" titulo="Seguros y salud" ofertas={[...ofertasDe('seguros'), ...ofertasDe('salud')]} ver={href('/marketplace', { categoria: 'seguros' })} favs={favs} onFav={onFav} />
      <FilaOfertas id="mas" titulo="Educación, viajes y más" ofertas={[...ofertasDe('educacion'), ...ofertasDe('viajes'), ...ofertasDe('joyeria'), ...ofertasDe('tecnologia')]} favs={favs} onFav={onFav} />
      <Garantias />
      <ComoFunciona />
      <Preguntas />
    </>
  )
}

function Promesa({ favs, onFav }) {
  return (
    <>
      <section className="mt-8" aria-label="La promesa PoliMarket">
        <h1 style={{ fontFamily: SERIF }} className="font-serif text-[44px] font-bold leading-tight text-ink">La promesa PoliMarket</h1>
        <p className="mt-2 max-w-[70ch] text-[17px] text-muted">Convenios negociados por la Cooperativa con marcas aliadas, con precio exclusivo para socios y financiamiento propio. PoliMarket no vende: te conecta con el aliado.</p>
      </section>
      <Garantias />
      <ComoFunciona />
      <Preguntas />
      <OfertasMes favs={favs} onFav={onFav} />
    </>
  )
}

/* ───────── Categoría y búsqueda ───────── */

const ORDEN = { ahorro: 'Mayor ahorro', menor: 'Menor precio', mayor: 'Mayor precio' }
const chip = (on) => `inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full border px-4 text-[14px] font-semibold transition-colors ${on ? 'border-tn-deep bg-tn-deep text-white' : 'border-[#CBD5DF] bg-white text-ink hover:border-tn-deep'}`

function Listado({ c, q, marcaRuta, cotizar, favs, onFav, onCotizar, onSolicitarSeguro }) {
  const base = useMemo(() => {
    if (!q) return ofertasDe(c?.id)
    const t = norm(q)
    return OFERTAS.filter((o) => norm(`${o.nombre} ${aliado(o.aliado).nombre} ${cat(o.categoria).nombre} ${o.condicion}`).includes(t))
  }, [c, q])
  const marcasDisp = [...new Set(base.map((o) => o.aliado))].map(aliado)
  const [marcas, setMarcas] = useState(marcaRuta ? [marcaRuta] : [])
  const [orden, setOrden] = useState('ahorro')
  const [tope, setTope] = useState(null)
  useEffect(() => {
    setMarcas(marcaRuta ? [marcaRuta] : [])
    setTope(null)
  }, [c?.id, q, marcaRuta])
  const topes = c?.id === 'vehiculos' ? [20000, 25000, 30000] : null
  const lista = base
    .filter((o) => !marcas.length || marcas.includes(o.aliado))
    .filter((o) => !tope || o.socio <= tope)
    .sort((x, y) => (orden === 'menor' ? x.socio - y.socio : orden === 'mayor' ? y.socio - x.socio : descuento(y) - descuento(x)))
  const credito = c?.credito ? producto(c.credito) : null
  const maxAhorro = base.length ? Math.max(...base.map(ahorro)) : 0
  const mensual = base.length && base.every((o) => o.mensual)
  const alternar = (id) => setMarcas((m) => (m.includes(id) ? m.filter((x) => x !== id) : [...m, id]))

  return (
    <>
      <nav aria-label="Ruta" className="mt-5 flex items-center gap-1.5 text-[14px] text-muted">
        <a href={href('/marketplace')} className="hover:text-tn">PoliMarket</a>
        <ChevronRight size={14} aria-hidden />
        <span className="font-medium text-ink">{q ? 'Búsqueda' : c.nombre}</span>
      </nav>

      {c && !q && (
        <section className="mt-4 grid items-center overflow-hidden rounded-3xl md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]" style={{ background: PASTEL[c.id] }} data-mk-banner={c.id}>
          <div className="p-7 sm:p-10">
            <p className="text-[14px] font-semibold text-tn">{c.nombre} · {base.length} convenios</p>
            <h1 className="mt-1 font-manrope text-[32px] font-extrabold leading-tight tracking-[-0.02em] text-ink sm:text-[42px]">Hasta {precio(maxAhorro, mensual)} de ahorro</h1>
            <p className="mt-2 text-[16px] text-ink/70">{c.lema}</p>
            <div className="mt-5 flex flex-wrap gap-3">
              {credito && (
                <a href={href('/portal', { producto: credito.id })} className="inline-flex h-11 items-center gap-2 rounded-full bg-tn-deep px-5 text-[15px] font-semibold text-white hover:bg-tn">
                  <Calculator size={16} aria-hidden /> Financiar con {credito.nombre.toLowerCase()}
                </a>
              )}
              {c.id === 'seguros' && (
                <button type="button" onClick={onCotizar} className="inline-flex h-11 items-center gap-2 rounded-full bg-tn-deep px-5 text-[15px] font-semibold text-white hover:bg-tn">
                  Cotizar seguro vehicular <ArrowRight size={16} aria-hidden />
                </button>
              )}
            </div>
          </div>
          <div className="p-4 sm:p-6"><Foto img={c.img} alt={c.nombre} grande prioridad className="h-full min-h-[200px] w-full rounded-[24px] md:min-h-[260px]" /></div>
        </section>
      )}

      {c?.id === 'vehiculos' && !q && (
        <section className="mt-8" aria-label="Marcas">
          <h2 className="text-[20px] font-extrabold text-ink">Compra por marca</h2>
          <div className="mt-3"><MarcasVehiculos activa={marcas.length === 1 ? marcas[0] : null} /></div>
        </section>
      )}

      {c?.id === 'seguros' && !q && (
        <div className="mt-8" id="cotizador">
          <CotizadorSeguro onSolicitar={onSolicitarSeguro} key={cotizar ? 'abierto' : 'normal'} />
        </div>
      )}

      <section className="mt-10" aria-label="Ofertas">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 className="text-[24px] font-extrabold tracking-[-0.02em] text-ink">{q ? `Resultados para «${q}»` : `${c.nombre} para socios`} <span className="num text-[16px] font-medium text-muted">{lista.length} resultados</span></h2>
          <label className="flex items-center gap-2 text-[14px] text-muted">
            Ordenar por
            <select value={orden} onChange={(e) => setOrden(e.target.value)} className="h-10 rounded-full border border-[#CBD5DF] bg-white px-3 text-[14px] font-semibold text-ink" data-mk-orden>
              {Object.entries(ORDEN).map(([k, t]) => <option key={k} value={k}>{t}</option>)}
            </select>
          </label>
        </div>
        {/* Filtros en una fila de píldoras, encima de los resultados. */}
        <div className="no-scrollbar -mx-4 mt-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0" data-mk-filtros>
          {marcasDisp.length > 1 && (
            <>
              <button type="button" onClick={() => setMarcas([])} aria-pressed={!marcas.length} className={chip(!marcas.length)}>Todas las marcas</button>
              {marcasDisp.map((a) => (
                <button key={a.id} type="button" onClick={() => alternar(a.id)} aria-pressed={marcas.includes(a.id)} className={chip(marcas.includes(a.id))}>
                  {marcas.includes(a.id) && <Check size={15} aria-hidden />} {a.nombre}
                </button>
              ))}
            </>
          )}
          {topes && <span className="mx-1 my-2 w-px shrink-0 bg-[#DCE3EA]" aria-hidden />}
          {topes?.map((t) => (
            <button key={t} type="button" onClick={() => setTope(tope === t ? null : t)} aria-pressed={tope === t} className={chip(tope === t)}>
              Hasta {usd(t)}
            </button>
          ))}
        </div>
        {lista.length ? (
          <div className="mt-6"><Rejilla ofertas={lista} favs={favs} onFav={onFav} /></div>
        ) : (
          <div className="mt-6 rounded-2xl border border-dashed border-[#CBD5DF] p-10 text-center">
            <p className="text-[17px] font-bold text-ink">No encontramos convenios con esos filtros</p>
            <p className="mt-1 text-[15px] text-muted">Prueba con «Kia», «seguro», «Tigo» o «inglés».</p>
            {q && <a href={href('/marketplace')} className="mt-3 inline-flex items-center gap-1 text-[15px] font-semibold text-tn hover:underline"><X size={15} aria-hidden /> Borrar búsqueda</a>}
          </div>
        )}
      </section>

      <Garantias />
    </>
  )
}

/* ───────── Página de una oferta ───────── */

function PaginaOferta({ o, fav, onFav, favs, onAsistente, onContacto, onSolicitarSeguro }) {
  const a = aliado(o.aliado)
  const c = cat(o.categoria)
  const credito = c.credito ? producto(c.credito) : null
  const vehiculo = o.categoria === 'vehiculos'
  const [version, setVersion] = useState('base')
  useEffect(() => setVersion('base'), [o.id])
  const extra = vehiculo ? VERSIONES.find((v) => v.id === version).extra : 0
  const socio = o.socio + extra
  const comercial = o.precio + extra
  const entrada = Math.round((socio * 0.2) / 100) * 100
  const cuota = credito?.tasa ? cuotaFrancesa(socio - (vehiculo ? entrada : 0), credito.tasa, vehiculo ? 60 : 24) : null
  const similares = ofertasDe(o.categoria).filter((x) => x.id !== o.id)
  return (
    <>
      <nav aria-label="Ruta" className="mt-5 flex flex-wrap items-center gap-1.5 text-[14px] text-muted">
        <a href={href('/marketplace')} className="hover:text-tn">PoliMarket</a>
        <ChevronRight size={14} aria-hidden />
        <a href={href('/marketplace', { categoria: c.id })} className="hover:text-tn">{c.nombre}</a>
        <ChevronRight size={14} aria-hidden />
        <span className="font-medium text-ink">{o.nombre}</span>
      </nav>

      <div className="mt-4 grid gap-8 lg:grid-cols-[minmax(0,1.35fr)_minmax(360px,1fr)]" data-detalle-oferta={o.id}>
        <div className="order-1 rounded-3xl p-4 sm:p-6 lg:order-none lg:col-start-1 lg:row-start-1" style={{ background: PASTEL[o.categoria] }}>
          <Foto img={o.img} alt={o.nombre} grande prioridad className="aspect-[16/10] w-full rounded-2xl" />
        </div>
        {/* En móvil el precio y las acciones van justo después de la foto. */}
        <div className="order-3 lg:order-none lg:col-start-1 lg:row-start-2">
          <section aria-label="Detalles del convenio">
            <h2 className="text-[22px] font-extrabold text-ink">Detalles del convenio</h2>
            <dl className="mt-3 grid gap-x-8 sm:grid-cols-2">
              {[['Marca', a.nombre], ['Categoría', c.nombre], ...(o.detalles ?? []), ['Precio comercial', precio(o.precio, o.mensual)], ['Precio para socios', precio(o.socio, o.mensual)], ['Vigencia', `Hasta el ${VIGENCIA_CONVENIOS}`], ['Referencia', o.id]].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4 border-b border-[#EEF2F5] py-2.5 text-[15px]">
                  <dt className="text-muted">{k}</dt>
                  <dd className="text-right font-semibold text-ink">{v}</dd>
                </div>
              ))}
            </dl>
          </section>
          {o.incluye?.length > 0 && (
            <section className="mt-8" aria-label="Qué incluye">
              <h2 className="text-[22px] font-extrabold text-ink">Qué incluye</h2>
              <ul className="mt-3 grid gap-2.5 sm:grid-cols-2">
                {o.incluye.map((t) => (
                  <li key={t} className="flex items-start gap-2.5 text-[15px] text-ink"><Check size={18} className="mt-0.5 shrink-0 text-[#0B6B3A]" aria-hidden /> {t}</li>
                ))}
              </ul>
            </section>
          )}
        </div>

        <aside className="order-2 lg:order-none lg:sticky lg:top-[150px] lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-start">
          <div className="rounded-3xl border border-[#E4E9EF] bg-white p-6">
            <div className="flex items-center justify-between gap-3">
              <LogoAliado a={a} alto="h-8" />
              <span className="rounded-full bg-[#E7F6EC] px-2.5 py-1 text-[12.5px] font-semibold text-[#0B6B3A]">Convenio vigente</span>
            </div>
            <h1 className="mt-4 font-manrope text-[28px] font-extrabold leading-tight tracking-[-0.01em] text-ink">{o.nombre}</h1>
            <p className="mt-1 text-[15px] text-muted">{o.condicion}</p>
            {vehiculo && (
              <fieldset className="mt-5" data-versiones>
                <legend className="text-[14.5px] font-bold text-ink">Versión</legend>
                <div className="mt-2 grid grid-cols-3 gap-2">
                  {VERSIONES.map((v) => (
                    <button key={v.id} type="button" onClick={() => setVersion(v.id)} aria-pressed={version === v.id} className={`rounded-xl border px-2 py-2.5 text-center transition-colors ${version === v.id ? 'border-tn-deep bg-[#F4F6F9] ring-1 ring-tn-deep' : 'border-[#CBD5DF] hover:border-tn-deep'}`}>
                      <span className="block text-[14px] font-semibold text-ink">{v.nombre}</span>
                      <span className="num block text-[13px] text-muted">{usd(o.socio + v.extra)}</span>
                    </button>
                  ))}
                </div>
              </fieldset>
            )}
            <div className="mt-5 flex flex-wrap items-baseline gap-x-3">
              <span className="num text-[36px] font-extrabold leading-none text-tn-deep" data-precio-socio>{precio(socio, o.mensual)}</span>
              <span className="num text-[16px] text-muted line-through">{precio(comercial, o.mensual)}</span>
            </div>
            <p className="num mt-2 inline-flex rounded-md bg-ty px-2 py-0.5 text-[14px] font-bold text-tn-deep">Ahorras {precio(ahorro(o), o.mensual)} con el convenio</p>
            {cuota && (
              <div className="mt-5 rounded-xl bg-[#F4F6F9] p-4" data-cuota-referencial>
                <p className="text-[13.5px] text-muted">Con {credito.nombre.toLowerCase()} ({credito.tasa.toLocaleString('es-EC')} % referencial)</p>
                <p className="num mt-0.5 text-[20px] font-extrabold text-ink">{usd(cuota, 2)} <span className="text-[14px] font-semibold text-muted">al mes</span></p>
                <p className="text-[13px] text-muted">{vehiculo ? `Con ${usd(entrada)} de entrada (20 %) a 60 meses.` : 'A 24 meses.'} Cálculo ilustrativo.</p>
              </div>
            )}
            <div className="mt-5 grid gap-2.5">
              {credito && (
                <a href={href('/portal', { producto: credito.id })} className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-tn-deep text-[15.5px] font-semibold text-white hover:bg-tn" data-simular-financiamiento>
                  <Calculator size={17} aria-hidden /> Simular financiamiento
                </a>
              )}
              {o.cotizador && (
                <a href="#cotizador-oferta" onClick={(e) => {
                    e.preventDefault()
                    const el = document.getElementById('cotizador-oferta')
                    if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 140, behavior: 'smooth' })
                  }} className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-tn-deep text-[15.5px] font-semibold text-white hover:bg-tn">
                  Cotizar mi vehículo
                </a>
              )}
              <button type="button" onClick={() => onContacto(o)} className="inline-flex h-12 items-center justify-center gap-2 rounded-full border border-tn-deep text-[15.5px] font-semibold text-tn-deep hover:bg-[#F4F6F9]" data-me-interesa>
                <Handshake size={17} aria-hidden /> Me interesa: que me contacten
              </button>
              <div className="grid grid-cols-2 gap-2.5">
                <button type="button" onClick={() => onAsistente({ ...o, socio })} className="inline-flex h-11 items-center justify-center gap-2 rounded-full border border-[#CBD5DF] text-[14.5px] font-semibold text-ink hover:border-tn hover:text-tn" data-consultar-asistente>
                  <Bot size={16} aria-hidden /> Asistente
                </button>
                <button type="button" onClick={() => onFav(o.id)} aria-pressed={fav} className="inline-flex h-11 items-center justify-center gap-2 rounded-full border border-[#CBD5DF] text-[14.5px] font-semibold text-ink hover:border-tn hover:text-tn">
                  <Heart size={16} className={fav ? 'fill-tr text-tr' : ''} aria-hidden /> {fav ? 'Guardado' : 'Guardar'}
                </button>
              </div>
            </div>
            <div className="mt-5"><Garantias compacta /></div>
            <p className="mt-4 text-[13px] leading-snug text-muted">PoliMarket no vende: la compra se hace con {a.nombre}. La Cooperativa ofrece el financiamiento.</p>
          </div>
        </aside>
      </div>

      {(o.cotizador || vehiculo) && (
        <div className="mt-10" id="cotizador-oferta">
          <CotizadorSeguro key={`${o.id}-${version}`} valorInicial={vehiculo ? Math.round(socio / 500) * 500 : 25000} marcaInicial={vehiculo ? o.aliado : 'kia'} onSolicitar={onSolicitarSeguro} />
        </div>
      )}

      <FilaOfertas id="similares" titulo={`Más en ${c.nombre.toLowerCase()}`} ofertas={similares} ver={href('/marketplace', { categoria: c.id })} favs={favs} onFav={onFav} />
    </>
  )
}

/* ───────── Páginas índice ───────── */

function TodasCategorias() {
  return (
    <section className="mt-8" aria-label="Todas las categorías">
      <h1 className="text-[28px] font-extrabold text-ink">Todas las categorías</h1>
      <ul className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        {CATEGORIAS.map((c) => {
          const I = ICONO[c.id]
          return (
            <li key={c.id}>
              <a href={href('/marketplace', { categoria: c.id })} className="group block">
                <span className="block overflow-hidden rounded-xl bg-[#EEF2F6]"><Foto img={c.img} alt={c.nombre} className="aspect-[4/3] w-full transition-transform duration-500 group-hover:scale-[1.04]" /></span>
                <span className="mt-2 flex items-center gap-2 text-[16px] font-semibold text-ink group-hover:text-tn"><I size={17} aria-hidden /> {c.nombre}</span>
                <span className="block text-[13px] text-muted">{ofertasDe(c.id).length} convenios · {c.lema}</span>
              </a>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

function TodasMarcas() {
  return (
    <section className="mt-8" aria-label="Marcas aliadas">
      <h1 className="text-[28px] font-extrabold text-ink">Marcas y comercios aliados</h1>
      {CATEGORIAS.filter((c) => ALIADOS.some((a) => a.categoria === c.id)).map((c) => (
        <div key={c.id} className="mt-7">
          <h2 className="text-[18px] font-bold text-ink">{c.nombre}</h2>
          <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
            {ALIADOS.filter((a) => a.categoria === c.id).map((a) => (
              <li key={a.id}>
                <a href={href('/marketplace', { categoria: c.id, marca: a.id })} className="flex h-[80px] items-center justify-center rounded-xl border border-[#E1E7EE] bg-white px-3 text-center hover:border-tn" data-aliado={a.id}>
                  <LogoAliado a={a} />
                </a>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  )
}

function Pie() {
  return (
    <footer className="mt-16 bg-tn-deep text-white">
      <div className={`${ANCHO} grid gap-8 py-10 sm:grid-cols-2 lg:grid-cols-4`}>
        <div>
          <p className="font-manrope text-[20px] font-extrabold">Poli<span className="text-ty">Market</span></p>
          <p className="mt-2 text-[14px] text-white/70">Convenios de la Cooperativa de Ahorro y Crédito Politécnica con marcas aliadas, exclusivos para socios.</p>
        </div>
        <div>
          <p className="text-[14px] font-bold">Categorías</p>
          <ul className="mt-2 space-y-1.5 text-[14px] text-white/75">
            {CATEGORIAS.filter((c) => c.barra).map((c) => <li key={c.id}><a href={href('/marketplace', { categoria: c.id })} className="hover:text-white">{c.nombre}</a></li>)}
          </ul>
        </div>
        <div>
          <p className="text-[14px] font-bold">Financia tu compra</p>
          <ul className="mt-2 space-y-1.5 text-[14px] text-white/75">
            <li><a href={href('/portal', { producto: 'cred-vehicular' })} className="hover:text-white">Crédito vehicular</a></li>
            <li><a href={href('/portal', { producto: 'cred-consumo' })} className="hover:text-white">Crédito de consumo</a></li>
            <li><a href={href('/portal')} className="hover:text-white">Portal financiero</a></li>
          </ul>
        </div>
        <div>
          <p className="text-[14px] font-bold">Atención al socio</p>
          <ul className="mt-2 space-y-1.5 text-[14px] text-white/75">
            <li className="num">WhatsApp 098 414 7829</li>
            <li className="num">Contact Center (02) 373 0540</li>
            <li>Matriz Quito · Av. Toledo N23-148 y Madrid</li>
          </ul>
        </div>
      </div>
      <p className={`${ANCHO} border-t border-white/10 py-4 text-[12.5px] text-white/60`}>{AVISO_CONVENIOS}</p>
    </footer>
  )
}

/**
 * PoliMarket · marketplace de convenios para socios, con la estructura de las tiendas en línea:
 * portada con filas de ofertas, páginas de categoría con filtros, página de cada oferta y cotizador
 * del seguro vehicular. No permite comprar: presenta el convenio, simula el financiamiento y
 * conecta con el aliado o con un asesor.
 * Rutas: `?categoria=…&marca=…`, `?oferta=…`, `?q=…`, `?seccion=categorias|marcas`, `?desde=<producto>`.
 */
export default function MarketplaceApp({ ruta }) {
  const { s, set, hacer } = useTienda()
  const p = ruta.params
  const c = cat(p.categoria)
  const o = p.oferta ? buscarOferta(p.oferta) : null
  const q = (p.q ?? '').trim()
  const desde = p.desde ? producto(p.desde) : null
  const favs = s.eco.favoritos
  const onFav = (id) => hacer(alternarFavorito, id)

  useEffect(() => {
    window.scrollTo(0, 0)
    if (!p.cotizar) return
    // Bajo la cabecera fija: se calcula la posición en lugar de usar scrollIntoView.
    const t = setTimeout(() => {
      const el = document.getElementById('cotizador')
      if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 140 })
    }, 200)
    return () => clearTimeout(t)
  }, [p.categoria, p.oferta, p.q, p.seccion, p.cotizar])

  const cotizar = () => ir('/marketplace', { categoria: 'seguros', cotizar: 'vehiculo' })
  // El asistente de PoliMarket es el mismo chatbot de servicios del portal.
  const asistente = (x) =>
    set((y) => {
      const credito = cat(x.categoria)?.credito
      if (x.categoria === 'vehiculos') return abrirConsulta(y, 'cred-vehicular', { texto: `Quiero calcular la cuota de un vehículo de ${usd(x.socio)} con ${usd(Math.round((x.socio * 0.2) / 100) * 100)} de entrada (${x.nombre.replace(/\s\d{4}$/, '')}).` })
      if (x.cotizador) return abrirConsulta(y, 'seg-vehicular')
      return credito ? abrirConsulta(y, credito) : abrirAsistenteGeneral(y, { texto: `Quisiera información sobre ${x.nombre}.` }, SOCIO)
    })
  const contacto = () => set((y) => abrirAsistenteGeneral(y, { boton: 'asesor', texto: 'Me interesa este convenio. Quisiera que me contacten.' }, SOCIO))
  const solicitarSeguro = () => set((y) => abrirConsulta(y, 'seg-vehicular'))

  let cuerpo
  if (o) cuerpo = <PaginaOferta o={o} fav={favs.includes(o.id)} favs={favs} onFav={onFav} onAsistente={asistente} onContacto={contacto} onSolicitarSeguro={solicitarSeguro} />
  else if (p.seccion === 'categorias') cuerpo = <TodasCategorias />
  else if (p.seccion === 'ofertas') cuerpo = <OfertasMes favs={favs} onFav={onFav} completo />
  else if (p.seccion === 'promesa') cuerpo = <Promesa favs={favs} onFav={onFav} />
  else if (p.seccion === 'marcas') cuerpo = <TodasMarcas />
  else if (c || q) cuerpo = <Listado c={q ? null : c} q={q} marcaRuta={p.marca} cotizar={p.cotizar} favs={favs} onFav={onFav} onCotizar={cotizar} onSolicitarSeguro={solicitarSeguro} />
  else cuerpo = <Portada favs={favs} onFav={onFav} onCotizar={cotizar} />

  return (
    <div className="tienda min-h-screen overflow-x-clip bg-white" style={{ background: '#fff' }} data-espacio-marketplace>
      <Cabecera categoria={o ? o.categoria : c?.id} favoritos={favs.length} qInicial={q} ofertas={p.seccion === 'ofertas'} onAyuda={() => set((y) => abrirAsistenteGeneral(y, null, SOCIO))} />
      <main className={`${ANCHO} pb-4`}>
        {desde && (
          <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl bg-[#F4F6F9] px-4 py-3" data-mk-desde={desde.id}>
            <span className="text-[14.5px] text-ink">
              Vienes de <strong>{desde.nombre}</strong>. Elige un convenio para socios y financia tu compra con la Cooperativa.
            </span>
            <a href={href('/portal', { producto: desde.id })} className="ml-auto inline-flex items-center gap-1.5 text-[14.5px] font-semibold text-tn hover:underline">
              <ArrowLeft size={15} aria-hidden /> Volver a {desde.nombre.toLowerCase()}
            </a>
          </div>
        )}
        {cuerpo}
      </main>
      <Pie />
      <ConsultaWhatsApp />
      <AsistenteFlotante socio={SOCIO} />
    </div>
  )
}

export const irAlMarketplace = (categoria, desde) => ir('/marketplace', { categoria, desde })
