import { ChevronRight, PanelLeft, Presentation, X } from 'lucide-react'
import Logo from '../../components/Logo.jsx'
import AppSwitcher, { IndicadorDemo } from '../AppSwitcher.jsx'
import { href } from '../rutas.js'
import { SECCIONES, nombreAutomatizacion, rutaSeccion, seccion } from './menu.js'

const GRUPOS = [null, ...new Set(SECCIONES.map((x) => x.grupo).filter(Boolean))]

/** Menú lateral de Gestión interna: compacto, colapsable en escritorio y cajón en móvil. */
export function GestionMenu({ actual, colapsado, abierto, onCerrar, pendientes }) {
  const slim = colapsado && !abierto
  return (
    <>
      {abierto && <div className="fixed inset-0 z-[65] bg-ink/30 lg:hidden" onClick={onCerrar} aria-hidden />}
      <aside
        className={`fixed bottom-0 left-0 top-0 z-[66] flex w-[264px] flex-col bg-brand-dark transition-[width,transform] duration-200 ease-out lg:z-[45] ${slim ? 'lg:w-[64px]' : 'lg:w-[232px]'} ${abierto ? 'translate-x-0 shadow-xl' : '-translate-x-full'} lg:translate-x-0 lg:shadow-none`}
        aria-label="Gestión interna"
        data-gestion-menu
      >
        {/* Encabezado del menú: selector de aplicaciones e identidad. Colapsado, queda solo el selector. */}
        <div className={`flex h-[52px] shrink-0 items-center gap-2 border-b border-white/10 ${slim ? 'justify-center px-1' : 'pl-2 pr-3'}`} data-gestion-identidad>
          <span className="hidden lg:block"><AppSwitcher tono="oscuro" /></span>
          {!slim && (
            <>
              <span className="ml-0.5 block origin-left scale-[0.8]"><Logo compact /></span>
              <span className="-ml-1 min-w-0 flex-1 leading-tight">
                <span className="block truncate text-[14.5px] font-semibold text-white">Gestión interna</span>
                <span className="block truncate text-[12px] text-white/50">COAC Politécnica</span>
              </span>
              <button type="button" onClick={onCerrar} aria-label="Cerrar menú" className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-white/70 hover:bg-white/10 lg:hidden">
                <X size={16} aria-hidden />
              </button>
            </>
          )}
        </div>
        <nav className="flex-1 overflow-y-auto px-2.5 py-3">
          {GRUPOS.map((g, i) => (
            <div key={g ?? 'inicio'} className={i ? (slim ? 'mt-2 border-t border-white/10 pt-2' : 'mt-4') : ''}>
              {g && !slim && <p className="px-2.5 pb-1.5 text-[11.5px] font-semibold uppercase tracking-[0.07em] text-white/45">{g}</p>}
              <ul className="space-y-0.5">
                {SECCIONES.filter((x) => (x.grupo ?? null) === g).map((x) => {
                  const on = x.id === actual
                  const n = x.id === 'solicitudes' ? pendientes : 0
                  return (
                    <li key={x.id}>
                      <a
                        href={href(rutaSeccion(x.id))}
                        onClick={onCerrar}
                        aria-current={on ? 'page' : undefined}
                        title={slim ? x.nombre : undefined}
                        data-gestion-seccion={x.id}
                        className={`relative flex h-10 items-center gap-2.5 rounded-lg text-[15px] transition-colors duration-150 ${slim ? 'justify-center' : 'px-2.5'} ${on ? 'bg-white/[0.12] font-semibold text-white shadow-[inset_3px_0_0_var(--brand-accent)]' : 'text-white/75 hover:bg-white/[0.07] hover:text-white'}`}
                      >
                        <x.icono size={17} strokeWidth={1.75} aria-hidden />
                        {!slim && <span className="flex-1 truncate">{x.nombre}</span>}
                        {n > 0 && !slim && <span className="num min-w-[20px] rounded-md bg-accent px-1.5 text-center text-[12px] font-bold leading-[20px] text-brand-dark" title={`${n} por revisar`}>{n}</span>}
                        {n > 0 && slim && <span className="absolute right-3 top-2 h-1.5 w-1.5 rounded-full bg-accent" />}
                      </a>
                    </li>
                  )
                })}
              </ul>
            </div>
          ))}
        </nav>
        <div className={`flex items-center gap-2.5 border-t border-white/10 py-3 ${slim ? 'justify-center px-1' : 'px-4'}`} title="Usuario de la demostración">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-white/15 text-[12.5px] font-bold text-white" aria-hidden>PG</span>
          {!slim && (
            <span className="min-w-0 leading-tight">
              <span className="block truncate text-[14px] font-semibold text-white">Paola Guerrero</span>
              <span className="block truncate text-[12.5px] text-white/55">Oficial de cuenta · Matriz Quito</span>
            </span>
          )}
        </div>
      </aside>
    </>
  )
}

/**
 * Barra de contexto de Gestión interna: título de la sección y sus vistas en una sola línea,
 * para no restar alto a los módulos. «Presentar» aparece solo en las demostraciones de agentes.
 */
export function GestionBarra({ ruta, onMenu, onPresentar }) {
  const sec = seccion(ruta.seccion)
  const subAuto = sec.id === 'automatizaciones' && ruta.vista ? nombreAutomatizacion(ruta.vista) : null
  const vistas = sec.vistas.length > 1 ? sec.vistas : []
  return (
    <div className="sticky top-0 z-40 flex h-[52px] items-center gap-2 border-b border-line bg-white px-2 sm:gap-3 sm:px-5" data-gestion-barra>
      <span className="lg:hidden"><AppSwitcher /></span>
      <button type="button" onClick={onMenu} aria-label="Mostrar u ocultar menú" className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-zinc-600 transition-colors hover:bg-subtle hover:text-ink">
        <PanelLeft size={18} strokeWidth={1.75} aria-hidden />
      </button>
      <span className="hidden h-5 w-px bg-zinc-200 sm:block" aria-hidden />
      {subAuto ? (
        <nav aria-label="Ubicación" className="flex min-w-0 items-center gap-1.5 text-[15px]">
          <a href={href('/gestion/automatizaciones')} className="hidden shrink-0 text-muted hover:text-ink sm:inline">Automatizaciones</a>
          <ChevronRight size={14} className="hidden shrink-0 text-zinc-400 sm:inline" aria-hidden />
          <span className="truncate font-semibold text-brand">{subAuto}</span>
        </nav>
      ) : (
        <h1 className={`shrink-0 text-[16px] font-semibold text-ink ${vistas.length ? 'hidden md:block' : ''}`}>{sec.nombre}</h1>
      )}
      {vistas.length > 0 && (
        <nav aria-label={`Vistas de ${sec.nombre}`} className="no-scrollbar -mb-px flex h-full min-w-0 items-stretch overflow-x-auto md:ml-3">
          {vistas.map((v) => {
            const on = (ruta.vista ?? null) === v.id
            return (
              <a key={v.id ?? 'principal'} href={href(rutaSeccion(sec.id, v.id))} aria-current={on ? 'page' : undefined} className={`flex shrink-0 items-center whitespace-nowrap border-b-2 px-3 text-[14.5px] font-medium transition-colors ${on ? 'border-brand text-brand' : 'border-transparent text-muted hover:text-ink'}`}>
                {v.nombre}
              </a>
            )
          })}
        </nav>
      )}
      <span className="ml-auto" />
      <IndicadorDemo className="hidden sm:inline-flex" />
      {ruta.agente && (
        <button type="button" onClick={onPresentar} className="inline-flex h-9 shrink-0 items-center gap-2 rounded-lg bg-brand px-3 text-[14.5px] font-medium text-white transition-colors hover:bg-brand-dark" data-presentar>
          <Presentation size={16} strokeWidth={1.75} aria-hidden />
          <span className="hidden sm:inline">Presentar</span>
        </button>
      )}
    </div>
  )
}
