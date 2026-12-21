import { useEffect, useMemo, useState } from 'react'
import { ArrowLeft, ChevronRight, Heart, Search, UserRound, X } from 'lucide-react'
import { cuotaFrancesa, usd } from '../../tienda/calc/finanzas.js'
import { producto } from '../../tienda/datos/catalogo.js'
import { abrirAsistenteGeneral, abrirConsulta, alternarFavorito } from '../../tienda/estado/estado.js'
import { useTienda } from '../../tienda/estado/TiendaContext.jsx'
import { Foto } from '../../tienda/ui/base.jsx'
import { ALIADOS, AVISO_CONVENIOS, CATEGORIAS, MARCAS_VEHICULOS, OFERTAS, VIGENCIA_CONVENIOS, ahorro, aliado, categoria as cat, cotizarSeguroVehicular, descuento, destacadas, oferta as buscarOferta, ofertasDe, precio } from '../datos/marketplace.js'
import { href, ir } from '../rutas.js'
import AppSwitcher, { IndicadorDemo } from '../AppSwitcher.jsx'
import AsistenteFlotante, { ConsultaWhatsApp } from '../AsistenteFlotante.jsx'

/*
 * Reglas visuales de PoliMarket (para no recargar la interfaz):
 * - Una familia (Inter) y tres tamaños de título: 40 (página), 24 (sección), 17 (tarjeta).
 * - Colores de la Cooperativa: azul marino para acciones, grises para todo lo demás.
 * - Un estilo de botón principal, uno secundario y una sola tarjeta de oferta.
 * - Cada sección dice una sola cosa; los datos de detalle viven en la página de la oferta.
 */
const BASE = import.meta.env.BASE_URL
const SOCIO = { n: 0, nombre: 'Andrés', apellido: 'Torres', intereses: ['vehiculo'] }
const norm = (t) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
const ANCHO = 'mx-auto w-full max-w-[1320px] px-5 sm:px-8'
const FONDO = '#F5F7FA'
const H1 = 'text-[32px] font-semibold leading-[1.1] tracking-[-0.03em] text-ink sm:text-[40px]'
const H2 = 'text-[24px] font-semibold tracking-[-0.02em] text-ink'
const BTN = 'inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-tn-deep px-5 text-[15px] font-medium text-white transition-colors hover:bg-tn active:translate-y-px'
const BTN2 = 'inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-[#CBD5DF] bg-white px-5 text-[15px] font-medium text-ink transition-colors hover:border-tn-deep active:translate-y-px'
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
    if (q.trim()) ir('/marketplace', { q: q.trim() })
  }
  return (
    <form role="search" onSubmit={enviar} className={`h-11 min-w-0 items-center gap-2.5 rounded-lg bg-[#EEF1F5] px-3.5 focus-within:bg-white focus-within:ring-2 focus-within:ring-tn-deep ${className}`}>
      <Search size={18} className="shrink-0 text-muted" aria-hidden />
      <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar en PoliMarket" aria-label="Buscar en PoliMarket" className="h-full min-w-0 flex-1 bg-transparent text-[15px] text-ink outline-none placeholder:text-muted" />
    </form>
  )
}

function Cabecera({ categoria, favoritos, qInicial, onAyuda }) {
  const [q, setQ] = useState(qInicial ?? '')
  useEffect(() => setQ(qInicial ?? ''), [qInicial])
  return (
    <header className="sticky top-0 z-40 border-b border-[#E4E9EF] bg-white" data-mk-cabecera>
      <div className={`${ANCHO} flex h-16 items-center gap-4 sm:gap-6`}>
        <span className="flex shrink-0 items-center gap-2">
          <AppSwitcher />
          <a href={href('/marketplace')} className="text-[21px] font-semibold tracking-[-0.03em] text-tn-deep" aria-label="PoliMarket · inicio">PoliMarket</a>
        </span>
        <Buscador q={q} setQ={setQ} className="hidden max-w-[520px] flex-1 md:flex" />
        <span className="ml-auto" />
        <IndicadorDemo className="hidden lg:inline-flex" />
        <button type="button" onClick={onAyuda} className="hidden text-[15px] font-medium text-ink hover:text-tn lg:block">Ayuda</button>
        <span className="relative grid h-10 w-10 place-items-center" title="Guardados">
          <Heart size={20} className={favoritos ? 'fill-tr text-tr' : 'text-ink'} aria-hidden />
          {favoritos > 0 && <span className="num absolute right-0.5 top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-tr px-1 text-[10.5px] font-semibold text-white">{favoritos}</span>}
          <span className="sr-only">{favoritos} guardados</span>
        </span>
        <span className="grid h-10 w-10 place-items-center text-ink" title="Andrés Torres · socio"><UserRound size={20} aria-hidden /></span>
      </div>
      <nav aria-label="Categorías" className={`${ANCHO} no-scrollbar flex h-11 items-stretch gap-6 overflow-x-auto`}>
        {CATEGORIAS.filter((c) => c.barra).map((c) => (
          <a key={c.id} href={href('/marketplace', { categoria: c.id })} aria-current={categoria === c.id ? 'page' : undefined} data-mk-categoria={c.id} className={`flex shrink-0 items-center border-b-2 text-[15px] transition-colors ${categoria === c.id ? 'border-tn-deep font-medium text-ink' : 'border-transparent text-muted hover:text-ink'}`}>
            {c.nombre}
          </a>
        ))}
      </nav>
      <div className="px-5 pb-3 md:hidden">
        <Buscador q={q} setQ={setQ} className="flex" />
      </div>
    </header>
  )
}

/* ───────── Tarjeta de oferta (la única) ───────── */

function Tarjeta({ o, fav, onFav }) {
  return (
    <article className="group relative min-w-0" data-oferta={o.id}>
      <a href={href('/marketplace', { oferta: o.id })} className="block overflow-hidden rounded-xl" style={{ background: FONDO }} aria-label={`Ver ${o.nombre}`}>
        <Foto img={o.img} alt={o.nombre} className="aspect-[4/3] w-full transition-transform duration-500 group-hover:scale-[1.03]" />
      </a>
      <button type="button" onClick={() => onFav(o.id)} aria-pressed={fav} aria-label={fav ? 'Quitar de guardados' : 'Guardar'} className="absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full bg-white/95 text-ink transition-colors hover:text-tr">
        <Heart size={17} className={fav ? 'fill-tr text-tr' : ''} aria-hidden />
      </button>
      <a href={href('/marketplace', { oferta: o.id })} className="block pt-3">
        <p className="text-[13.5px] text-muted">{aliado(o.aliado).nombre}</p>
        <h3 className="mt-0.5 line-clamp-2 text-[17px] font-medium leading-snug text-ink group-hover:text-tn">{o.nombre}</h3>
        <p className="num mt-2 flex items-baseline gap-2">
          <span className="text-[18px] font-semibold text-ink">{precio(o.socio, o.mensual)}</span>
          <span className="text-[14px] text-muted line-through">{precio(o.precio, o.mensual)}</span>
        </p>
      </a>
    </article>
  )
}

const Rejilla = ({ ofertas, favs, onFav }) => (
  <div className="grid grid-cols-2 gap-x-5 gap-y-9 lg:grid-cols-4">{ofertas.map((o) => <Tarjeta key={o.id} o={o} fav={favs.includes(o.id)} onFav={onFav} />)}</div>
)

function Seccion({ titulo, ver, children, className = 'mt-16', ...resto }) {
  return (
    <section className={className} aria-label={titulo} {...resto}>
      <div className="flex items-baseline justify-between gap-4">
        <h2 className={H2}>{titulo}</h2>
        {ver && <a href={ver} className={ENLACE}>Ver todo</a>}
      </div>
      <div className="mt-6">{children}</div>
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
          <button type="button" onClick={onSolicitar} className={`${BTN} mt-4`} data-cot-solicitar>Solicitar cotización</button>
          <p className="mt-3 text-[13px] text-muted">Prima referencial con descuento de socio. La cotización formal la emite la aseguradora.</p>
        </div>
      </div>
    </section>
  )
}

/* ───────── Portada ───────── */

function Portada({ favs, onFav, onCotizar }) {
  return (
    <>
      <section className="relative left-1/2 w-screen -translate-x-1/2" style={{ background: FONDO }} data-mk-hero>
        <div className={`${ANCHO} grid items-center gap-10 py-12 lg:grid-cols-2 lg:py-16`}>
          <div>
            <h1 className={H1}>Convenios para socios de la Cooperativa</h1>
            <p className="mt-4 max-w-[42ch] text-[17px] text-muted">Precios preferenciales en vehículos, seguros, telefonía y más. Compras con la marca y financias con tu Cooperativa.</p>
            <a href={href('/marketplace', { categoria: 'vehiculos' })} className={`${BTN} mt-7`} data-mk-hero-cta>Ver vehículos</a>
          </div>
          <Foto img="mk/toyota-corolla-cross.jpg" alt="Toyota Corolla Cross" grande prioridad className="aspect-[4/3] w-full rounded-2xl" />
        </div>
      </section>

      <Seccion titulo="Explora por categoría" data-mk-explora>
        <ul className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-6">
          {CATEGORIAS.filter((c) => c.barra).map((c) => (
            <li key={c.id}>
              <a href={href('/marketplace', { categoria: c.id })} className="group block" data-mk-tile={c.id}>
                <span className="block overflow-hidden rounded-xl"><Foto img={c.img} alt={c.nombre} className="aspect-square w-full transition-transform duration-500 group-hover:scale-[1.03]" /></span>
                <span className="mt-2.5 block text-[16px] font-medium text-ink group-hover:text-tn">{c.nombre}</span>
              </a>
            </li>
          ))}
        </ul>
      </Seccion>

      <Seccion titulo="Ofertas destacadas" ver={href('/marketplace', { seccion: 'ofertas' })} data-mk-ofertas>
        <Rejilla ofertas={destacadas().slice(0, 4)} favs={favs} onFav={onFav} />
      </Seccion>

      <Seccion titulo="Marcas de vehículos">
        <Marcas />
      </Seccion>

      <section className="mt-16 grid items-center gap-8 rounded-2xl p-6 sm:p-10 md:grid-cols-2" style={{ background: FONDO }} aria-label="Seguro vehicular">
        <div>
          <h2 className={H2}>Cotiza el seguro de tu auto en un minuto</h2>
          <p className="mt-3 max-w-[40ch] text-[16px] text-muted">Compara dos aseguradoras aliadas con descuento de socio.</p>
          <button type="button" onClick={onCotizar} className={`${BTN} mt-6`}>Cotizar seguro</button>
        </div>
        <Foto img="auto-seguro" alt="Seguro vehicular" className="aspect-[16/10] w-full rounded-xl" />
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

const ORDEN = { ahorro: 'Mayor descuento', menor: 'Menor precio', mayor: 'Mayor precio' }
const pildora = (on) => `h-9 shrink-0 rounded-full border px-4 text-[14px] transition-colors ${on ? 'border-tn-deep bg-tn-deep text-white' : 'border-[#CBD5DF] bg-white text-ink hover:border-tn-deep'}`

function Listado({ c, q, marcaRuta, cotizar, favs, onFav, onSolicitarSeguro, titulo, base: baseFija }) {
  const base = useMemo(() => {
    if (baseFija) return baseFija
    if (!q) return ofertasDe(c?.id)
    const t = norm(q)
    return OFERTAS.filter((o) => norm(`${o.nombre} ${aliado(o.aliado).nombre} ${cat(o.categoria).nombre}`).includes(t))
  }, [c, q, baseFija])
  const marcasDisp = [...new Set(base.map((o) => o.aliado))].map(aliado)
  const [marca, setMarca] = useState(marcaRuta ?? null)
  const [orden, setOrden] = useState('ahorro')
  useEffect(() => setMarca(marcaRuta ?? null), [c?.id, q, marcaRuta])
  const lista = base.filter((o) => !marca || o.aliado === marca).sort((x, y) => (orden === 'menor' ? x.socio - y.socio : orden === 'mayor' ? y.socio - x.socio : descuento(y) - descuento(x)))
  const credito = c?.credito ? producto(c.credito) : null

  return (
    <>
      <nav aria-label="Ruta" className="mt-6 flex items-center gap-1.5 text-[14px] text-muted">
        <a href={href('/marketplace')} className="hover:text-ink">PoliMarket</a>
        <ChevronRight size={14} aria-hidden />
        <span className="text-ink">{titulo ?? (q ? 'Búsqueda' : c.nombre)}</span>
      </nav>
      <div className="mt-4 flex flex-wrap items-end justify-between gap-4" data-mk-banner={c?.id}>
        <div>
          <h1 className={H1}>{titulo ?? (q ? `Resultados para «${q}»` : c.nombre)}</h1>
          {c && !q && <p className="mt-2 text-[17px] text-muted">{c.lema}</p>}
        </div>
        {credito && <a href={href('/portal', { producto: credito.id })} className={BTN2}>Simular {credito.nombre.toLowerCase()}</a>}
      </div>

      {c?.id === 'seguros' && !q && (
        <div className="mt-8" id="cotizador">
          <CotizadorSeguro onSolicitar={onSolicitarSeguro} key={cotizar ? 'abierto' : 'normal'} />
        </div>
      )}

      <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-b border-[#E4E9EF] pb-4" data-mk-filtros>
        <div className="no-scrollbar flex gap-2 overflow-x-auto">
          {marcasDisp.length > 1 && (
            <>
              <button type="button" onClick={() => setMarca(null)} aria-pressed={!marca} className={pildora(!marca)}>Todas</button>
              {marcasDisp.map((a) => <button key={a.id} type="button" onClick={() => setMarca(marca === a.id ? null : a.id)} aria-pressed={marca === a.id} className={pildora(marca === a.id)}>{a.nombre}</button>)}
            </>
          )}
        </div>
        <label className="flex items-center gap-2 text-[14px] text-muted">
          <span className="num">{lista.length} ofertas ·</span>
          <select value={orden} onChange={(e) => setOrden(e.target.value)} className="h-9 rounded-lg border border-[#CBD5DF] bg-white px-2.5 text-[14px] text-ink" aria-label="Ordenar" data-mk-orden>
            {Object.entries(ORDEN).map(([k, t]) => <option key={k} value={k}>{t}</option>)}
          </select>
        </label>
      </div>
      {lista.length ? (
        <div className="mt-8"><Rejilla ofertas={lista} favs={favs} onFav={onFav} /></div>
      ) : (
        <div className="mt-10 text-center">
          <p className="text-[17px] font-medium text-ink">No encontramos ofertas con esa búsqueda</p>
          <a href={href('/marketplace')} className={`${ENLACE} mt-2 inline-flex items-center gap-1`}><X size={15} aria-hidden /> Volver al inicio</a>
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
  useEffect(() => setVersion('base'), [o.id])
  const extra = vehiculo ? VERSIONES.find((v) => v.id === version).extra : 0
  const socio = o.socio + extra
  const entrada = Math.round((socio * 0.2) / 100) * 100
  const cuota = credito?.tasa ? cuotaFrancesa(socio - (vehiculo ? entrada : 0), credito.tasa, vehiculo ? 60 : 24) : null
  const similares = ofertasDe(o.categoria).filter((x) => x.id !== o.id).slice(0, 4)
  const detalles = [...(o.detalles ?? []), ['Vigencia', `Hasta el ${VIGENCIA_CONVENIOS}`]]

  return (
    <>
      <nav aria-label="Ruta" className="mt-6 flex flex-wrap items-center gap-1.5 text-[14px] text-muted">
        <a href={href('/marketplace')} className="hover:text-ink">PoliMarket</a>
        <ChevronRight size={14} aria-hidden />
        <a href={href('/marketplace', { categoria: c.id })} className="hover:text-ink">{c.nombre}</a>
      </nav>

      <div className="mt-4 grid gap-10 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]" data-detalle-oferta={o.id}>
        <Foto img={o.img} alt={o.nombre} grande prioridad className="aspect-[4/3] w-full rounded-2xl" />

        <div className="lg:pt-2">
          <LogoAliado a={a} alto="h-7" />
          <h1 className={`${H1} mt-4`}>{o.nombre}</h1>
          <p className="mt-2 text-[16px] text-muted">{o.condicion}</p>

          {vehiculo && (
            <fieldset className="mt-7" data-versiones>
              <legend className="text-[14px] text-muted">Versión</legend>
              <div className="mt-2 flex gap-2">
                {VERSIONES.map((v) => (
                  <button key={v.id} type="button" onClick={() => setVersion(v.id)} aria-pressed={version === v.id} className={pildora(version === v.id)}>{v.nombre}</button>
                ))}
              </div>
            </fieldset>
          )}

          <p className="num mt-7 flex items-baseline gap-3">
            <span className="text-[34px] font-semibold tracking-[-0.02em] text-ink" data-precio-socio>{precio(socio, o.mensual)}</span>
            <span className="text-[16px] text-muted line-through">{precio(o.precio + extra, o.mensual)}</span>
          </p>
          <p className="num mt-1 text-[15px] text-muted">
            Precio de socio · ahorras {precio(ahorro(o), o.mensual)}
            {cuota && <span data-cuota-referencial> · cuota desde {usd(cuota, 2)} al mes</span>}
          </p>

          <div className="mt-7 flex flex-wrap gap-3">
            {credito && <a href={href('/portal', { producto: credito.id })} className={BTN} data-simular-financiamiento>Simular financiamiento</a>}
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
    <footer className="mt-24 border-t border-[#E4E9EF]">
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
      <p className={`${ANCHO} pb-8 text-[12.5px] text-muted`}>{AVISO_CONVENIOS}</p>
    </footer>
  )
}

/**
 * PoliMarket · convenios de la Cooperativa con marcas aliadas. No vende: presenta la oferta,
 * simula el financiamiento y conecta con el aliado o con un asesor.
 * Rutas: `?categoria=…&marca=…`, `?oferta=…`, `?q=…`, `?seccion=ofertas|marcas`, `?desde=<producto>`.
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
  const solicitarSeguro = () => set((y) => abrirConsulta(y, 'seg-vehicular'))

  let cuerpo
  if (o) cuerpo = <PaginaOferta o={o} fav={favs.includes(o.id)} favs={favs} onFav={onFav} onAsistente={asistente} onContacto={contacto} onSolicitarSeguro={solicitarSeguro} />
  else if (p.seccion === 'marcas') cuerpo = <TodasMarcas />
  else if (p.seccion === 'ofertas') cuerpo = <Listado titulo="Ofertas destacadas" base={destacadas()} favs={favs} onFav={onFav} />
  else if (c || q) cuerpo = <Listado c={q ? null : c} q={q} marcaRuta={p.marca} cotizar={p.cotizar} favs={favs} onFav={onFav} onSolicitarSeguro={solicitarSeguro} />
  else cuerpo = <Portada favs={favs} onFav={onFav} onCotizar={cotizar} />

  return (
    <div className="tienda min-h-screen overflow-x-clip" style={{ background: '#fff' }} data-espacio-marketplace>
      <Cabecera categoria={o ? o.categoria : c?.id} favoritos={favs.length} qInicial={q} onAyuda={() => set((y) => abrirAsistenteGeneral(y, null, SOCIO))} />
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
