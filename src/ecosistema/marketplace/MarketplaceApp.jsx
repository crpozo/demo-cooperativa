import { useEffect, useState } from 'react'
import {
  Armchair, ArrowLeft, ArrowRight, Car, ChevronRight, CircleHelp, Gem, GraduationCap, Heart,
  HeartPulse, Laptop, Plane, Search, ShieldCheck, Smartphone, Tag, UserRound,
} from 'lucide-react'
import { agruparConvenios, buscarConvenios } from './catalogo.js'
import { cuotaFrancesa, usd } from '../../tienda/calc/finanzas.js'
import { producto } from '../../tienda/datos/catalogo.js'
import { abrirAsistenteGeneral, abrirConsulta, abrirCotizacion, alternarFavorito } from '../../tienda/estado/estado.js'
import { useTienda } from '../../tienda/estado/TiendaContext.jsx'
import { Foto } from '../../tienda/ui/base.jsx'
import { ALIADOS, AVISO_CONVENIOS, CATEGORIAS, MARCAS_VEHICULOS, OFERTAS, VIGENCIA_CONVENIOS, ahorro, aliado, categoria as cat, cotizarSeguroVehicular, destacadas, oferta as buscarOferta, ofertasDe, precio } from '../datos/marketplace.js'
import { href, ir } from '../rutas.js'
import AppSwitcher, { IndicadorDemo } from '../AppSwitcher.jsx'
import AsistenteFlotante, { ConsultaWhatsApp } from '../AsistenteFlotante.jsx'

const ICONOS = {
  vehiculos: Car, seguros: ShieldCheck, telefonia: Smartphone, educacion: GraduationCap,
  viajes: Plane, joyeria: Gem, tecnologia: Laptop, salud: HeartPulse, hogar: Armchair,
}
const categoriasVisibles = CATEGORIAS.filter((c) => ofertasDe(c.id).length > 0)
const BASE = import.meta.env.BASE_URL
const SOCIO = { n: 0, nombre: 'Andrés', apellido: 'Torres', intereses: ['vehiculo'] }

const ANCHO = 'mx-auto w-full max-w-[1280px] px-4 sm:px-8'
const FONDO = '#F5F7FA'
const H1 = 'text-[32px] font-semibold leading-[1.1] tracking-[-0.03em] text-ink sm:text-[40px]'
const H2 = 'text-[21px] sm:text-[26px] font-semibold tracking-[-0.02em] text-ink'
const BTN = 'inline-flex min-h-[44px] py-2 text-center items-center justify-center gap-2 rounded-full bg-tn-deep px-5 text-[15px] font-medium text-white transition-colors hover:bg-tn active:translate-y-px'
const BTN2 = 'inline-flex min-h-[44px] py-2 text-center items-center justify-center gap-2 rounded-full border border-[#CBD5DF] bg-white px-5 text-[15px] font-medium text-ink transition-colors hover:border-tn-deep active:translate-y-px'
const ENLACE = 'text-[15px] font-medium text-tn underline-offset-4 hover:underline'

/** Logo de la marca; si es solo un símbolo va con el nombre, y sin archivo, el nombre como logotipo. */
export function LogoAliado({ a, alto = 'h-7' }) {
  if (a.logo)
    return (
      <span className="inline-flex items-center gap-2">
        <img src={`${BASE}tienda/${a.logo}`} alt={a.simbolo ? '' : a.nombre} className={`${alto} w-auto max-w-[120px] object-contain`} loading="lazy" />
        {a.simbolo && <span className="text-[15px] font-semibold text-ink">{a.nombre}</span>}
      </span>
    )
  return <span className="text-[15px] font-semibold leading-tight text-ink">{a.nombre}</span>
}

/* ───────── Cabecera ───────── */

function Buscador({ q, setQ, className = '' }) {
  const enviar = (e) => {
    e.preventDefault()
    ir('/marketplace', { q: q.trim() })
  }
  return (
    <form role="search" onSubmit={enviar} className={`h-11 min-w-0 items-center gap-2.5 rounded-full border border-line bg-subtle px-3.5 focus-within:bg-white focus-within:ring-2 focus-within:ring-tn-deep ${className}`}>
      <Search size={18} className="shrink-0 text-muted" aria-hidden />
      <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar productos, marcas o categorías" aria-label="Buscar en PoliMarket" className="h-full min-w-0 flex-1 bg-transparent text-base text-ink outline-none placeholder:text-muted" />
    </form>
  )
}

function Cabecera({ inicio, guardados, categoria, favoritos, qInicial, onAyuda }) {
  const [q, setQ] = useState(qInicial ?? '')
  useEffect(() => setQ(qInicial ?? ''), [qInicial, inicio, categoria, guardados])
  return (
    <header className="sticky top-0 z-40 border-b border-[#E4E9EF] bg-white" data-mk-cabecera>
      <div className={`${ANCHO} flex h-16 items-center gap-2 md:h-[74px] md:gap-4 lg:gap-6`}>
        <span className="flex shrink-0 items-center gap-2">
          <AppSwitcher />
          <a href={href('/marketplace')} className="text-[22px] font-bold tracking-[-0.04em] sm:text-[26px] text-tn-deep" aria-label="PoliMarket · inicio">PoliMarket</a>
        </span>
        <Buscador q={q} setQ={setQ} className="hidden max-w-[580px] flex-1 md:flex" />
        <span className="ml-auto" />
        <IndicadorDemo className="hidden lg:inline-flex" />
        <button type="button" onClick={onAyuda} className="hidden items-center gap-2 text-[15px] font-medium hover:text-tn lg:flex">
          <CircleHelp size={20} aria-hidden /> Ayuda
        </button>
        <a href={href('/marketplace', { seccion: 'guardados' })} aria-current={guardados ? 'page' : undefined}
          className="flex min-h-[44px] items-center gap-1.5 text-[15px] font-medium hover:text-tn" aria-label={`Guardados (${favoritos})`}>
          <span className="relative grid h-11 w-11 place-items-center lg:w-8">
            <Heart size={21} className={guardados ? 'fill-tr text-tr' : 'text-ink'} aria-hidden />
            {favoritos > 0 && <span className="num absolute -right-0.5 top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-tr px-1 text-[11px] font-semibold text-white">{favoritos}</span>}
          </span>
          <span className="hidden lg:inline">Guardados</span>
        </a>
        <a href={href('/portal')} className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[#E6F3F8] text-tn-deep" aria-label="Portal financiero de Andrés Torres">
          <UserRound size={21} aria-hidden />
        </a>
      </div>
      {!inicio && (
        <nav aria-label="Categorías" className={`${ANCHO} no-scrollbar flex h-11 items-stretch gap-6 overflow-x-auto`}>
          <a href={href('/marketplace', { seccion: 'todos' })} className="flex shrink-0 items-center text-[15px] font-medium text-tn">Ver todo</a>
          {categoriasVisibles.map((c) => (
            <a key={c.id} href={href('/marketplace', { categoria: c.id })} aria-current={categoria === c.id ? 'page' : undefined} data-mk-categoria={c.id}
              className={`flex shrink-0 items-center border-b-2 text-[15px] transition-colors ${categoria === c.id ? 'border-teal-700 font-semibold text-ink' : 'border-transparent text-muted hover:text-ink'}`}>
              {c.nombre}
            </a>
          ))}
        </nav>
      )}
      <div className="px-4 pb-3 md:hidden">
        <Buscador q={q} setQ={setQ} className="flex" />
      </div>
    </header>
  )
}

/* ───────── Tarjeta de oferta (la única) ───────── */

function Tarjeta({ o, fav, onFav }) {
  const destino = href('/marketplace', { oferta: o.id })
  return (
    <article className="group relative flex min-w-0 flex-col overflow-hidden rounded-[18px] border border-line bg-white transition-shadow hover:shadow-md focus-within:border-tn" data-oferta={o.id}>
      <Foto img={o.img} alt="" className="aspect-[4/3] w-full sm:aspect-[5/3]" />
      <a href={destino} className="flex flex-1 flex-col p-3 after:absolute after:inset-0 focus-visible:!outline-none focus-visible:after:rounded-[18px] focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-tn sm:p-4">
        <p className="text-[13px] text-muted">{aliado(o.aliado).nombre}</p>
        <h3 className="mb-3 mt-1 text-base font-semibold leading-snug text-ink group-hover:text-tn sm:text-[18px]">{o.nombre}</h3>
        <p className="num mt-auto flex flex-wrap items-baseline gap-x-2">
          <span className="text-[19px] font-bold tracking-tight text-tn-deep sm:text-[23px]"><span className="sr-only">Precio de socio </span>{precio(o.socio, o.mensual)}</span>
          <s className="text-[14px] text-muted"><span className="sr-only">Precio comercial </span>{precio(o.precio, o.mensual)}</s>
        </p>
        <span className="mt-2 flex items-center justify-between gap-1">
          <span className="rounded-md bg-emerald-50 px-2 py-1 text-[13px] font-semibold text-emerald-800">Ahorras {precio(ahorro(o), o.mensual)}</span>
          <ArrowRight size={18} className="hidden shrink-0 text-teal-700 sm:block" aria-hidden />
        </span>
      </a>
      <button type="button" onClick={() => onFav(o.id)} aria-pressed={fav} aria-label={`Guardar ${o.nombre}`}
        className="absolute right-2 top-2 grid h-11 w-11 place-items-center rounded-full bg-white text-ink shadow-sm hover:text-tr sm:right-3 sm:top-3">
        <Heart size={20} className={fav ? 'fill-tr text-tr' : ''} aria-hidden />
      </button>
    </article>
  )
}

function Rejilla({ ofertas, favs, onFav }) {
  const columnas = {
    1: 'max-w-xl',
    2: 'sm:grid-cols-2',
    3: 'min-[380px]:grid-cols-2 md:grid-cols-3',
  }[ofertas.length] ?? 'min-[380px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-4'
  return (
    <div className={`grid gap-3 sm:gap-5 ${columnas}`}>
      {ofertas.map((o) => <Tarjeta key={o.id} o={o} fav={favs.includes(o.id)} onFav={onFav} />)}
    </div>
  )
}

function Seccion({ titulo, ver, children, className = 'mt-9', ...resto }) {
  return (
    <section className={className} aria-label={titulo} {...resto}>
      <div className="flex items-center justify-between gap-4">
        <h2 className={H2}>{titulo}</h2>
        {ver && <a href={ver} className="inline-flex min-h-[44px] shrink-0 items-center gap-1 text-[14px] font-semibold text-teal-700 hover:underline">Ver todo <ArrowRight size={17} aria-hidden /></a>}
      </div>
      <div className="mt-4">{children}</div>
    </section>
  )
}

function Marcas({ activa }) {
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8" data-mk-marcas>
      {MARCAS_VEHICULOS.map((a) => (
        <li key={a.id}>
          <a href={href('/marketplace', { categoria: 'vehiculos', marca: a.id })} aria-current={activa === a.id ? 'true' : undefined} className={`flex h-[72px] items-center justify-center rounded-xl border bg-white px-3 transition-colors hover:border-tn-deep ${activa === a.id ? 'border-tn-deep' : 'border-[#E4E9EF]'}`} data-aliado={a.id}>
            <LogoAliado a={a} alto="h-6" />
          </a>
        </li>
      ))}
    </ul>
  )
}

/* ───────── Cotizador del seguro vehicular ───────── */

function CotizadorSeguro({ valorInicial = 25000, marcaInicial = 'kia', onSolicitar }) {
  const [marca, setMarca] = useState(marcaInicial)
  const [anio, setAnio] = useState(2026)
  const [valor, setValor] = useState(valorInicial)
  const [uso, setUso] = useState('particular')
  const r = cotizarSeguroVehicular({ valor, anio, uso })
  const campo = 'mt-1.5 h-11 w-full rounded-lg border border-[#CBD5DF] bg-white px-3 text-[15px] text-ink outline-none focus:border-tn-deep'
  const etiqueta = 'block text-[14px] text-muted'
  return (
    <section className="rounded-2xl p-6 sm:p-8" style={{ background: FONDO }} aria-label="Cotiza tu seguro vehicular" data-cotizador-seguro>
      <h2 className={H2}>Cotiza el seguro de tu auto</h2>
      <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        <div className="grid content-start gap-4 sm:grid-cols-2">
          <label className={etiqueta}>
            Marca
            <select value={marca} onChange={(e) => setMarca(e.target.value)} className={campo} data-cot-marca>
              {MARCAS_VEHICULOS.map((a) => <option key={a.id} value={a.id}>{a.nombre}</option>)}
              <option value="otra">Otra marca</option>
            </select>
          </label>
          <label className={etiqueta}>
            Año
            <select value={anio} onChange={(e) => setAnio(Number(e.target.value))} className={campo} data-cot-anio>
              {Array.from({ length: 10 }, (_, i) => 2026 - i).map((y) => <option key={y}>{y}</option>)}
            </select>
          </label>
          <label className={`${etiqueta} sm:col-span-2`}>
            Valor del vehículo <span className="num float-right text-[15px] font-medium text-ink" data-cot-valor>{usd(valor)}</span>
            <input type="range" min={8000} max={60000} step={500} value={valor} onChange={(e) => setValor(Number(e.target.value))} className="mt-3 w-full" aria-label="Valor del vehículo" />
          </label>
          <div className="sm:col-span-2">
            <span className={etiqueta}>Uso</span>
            <div className="mt-1.5 inline-flex rounded-lg border border-[#CBD5DF] bg-white p-0.5">
              {[['particular', 'Particular'], ['trabajo', 'Trabajo']].map(([k, t]) => (
                <button key={k} type="button" onClick={() => setUso(k)} aria-pressed={uso === k} className={`h-9 rounded-md px-4 text-[14px] font-medium ${uso === k ? 'bg-tn-deep text-white' : 'text-ink'}`}>{t}</button>
              ))}
            </div>
          </div>
        </div>
        <div>
          <ul className="divide-y divide-[#E4E9EF] rounded-xl border border-[#E4E9EF] bg-white" data-cot-resultados>
            {r.map((x) => (
              <li key={x.id} className="flex items-center justify-between gap-4 p-4">
                <span className="text-[15px] font-medium text-ink">{x.nombre}</span>
                <span className="num text-right">
                  <span className="block text-[18px] font-semibold text-ink">{usd(x.anual)} <span className="text-[14px] font-normal text-muted">al año</span></span>
                  <span className="block text-[13.5px] text-muted">o 12 cuotas de {usd(x.mensual, 2)}</span>
                </span>
              </li>
            ))}
          </ul>
          <button type="button" onClick={() => onSolicitar({ marca: MARCAS_VEHICULOS.find((a) => a.id === marca)?.nombre, anio, valor, uso })} className={`${BTN} mt-4`} data-cot-solicitar>Solicitar cotización</button>
          <p className="mt-3 text-[13px] text-muted">Prima referencial con descuento de socio. La cotización formal la emite la aseguradora.</p>
        </div>
      </div>
    </section>
  )
}

/* ───────── Portada ───────── */

function Portada({ favs, onFav, onCotizar }) {
  const principal = buscarOferta('MK-VEH-001')
  return (
    <>
      <section className="relative isolate mt-4 overflow-hidden rounded-[22px] bg-tn-deep text-white sm:mt-6" data-mk-hero>
        <img src={`${BASE}tienda/mk/kia-portada.webp`} alt="" loading="eager"
          className="absolute inset-0 -z-20 h-56 w-full object-cover object-[94%_55%] md:h-full md:object-[74%_56%]" />
        <div aria-hidden className="absolute inset-x-0 top-32 -z-10 h-24 bg-gradient-to-t from-tn-deep md:inset-0 md:h-auto md:bg-gradient-to-r md:from-tn-deep/95 md:via-tn-deep/40 md:to-transparent" />
        <div className="px-4 pb-6 pt-44 md:w-[56%] md:py-9 md:pl-9 lg:py-11 lg:pl-12">
          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-teal-100"><Tag size={17} aria-hidden /> Convenio para socios</p>
          <h1 className="mt-2 text-[30px] font-bold leading-tight sm:text-[38px] lg:text-[48px]">{principal.nombre}</h1>
          <p className="mt-1 text-base lg:text-[20px]">Ahorra <strong className="text-emerald-200">{precio(ahorro(principal))}</strong> y financia con tu Cooperativa.</p>
          <div className="mt-5 flex flex-wrap gap-2 sm:gap-3">
            <a href={href('/marketplace', { oferta: principal.id })} className={`${BTN2} !px-4 hover:bg-teal-50 focus-visible:!outline-white`} data-mk-hero-cta>Ver oferta <ArrowRight size={17} aria-hidden /></a>
            <a href={href('/marketplace', { seccion: 'todos' })} className="inline-flex min-h-[44px] items-center rounded-full border border-white/70 px-4 text-[15px] font-medium hover:bg-white/15 focus-visible:!outline-white">Ver catálogo</a>
          </div>
        </div>
      </section>

      <nav className="mt-4" aria-label="Explora por categoría" data-mk-explora>
        <ul className="grid grid-cols-3 gap-2 lg:grid-cols-9 lg:gap-3">
          {categoriasVisibles.map((c) => {
            const Icono = ICONOS[c.id] ?? Tag
            return (
              <li key={c.id}>
                <a href={href('/marketplace', { categoria: c.id })} data-mk-tile={c.id} data-mk-categoria={c.id}
                  className="flex min-h-[66px] flex-col items-center justify-center gap-1 rounded-[14px] border border-line text-[13px] font-medium transition-colors hover:border-teal-600 hover:bg-teal-50 sm:min-h-[82px] sm:gap-2 sm:text-[14px]">
                  <Icono size={24} className="text-teal-700" aria-hidden />
                  {c.nombre}
                </a>
              </li>
            )
          })}
        </ul>
      </nav>

      <Seccion className="mt-6" titulo="Ofertas destacadas" ver={href('/marketplace', { seccion: 'ofertas' })} data-mk-ofertas>
        <Rejilla ofertas={destacadas().slice(0, 4)} favs={favs} onFav={onFav} />
      </Seccion>

      <Seccion titulo="Marcas de vehículos">
        <Marcas />
      </Seccion>

      <section className="mt-10 grid items-center gap-8 rounded-[20px] p-6 sm:p-10 md:grid-cols-2" style={{ background: FONDO }} aria-label="Seguro vehicular">
        <div>
          <h2 className={H2}>Cotiza el seguro de tu auto en un minuto</h2>
          <p className="mt-3 max-w-[40ch] text-[16px] text-muted">Compara dos aseguradoras aliadas con descuento de socio.</p>
          <button type="button" onClick={onCotizar} className={`${BTN} mt-6`}>Cotizar seguro</button>
        </div>
        <Foto img="auto-seguro" alt="Seguro vehicular" className="aspect-[2/1] max-h-60 w-full rounded-xl" />
      </section>

      <Seccion titulo="Cómo funciona">
        <ol className="grid gap-8 md:grid-cols-3">
          {[
            ['Elige un convenio', 'Compara precios para socios de marcas aliadas.'],
            ['Simula tu crédito', 'Calcula la cuota con la Cooperativa antes de decidir.'],
            ['Compra con el aliado', 'La marca te atiende; la Cooperativa financia.'],
          ].map(([t, d], i) => (
            <li key={t} className="border-t border-[#E4E9EF] pt-5">
              <span className="num text-[14px] text-muted">0{i + 1}</span>
              <p className="mt-1 text-[17px] font-medium text-ink">{t}</p>
              <p className="mt-1 text-[15px] text-muted">{d}</p>
            </li>
          ))}
        </ol>
      </Seccion>
    </>
  )
}

/* ───────── Categoría y búsqueda ───────── */

const ORDEN = { ahorro: 'Mayor descuento (%)', monto: 'Mayor ahorro ($)', menor: 'Menor precio', mayor: 'Mayor precio' }
const pildora = (on) => `h-11 shrink-0 rounded-full border px-4 text-[14px] transition-colors ${on ? 'border-tn-deep bg-tn-deep text-white' : 'border-[#CBD5DF] bg-white text-ink hover:border-tn-deep'}`

function Listado({ c, q, params, cotizar, favs, onFav, onSolicitarSeguro, titulo, base: baseFija, guardados }) {
  const base = baseFija ?? (q ? buscarConvenios(q) : ofertasDe(c?.id))
  const marcasDisp = [...new Set(base.map((o) => o.aliado))].map(aliado)
  // Al volver de una ficha, la URL recupera la selección sin crear un paso por cada filtro.
  const filtrar = (cambios) => ir('/marketplace', { ...params, ...cambios }, { reemplazar: true })
  const orden = Object.hasOwn(ORDEN, params.orden) ? params.orden : 'ahorro'
  const marca = marcasDisp.some((a) => a.id === params.marca) ? params.marca : null
  const lista = marca ? base.filter((o) => o.aliado === marca) : base
  const grupos = agruparConvenios(lista, orden)
  const credito = c?.credito ? producto(c.credito) : null

  return (
    <>
      <nav aria-label="Ruta" className="mt-6 flex items-center gap-1.5 text-[14px] text-muted">
        <a href={href('/marketplace')} className="hover:text-ink">PoliMarket</a>
        <ChevronRight size={14} aria-hidden />
        <span className="text-ink">{titulo ?? (q ? 'Búsqueda' : c.nombre)}</span>
      </nav>
      <div className="mt-4 flex flex-wrap items-end justify-between gap-4" data-mk-banner={c?.id}>
        <div className="min-w-0 break-words">
          <h1 className={H1}>{titulo ?? (q ? `Resultados para «${q}»` : c.nombre)}</h1>
          {c && !q && <p className="mt-2 text-[17px] text-muted">{c.lema}</p>}
        </div>
        {credito && <a href={href('/portal', { producto: credito.id })} className={BTN2}>Simular financiamiento</a>}
      </div>

      {c?.id === 'seguros' && !q && (
        <div className="mt-8" id="cotizador">
          <CotizadorSeguro onSolicitar={onSolicitarSeguro} key={cotizar ? 'abierto' : 'normal'} />
        </div>
      )}

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4" data-mk-filtros>
        {marcasDisp.length > 1 && (
          <div role="group" aria-label="Filtrar por aliado" className="flex max-w-full gap-2 overflow-x-auto p-1">
            <button type="button" onClick={() => filtrar({ marca: null })} aria-pressed={!marca} className={pildora(!marca)}>Todas</button>
            {marcasDisp.map((a) => (
              <button key={a.id} type="button" onClick={() => filtrar({ marca: marca === a.id ? null : a.id })}
                aria-pressed={marca === a.id} className={pildora(marca === a.id)}>{a.nombre}</button>
            ))}
          </div>
        )}
        <div className="flex flex-wrap items-center gap-3 text-[14px] text-muted">
          <span role="status" className="num">{lista.length} {lista.length === 1 ? 'oferta' : 'ofertas'}</span>
          {lista.length > 1 && (
            <select value={orden} onChange={(e) => filtrar({ orden: e.target.value })} className="h-11 rounded-full border border-[#CBD5DF] bg-white px-3 text-ink" aria-label="Ordenar por" data-mk-orden>
              {Object.entries(ORDEN).map(([k, t]) => <option key={k} value={k}>{t}</option>)}
            </select>
          )}
        </div>
      </div>
      {lista.length ? grupos.map((grupo) => (
        <div key={grupo.titulo} className="mt-6">
          {grupo.titulo && <h2 className={`${H2} mb-4`}>{grupo.titulo}</h2>}
          <Rejilla ofertas={grupo.ofertas} favs={favs} onFav={onFav} />
        </div>
      )) : (
        <div className="mt-8 rounded-[18px] bg-subtle px-5 py-12 text-center">
          <p className={H2}>{guardados ? 'Aún no tienes convenios guardados' : 'No encontramos ofertas'}</p>
          <p className="mt-2 text-muted">{guardados ? 'Toca el corazón de una oferta para encontrarla aquí.' : 'Prueba con otra marca, categoría o destino.'}</p>
          <a href={href('/marketplace', { seccion: 'todos' })} className={`${BTN} mt-5`}>Explorar convenios <ArrowRight size={17} aria-hidden /></a>
        </div>
      )}
    </>
  )
}

/* ───────── Página de una oferta ───────── */

/** Versiones ilustrativas de cada vehículo. */
export const VERSIONES = [
  { id: 'base', nombre: 'Base', extra: 0 },
  { id: 'intermedia', nombre: 'Intermedia', extra: 1800 },
  { id: 'full', nombre: 'Full', extra: 3900 },
]

function PaginaOferta({ o, fav, onFav, favs, onAsistente, onContacto, onSolicitarSeguro }) {
  const a = aliado(o.aliado)
  const c = cat(o.categoria)
  const credito = c.credito ? producto(c.credito) : null
  const vehiculo = o.categoria === 'vehiculos'
  const [version, setVersion] = useState('base')
  const extra = vehiculo ? VERSIONES.find((v) => v.id === version).extra : 0
  const socio = o.socio + extra
  const entrada = Math.round((socio * 0.2) / 100) * 100
  const plazo = vehiculo ? 60 : 24
  const cuota = credito?.tasa ? cuotaFrancesa(socio - (vehiculo ? entrada : 0), credito.tasa, plazo) : null
  const similares = ofertasDe(o.categoria).filter((x) => x.id !== o.id).slice(0, 4)
  const detalles = [...(o.detalles ?? []), ['Vigencia', `Hasta el ${VIGENCIA_CONVENIOS}`]]

  return (
    <>
      <nav aria-label="Ruta" className="mt-6 flex flex-wrap items-center gap-1.5 text-[14px] text-muted">
        <a href={href('/marketplace')} className="hover:text-ink">PoliMarket</a>
        <ChevronRight size={14} aria-hidden />
        <a href={href('/marketplace', { categoria: c.id })} className="hover:text-ink">{c.nombre}</a>
      </nav>

      <div className="mt-4 grid items-start gap-5 lg:grid-cols-2 lg:gap-8" data-detalle-oferta={o.id}>
        <Foto img={o.img} alt={o.nombre} grande prioridad className="aspect-[5/3] w-full rounded-[18px] lg:sticky lg:top-36 lg:aspect-[4/3]" />

        <div className="min-w-0 sm:rounded-[18px] sm:border sm:border-line sm:p-6">
          <LogoAliado a={a} alto="h-7" />
          <h1 className={`${H1} mt-4`}>{o.nombre}</h1>
          <p className="mt-2 text-[16px] text-muted">{o.condicion}</p>

          {vehiculo && (
            <fieldset className="mt-7" data-versiones>
              <legend className="text-[14px] text-muted">Versión</legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {VERSIONES.map((v) => (
                  <button key={v.id} type="button" onClick={() => setVersion(v.id)} aria-pressed={version === v.id} className={pildora(version === v.id)}>{v.nombre}</button>
                ))}
              </div>
            </fieldset>
          )}

          <div className="num mt-6 rounded-[14px] bg-subtle p-4">
            <p className="text-[14px] font-medium text-muted">Precio de socio</p>
            <p className="flex flex-wrap items-baseline gap-x-3">
              <span className="text-[30px] font-bold tracking-tight text-tn-deep" data-precio-socio>{precio(socio, o.mensual)}</span>
              <s className="text-base text-muted"><span className="sr-only">Precio comercial </span>{precio(o.precio + extra, o.mensual)}</s>
            </p>
            <p className="text-[15px] font-semibold text-emerald-800">Ahorras {precio(ahorro(o), o.mensual)}</p>
            {cuota && (
              <p className="mt-3 border-t border-line pt-3 text-[14px] text-muted" data-cuota-referencial>
                Cuota estimada de <strong className="text-ink">{usd(cuota, 2)} al mes</strong> durante {plazo} meses
                {vehiculo && ` con ${usd(entrada)} de entrada`}.
              </p>
            )}
          </div>

          <div className="mt-5 flex flex-wrap gap-3">
            {credito && <a href={href('/portal', { producto: credito.id })} className={`${BTN} w-full sm:w-auto`} data-simular-financiamiento>Simular financiamiento</a>}
            {o.cotizador && (
              <button type="button" onClick={() => document.getElementById('cotizador-oferta')?.scrollIntoView({ block: 'center' })} className={BTN}>Cotizar mi auto</button>
            )}
            <button type="button" onClick={() => onContacto(o)} className={BTN2} data-me-interesa>Me interesa</button>
            <button type="button" onClick={() => onFav(o.id)} aria-pressed={fav} aria-label={fav ? 'Quitar de guardados' : 'Guardar'} className={`${BTN2} w-11 !px-0`}>
              <Heart size={18} className={fav ? 'fill-tr text-tr' : ''} aria-hidden />
            </button>
          </div>
          <button type="button" onClick={() => onAsistente({ ...o, socio })} className={`${ENLACE} mt-4`} data-consultar-asistente>Preguntar al asistente</button>

          <dl className="mt-9 border-t border-[#E4E9EF]">
            {detalles.map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4 border-b border-[#E4E9EF] py-3 text-[15px]">
                <dt className="text-muted">{k}</dt>
                <dd className="text-right text-ink">{v}</dd>
              </div>
            ))}
          </dl>
          {o.incluye?.length > 0 && <p className="mt-5 text-[15px] text-muted"><span className="text-ink">Incluye:</span> {o.incluye.join(', ').toLowerCase()}.</p>}
          <p className="mt-5 text-[13.5px] text-muted">La compra se hace con {a.nombre}; la Cooperativa ofrece el financiamiento.</p>
        </div>
      </div>

      {o.cotizador && (
        <div className="mt-16" id="cotizador-oferta">
          <CotizadorSeguro onSolicitar={onSolicitarSeguro} />
        </div>
      )}

      {similares.length > 0 && (
        <Seccion titulo={`Más en ${c.nombre.toLowerCase()}`} ver={href('/marketplace', { categoria: c.id })}>
          <Rejilla ofertas={similares} favs={favs} onFav={onFav} />
        </Seccion>
      )}
    </>
  )
}

/* ───────── Páginas índice ───────── */

function TodasMarcas() {
  return (
    <section className="mt-8" aria-label="Marcas aliadas">
      <h1 className={H1}>Marcas aliadas</h1>
      {CATEGORIAS.filter((c) => ALIADOS.some((a) => a.categoria === c.id)).map((c) => (
        <div key={c.id} className="mt-10">
          <h2 className="text-[17px] font-medium text-ink">{c.nombre}</h2>
          <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
            {ALIADOS.filter((a) => a.categoria === c.id).map((a) => (
              <li key={a.id}>
                <a href={href('/marketplace', { categoria: c.id, marca: a.id })} className="flex h-[72px] items-center justify-center rounded-xl border border-[#E4E9EF] bg-white px-3 text-center hover:border-tn-deep" data-aliado={a.id}>
                  <LogoAliado a={a} alto="h-6" />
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
    <footer className="mt-14 border-t border-line bg-subtle">
      <div className={`${ANCHO} flex flex-wrap items-start justify-between gap-8 py-10`}>
        <div>
          <p className="text-[18px] font-semibold tracking-[-0.02em] text-tn-deep">PoliMarket</p>
          <p className="mt-1 max-w-[40ch] text-[14px] text-muted">Convenios de la Cooperativa Politécnica para sus socios.</p>
        </div>
        <ul className="flex flex-wrap gap-x-8 gap-y-2 text-[14px] text-muted">
          <li><a href={href('/marketplace', { seccion: 'marcas' })} className="hover:text-ink">Marcas aliadas</a></li>
          <li><a href={href('/portal')} className="hover:text-ink">Portal financiero</a></li>
          <li className="num">WhatsApp 098 414 7829</li>
        </ul>
      </div>
      <p className={`${ANCHO} pb-24 text-[12.5px] text-muted`}>{AVISO_CONVENIOS} La imagen de portada es una ilustración generada con IA.</p>
    </footer>
  )
}

/**
 * PoliMarket · convenios de la Cooperativa con marcas aliadas. No vende: presenta la oferta,
 * simula el financiamiento y conecta con el aliado o con un asesor.
 * Rutas: `?categoria=…&marca=…`, `?oferta=…`, `?q=…`, `?seccion=ofertas|marcas|guardados|todos`, `?desde=<producto>`.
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
    const t = setTimeout(() => {
      const el = document.getElementById('cotizador')
      if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 130 })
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
  const solicitarSeguro = (vehiculo) => set((y) => abrirCotizacion(y, vehiculo, SOCIO))

  const guardados = p.seccion === 'guardados'
  const listado = { favs, onFav, params: p }
  let cuerpo
  if (o) cuerpo = <PaginaOferta key={o.id} o={o} fav={favs.includes(o.id)} favs={favs} onFav={onFav} onAsistente={asistente} onContacto={contacto} onSolicitarSeguro={solicitarSeguro} />
  else if (p.seccion === 'marcas') cuerpo = <TodasMarcas />
  else if (guardados) cuerpo = <Listado key="guardados" titulo="Mis guardados" guardados base={OFERTAS.filter((x) => favs.includes(x.id))} {...listado} />
  else if (p.seccion === 'todos') cuerpo = <Listado key="todos" titulo="Todos los convenios" base={OFERTAS} {...listado} />
  else if (p.seccion === 'ofertas') cuerpo = <Listado key="ofertas" titulo="Ofertas destacadas" base={destacadas()} {...listado} />
  else if (c || q) cuerpo = <Listado c={q ? null : c} q={q} cotizar={p.cotizar} {...listado} onSolicitarSeguro={solicitarSeguro} />
  else cuerpo = <Portada favs={favs} onFav={onFav} onCotizar={cotizar} />

  return (
    <div className="tienda min-h-screen overflow-x-clip" style={{ background: '#fff' }} data-espacio-marketplace>
      <Cabecera inicio={!o && !c && !q && !p.seccion} guardados={guardados} categoria={o ? o.categoria : c?.id} favoritos={favs.length} qInicial={q} onAyuda={() => set((y) => abrirAsistenteGeneral(y, null, SOCIO))} />
      <main className={`${ANCHO} pb-4`}>
        {desde && (
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-b border-[#E4E9EF] pb-4 text-[15px]" data-mk-desde={desde.id}>
            <span className="text-muted">Vienes de {desde.nombre.toLowerCase()}.</span>
            <a href={href('/portal', { producto: desde.id })} className={`${ENLACE} inline-flex items-center gap-1.5`}><ArrowLeft size={15} aria-hidden /> Volver</a>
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
