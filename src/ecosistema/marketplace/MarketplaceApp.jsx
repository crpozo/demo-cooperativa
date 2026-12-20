import { useEffect, useMemo, useState } from 'react'
import { ArrowLeft, ArrowRight, BadgePercent, Bot, Calculator, Car, Gem, GraduationCap, Heart, HeartPulse, Laptop, Plane, Search, ShieldCheck, Smartphone, Sofa, X } from 'lucide-react'
import { producto } from '../../tienda/datos/catalogo.js'
import { abrirAsistenteGeneral, abrirConsulta, alternarFavorito, seleccionarOferta } from '../../tienda/estado/estado.js'
import { useTienda } from '../../tienda/estado/TiendaContext.jsx'
import { Dato, Dialogo, Foto } from '../../tienda/ui/base.jsx'
import { ALIADOS, AVISO_CONVENIOS, CATEGORIAS, OFERTAS, ahorro, aliado, categoria as cat, ofertasDe, precio } from '../datos/marketplace.js'
import { href, ir } from '../rutas.js'
import AppSwitcher, { IndicadorDemo } from '../AppSwitcher.jsx'
import AsistenteFlotante, { ConsultaWhatsApp } from '../AsistenteFlotante.jsx'

const ICONO = { vehiculos: Car, tecnologia: Laptop, telefonia: Smartphone, salud: HeartPulse, seguros: ShieldCheck, hogar: Sofa, educacion: GraduationCap, viajes: Plane, joyeria: Gem }
const BASE = import.meta.env.BASE_URL

/** Cuatro banners de la portada, al estilo de las tiendas en línea: cada uno abre su categoría. */
const BANNERS = [
  { categoria: 'vehiculos', titulo: 'Tu próximo vehículo con precio de socio', img: 'mk/kia-sportage.jpg', accion: 'Ver vehículos' },
  { categoria: 'seguros', titulo: 'Seguro de salud para toda la familia', img: 'mk/salud.jpg', accion: 'Ver seguros' },
  { categoria: 'tecnologia', titulo: 'Laptops para estudiar y trabajar', img: 'mk/laptop.jpg', accion: 'Ver tecnología' },
  { categoria: 'joyeria', titulo: 'Joyería con descuento para socios', img: 'mk/joyeria.jpg', accion: 'Ver joyería' },
]
const resumenBanner = (catId) => {
  const xs = ofertasDe(catId)
  const mejor = [...xs].sort((a, b) => ahorro(b) - ahorro(a))[0]
  return mejor ? `Ahorra hasta ${precio(ahorro(mejor), mejor.mensual)} · ${[...new Set(xs.map((o) => aliado(o.aliado).nombre))].join(', ')}` : ''
}

/** Logo de la marca o, si no hay archivo, su nombre como logotipo tipográfico. */
export function LogoAliado({ a, alto = 'h-7' }) {
  if (a.logo) return <img src={`${BASE}tienda/${a.logo}`} alt={a.nombre} className={`${alto} w-auto max-w-[120px] object-contain`} loading="lazy" />
  return <span className={`font-manrope leading-tight text-ink ${a.generico ? 'text-[14px] font-semibold' : 'text-[17px] font-extrabold tracking-[-0.02em]'}`}>{a.nombre}</span>
}
const norm = (t) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

function Marca() {
  return (
    <a href={href('/marketplace')} className="flex shrink-0 items-center gap-2.5" aria-label="PoliMarket · inicio">
      <span className="grid h-9 w-9 place-items-center rounded-lg bg-tn-deep text-ty" aria-hidden>
        <BadgePercent size={20} strokeWidth={2.2} />
      </span>
      <span className="leading-none">
        <span className="block font-manrope text-[21px] font-extrabold tracking-[-0.03em] text-tn-deep">
          Poli<span className="text-tn">Market</span>
        </span>
        <span className="mt-1 hidden text-[12px] font-semibold text-muted sm:block">Beneficios exclusivos para socios</span>
      </span>
    </a>
  )
}

function Cabecera({ q, setQ, categoria, favoritos }) {
  return (
    <header className="sticky top-0 z-40 border-b border-[#DCE3EA] bg-white" data-mk-cabecera>
      <div className="mx-auto flex h-[68px] max-w-[1440px] items-center gap-3 px-3 sm:gap-5 sm:px-6">
        <span className="flex shrink-0 items-center gap-2 sm:gap-3">
          <AppSwitcher />
          <span className="h-7 w-px bg-[#DCE3EA]" aria-hidden />
          <Marca />
        </span>
        <form role="search" onSubmit={(e) => e.preventDefault()} className="hidden h-11 min-w-0 flex-1 items-center gap-2.5 rounded-lg border-2 border-[#CBD5DF] bg-[#F7F9FB] px-3.5 focus-within:border-tn focus-within:bg-white md:flex lg:max-w-[640px]">
          <Search size={18} className="shrink-0 text-muted" aria-hidden />
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar vehículos, celulares, salud y más" aria-label="Buscar en PoliMarket" className="h-full min-w-0 flex-1 bg-transparent text-[15.5px] text-ink outline-none placeholder:text-[#8696A5]" />
        </form>
        <span className="ml-auto" />
        <IndicadorDemo className="hidden lg:inline-flex" />
        <span className="inline-flex h-10 items-center gap-2 rounded-lg px-2.5 text-[14.5px] font-semibold text-ink" title="Favoritos guardados en esta demostración">
          <Heart size={18} className={favoritos ? 'fill-tr text-tr' : 'text-muted'} aria-hidden />
          <span className="num">{favoritos}</span>
          <span className="sr-only">favoritos</span>
        </span>
        <span className="hidden items-center gap-2.5 border-l border-[#E6EBF0] pl-4 lg:flex">
          <span className="grid h-9 w-9 place-items-center rounded-full bg-[#E9EEF4] text-[13px] font-bold text-tn" aria-hidden>AT</span>
          <span className="leading-tight">
            <span className="block text-[14px] font-semibold text-ink">Andrés Torres</span>
            <span className="block text-[12.5px] text-muted">Socio · S-00001</span>
          </span>
        </span>
      </div>
      <nav aria-label="Categorías" className="border-t border-[#EEF2F5]">
        <div className="no-scrollbar mx-auto flex h-12 max-w-[1440px] items-stretch gap-1 overflow-x-auto px-2 sm:px-5">
          <a href={href('/marketplace')} aria-current={!categoria ? 'page' : undefined} className={`flex shrink-0 items-center border-b-[3px] px-3 text-[14.5px] font-semibold transition-colors ${!categoria ? 'border-ty text-tn-deep' : 'border-transparent text-muted hover:text-ink'}`}>
            Todo
          </a>
          {CATEGORIAS.filter((c) => c.barra || c.id === categoria).map((c) => {
            const I = ICONO[c.id]
            const on = categoria === c.id
            return (
              <a key={c.id} href={href('/marketplace', { categoria: c.id })} aria-current={on ? 'page' : undefined} data-mk-categoria={c.id} className={`flex shrink-0 items-center gap-2 border-b-[3px] px-3 text-[14.5px] font-semibold transition-colors ${on ? 'border-ty text-tn-deep' : 'border-transparent text-muted hover:text-ink'}`}>
                <I size={16} strokeWidth={1.9} aria-hidden /> {c.nombre}
              </a>
            )
          })}
        </div>
      </nav>
      <form role="search" onSubmit={(e) => e.preventDefault()} className="flex h-12 items-center gap-2 border-t border-[#EEF2F5] px-4 md:hidden">
        <Search size={17} className="shrink-0 text-muted" aria-hidden />
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar en PoliMarket" aria-label="Buscar en PoliMarket" className="h-full min-w-0 flex-1 bg-transparent text-[15.5px] outline-none" />
      </form>
    </header>
  )
}

function Tarjeta({ o, fav, onFav, onAbrir }) {
  const a = aliado(o.aliado)
  return (
    <article className="group relative flex flex-col overflow-hidden rounded-xl border border-[#DCE3EA] bg-white transition-colors hover:border-tn/50" data-oferta={o.id}>
      <button type="button" onClick={() => onAbrir(o.id)} className="block text-left" aria-label={`Ver ${o.nombre}`}>
        <Foto img={o.img} alt={o.nombre} className="aspect-[4/3] w-full transition-transform duration-500 group-hover:scale-[1.03]" />
      </button>
      <button type="button" onClick={() => onFav(o.id)} aria-pressed={fav} aria-label={fav ? 'Quitar de favoritos' : 'Guardar en favoritos'} className="absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full bg-white/95 text-ink shadow-sm transition-colors hover:text-tr">
        <Heart size={17} className={fav ? 'fill-tr text-tr' : ''} aria-hidden />
      </button>
      <div className="flex flex-1 flex-col p-4">
        <p className="flex h-6 items-center text-[13px] font-bold uppercase tracking-[0.04em] text-tn">{a.logo ? <LogoAliado a={a} alto="h-5" /> : a.nombre}</p>
        <h3 className="mt-1 text-[16.5px] font-bold leading-snug text-ink">{o.nombre}</h3>
        <p className="num mt-3 text-[13.5px] text-muted line-through decoration-[#97A6B4]">{precio(o.precio, o.mensual)}</p>
        <p className="num text-[22px] font-extrabold leading-tight text-tn-deep">{precio(o.socio, o.mensual)}</p>
        <p className="num mt-1 text-[14px] font-semibold text-[#0B6B3A]">Ahorras {precio(ahorro(o), o.mensual)}</p>
        <p className="mt-2 flex-1 text-[13.5px] text-muted">{o.condicion}</p>
      </div>
    </article>
  )
}

function Detalle({ o, fav, onFav, onClose, onAsistente }) {
  const a = aliado(o.aliado)
  const c = cat(o.categoria)
  const credito = c.credito ? producto(c.credito) : null
  return (
    <Dialogo titulo={o.nombre} onClose={onClose} ancho="max-w-[760px]">
      <div className="grid gap-6 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]" data-detalle-oferta={o.id}>
        <Foto img={o.img} alt={o.nombre} grande className="aspect-[4/3] w-full rounded-xl" />
        <div>
          <p className="text-[13px] font-bold uppercase tracking-[0.04em] text-tn">{a.nombre} · {c.nombre}</p>
          <p className="num mt-3 text-[14px] text-muted">Precio comercial <span className="line-through">{precio(o.precio, o.mensual)}</span></p>
          <p className="num text-[30px] font-extrabold leading-tight text-tn-deep">{precio(o.socio, o.mensual)}</p>
          <p className="num text-[15px] font-semibold text-[#0B6B3A]">Ahorro para socios: {precio(ahorro(o), o.mensual)}</p>
          <div className="mt-4">
            <Dato k="Condición del convenio" v={o.condicion} />
            <Dato k="Proveedor" v={a.nombre} />
            <Dato k="Referencia" v={o.id} />
          </div>
          <div className="mt-5 flex flex-wrap gap-2.5">
            {credito && (
              <a href={href('/portal', { producto: credito.id })} className="inline-flex h-10 items-center gap-2 rounded-lg bg-tn px-4 text-[15px] font-semibold text-white hover:bg-tn-deep" data-simular-financiamiento>
                <Calculator size={16} aria-hidden /> Simular con {credito.nombre.toLowerCase()}
              </a>
            )}
            <button type="button" onClick={() => onAsistente(o)} className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#CBD5DF] bg-white px-4 text-[15px] font-semibold text-ink hover:border-tn hover:text-tn" data-consultar-asistente>
              <Bot size={16} aria-hidden /> Consultar al asistente
            </button>
            <button type="button" onClick={() => onFav(o.id)} aria-pressed={fav} className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#CBD5DF] bg-white px-4 text-[15px] font-semibold text-ink hover:border-tn hover:text-tn">
              <Heart size={16} className={fav ? 'fill-tr text-tr' : ''} aria-hidden /> {fav ? 'Guardado' : 'Guardar'}
            </button>
          </div>
        </div>
      </div>
      <p className="mt-5 border-t border-[#E6EBF0] pt-3 text-[13px] text-muted">{AVISO_CONVENIOS}</p>
    </Dialogo>
  )
}

/**
 * PoliMarket · vista preliminar del marketplace de beneficios para socios. Recibe desde el portal
 * `?categoria=…&desde=<producto>` y conserva favoritos y selección en el estado compartido (`s.eco`).
 * En la siguiente fase crecerá a catálogo completo, fichas, comparador y solicitud.
 */
export default function MarketplaceApp({ ruta }) {
  const { s, set, hacer } = useTienda()
  const categoria = cat(ruta.params.categoria)?.id ?? null
  const desde = ruta.params.desde ? producto(ruta.params.desde) : null
  const [q, setQ] = useState('')
  const abierta = s.eco.seleccion
  useEffect(() => {
    setQ('')
  }, [categoria])

  const lista = useMemo(() => {
    const t = norm(q.trim())
    const base = ofertasDe(categoria)
    if (!t) return base
    return OFERTAS.filter((o) => norm(`${o.nombre} ${aliado(o.aliado).nombre} ${cat(o.categoria).nombre}`).includes(t))
  }, [categoria, q])
  const fav = (id) => hacer(alternarFavorito, id)
  // El asistente de PoliMarket es el mismo chatbot de servicios del portal; con una oferta abierta,
  // la conversación empieza por el crédito que la financia.
  const SOCIO = { n: 0, nombre: 'Andrés', apellido: 'Torres', intereses: ['vehiculo'] }
  const asistente = (o) =>
    set((x) => {
      const y = seleccionarOferta(x, null)
      const credito = cat(o.categoria)?.credito
      return credito ? abrirConsulta(y, credito) : abrirAsistenteGeneral(y, { texto: `Quisiera información sobre ${o.nombre}.` }, SOCIO)
    })
  const abrir = (id) => hacer(seleccionarOferta, id)
  const c = categoria ? cat(categoria) : null
  const aliados = categoria ? ALIADOS.filter((a) => a.categoria === categoria) : ALIADOS
  const maxAhorro = Math.max(...ofertasDe(categoria).map(ahorro))
  const mensual = ofertasDe(categoria).every((o) => o.mensual)

  return (
    <div className="tienda min-h-screen bg-[#F3F5F8]" data-espacio-marketplace>
      <Cabecera q={q} setQ={setQ} categoria={categoria} favoritos={s.eco.favoritos.length} />

      <main className="mx-auto max-w-[1440px] px-4 pb-14 sm:px-8">
        {desde && (
          <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border border-[#DCE3EA] bg-white px-4 py-3" data-mk-desde={desde.id}>
            <span className="text-[14.5px] text-ink">
              Vienes de <strong>{desde.nombre}</strong>. Elige un producto con precio para socios y financia tu compra con la Cooperativa.
            </span>
            <a href={href('/portal', { producto: desde.id })} className="ml-auto inline-flex items-center gap-1.5 text-[14.5px] font-semibold text-tn hover:underline">
              <ArrowLeft size={15} aria-hidden /> Volver a {desde.nombre.toLowerCase()}
            </a>
          </div>
        )}

        {!q && (
          <section className="mt-5 grid gap-4 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]" aria-label="Destacados">
            {c ? (
              <div className="relative min-h-[260px] overflow-hidden rounded-2xl bg-tn-deep lg:col-span-2 lg:min-h-[300px]" data-mk-banner={c.id}>
                <Foto img={c.img} alt={c.nombre} grande prioridad className="absolute inset-0 h-full w-full opacity-90" />
                <div className="absolute inset-0 bg-gradient-to-r from-tn-deep via-tn-deep/80 to-transparent" aria-hidden />
                <div className="relative flex h-full max-w-[560px] flex-col justify-center p-7 text-white sm:p-10">
                  <p className="text-[14px] font-semibold text-ty">{c.nombre} · beneficios para socios</p>
                  <h1 className="mt-1 text-[32px] font-extrabold leading-tight !text-white sm:text-[40px]">Hasta {precio(maxAhorro, mensual)} de ahorro</h1>
                  <p className="mt-2 text-[16.5px] text-white/85">{aliados.map((a) => a.nombre).join(' · ')}</p>
                  {c.credito && (
                    <a href={href('/portal', { producto: c.credito })} className="mt-5 inline-flex h-11 w-fit items-center gap-2 rounded-lg bg-ty px-5 text-[15.5px] font-bold text-tn-deep hover:bg-[#ffc61a]">
                      Financiar con {producto(c.credito).nombre.toLowerCase()} <ArrowRight size={16} aria-hidden />
                    </a>
                  )}
                </div>
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:col-span-2 xl:grid-cols-4" data-mk-banners>
                {BANNERS.map((b) => (
                  <a key={b.categoria} href={href('/marketplace', { categoria: b.categoria })} className="group flex flex-col overflow-hidden rounded-xl border border-[#DCE3EA] bg-white p-4 transition-colors hover:border-tn/50" data-mk-banner-portada={b.categoria}>
                    <h2 className="min-h-[2.75em] text-[19px] font-extrabold leading-snug text-tn-deep">{b.titulo}</h2>
                    <span className="mt-3 block overflow-hidden rounded-lg bg-[#EEF2F6]">
                      <Foto img={b.img} alt={b.titulo} prioridad className="aspect-[4/3] w-full transition-transform duration-700 group-hover:scale-[1.04]" />
                    </span>
                    <span className="num mt-3 flex-1 text-[14px] text-muted">{resumenBanner(b.categoria)}</span>
                    <span className="mt-2 inline-flex items-center gap-1.5 text-[15px] font-semibold text-tn group-hover:underline">{b.accion} <ArrowRight size={15} aria-hidden /></span>
                  </a>
                ))}
              </div>
            )}
          </section>
        )}

        {!q && (
          <section className="mt-8" aria-label="Marcas aliadas">
            <h2 className="text-[19px] font-bold text-ink">Marcas y comercios aliados</h2>
            <ul className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
              {(categoria ? aliados : [...aliados].sort((x, y) => !!y.logo - !!x.logo)).map((a) => (
                <li key={a.id}>
                  <a href={href('/marketplace', { categoria: a.categoria })} title={`${a.nombre} · ${cat(a.categoria).nombre}`} className="flex h-[72px] flex-col items-center justify-center gap-1 rounded-xl border border-[#DCE3EA] bg-white px-3 text-center transition-colors hover:border-tn/50" data-aliado={a.id}>
                    <LogoAliado a={a} />
                    <span className="text-[12px] text-muted">{cat(a.categoria).nombre}</span>
                  </a>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section className="mt-9" aria-label="Ofertas para socios">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <h2 className="text-[24px] font-extrabold text-tn-deep">{q ? `Resultados para «${q.trim()}»` : c ? `${c.nombre} para socios` : 'Ofertas para socios'}</h2>
            {q && (
              <button type="button" onClick={() => setQ('')} className="inline-flex items-center gap-1 text-[14.5px] font-semibold text-tn hover:underline">
                <X size={15} aria-hidden /> Borrar búsqueda
              </button>
            )}
          </div>
          {lista.length ? (
            <div className="mt-4 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
              {lista.map((o) => <Tarjeta key={o.id} o={o} fav={s.eco.favoritos.includes(o.id)} onFav={fav} onAbrir={abrir} />)}
            </div>
          ) : (
            <div className="mt-4 rounded-xl border border-dashed border-[#CBD5DF] bg-white p-8 text-center">
              <p className="text-[17px] font-bold text-ink">Sin resultados para esa búsqueda</p>
              <p className="mt-1 text-[15px] text-muted">Prueba con «vehículo», «celular» o «salud».</p>
            </div>
          )}
        </section>

        {!categoria && !q && (
          <section className="mt-10" aria-label="Categorías">
            <h2 className="text-[19px] font-bold text-ink">Explora por categoría</h2>
            <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
              {CATEGORIAS.map((x) => {
                const I = ICONO[x.id]
                const n = ofertasDe(x.id).length
                return (
                  <li key={x.id}>
                    <a href={href('/marketplace', { categoria: x.id })} className="group flex items-center gap-3 rounded-xl border border-[#DCE3EA] bg-white p-3 transition-colors hover:border-tn/50">
                      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-lg bg-[#EEF2F6] text-tn transition-colors group-hover:bg-tn group-hover:text-white"><I size={20} strokeWidth={1.8} aria-hidden /></span>
                      <span className="min-w-0">
                        <span className="block text-[15.5px] font-semibold text-ink">{x.nombre}</span>
                        <span className="block text-[13px] text-muted">{n} {n === 1 ? 'oferta' : 'ofertas'}</span>
                      </span>
                    </a>
                  </li>
                )
              })}
            </ul>
          </section>
        )}

        <p className="mt-12 border-t border-[#DCE3EA] pt-4 text-[13px] text-muted">{AVISO_CONVENIOS}</p>
      </main>

      {abierta && OFERTAS.some((o) => o.id === abierta) && <Detalle o={OFERTAS.find((o) => o.id === abierta)} fav={s.eco.favoritos.includes(abierta)} onFav={fav} onClose={() => hacer(seleccionarOferta, null)} onAsistente={asistente} />}
      <ConsultaWhatsApp />
      <AsistenteFlotante socio={SOCIO} oculto={!!abierta} />
    </div>
  )
}

export const irAlMarketplace = (categoria, desde) => ir('/marketplace', { categoria, desde })
