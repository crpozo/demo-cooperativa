import { useCallback } from 'react'
import { ChevronDown, FileText } from 'lucide-react'
import Logo from '../../components/Logo.jsx'
import AppSwitcher, { IndicadorDemo } from '../AppSwitcher.jsx'
import { CORTE } from '../datos/institucion.js'
import { PERIODOS } from '../datos/modelo.js'
import { href, ir } from '../rutas.js'
import Cartera from './Cartera.jsx'
import Comercial from './Comercial.jsx'
import Informe from './Informe.jsx'
import PoliMarketGerencia from './PoliMarketGerencia.jsx'
import Resumen from './Resumen.jsx'

export const VISTAS = [
  { id: null, nombre: 'Resumen ejecutivo' },
  { id: 'cartera', nombre: 'Cartera y riesgos' },
  { id: 'comercial', nombre: 'Gestión comercial' },
  { id: 'polimarket', nombre: 'PoliMarket' },
  { id: 'asistente', nombre: 'Asistente IA' },
]
const CLAVE = 'eco.gerencia.periodo'

/**
 * Periodo elegido: vive en la URL (`?periodo=`) y se recuerda en la sesión, así se conserva al
 * cambiar de vista, al entrar al asistente y al volver desde otra aplicación.
 */
export function periodoDe(ruta) {
  const p = ruta.params.periodo
  if (PERIODOS.some((x) => x.id === p)) {
    try {
      sessionStorage.setItem(CLAVE, p)
    } catch {
      /* sin almacenamiento */
    }
    return p
  }
  try {
    const g = sessionStorage.getItem(CLAVE)
    if (PERIODOS.some((x) => x.id === g)) return g
  } catch {
    /* sin almacenamiento */
  }
  return 'quincena'
}
const rutaVista = (id) => (id ? `/gerencia/${id}` : '/gerencia')

/** Lleva al asistente con el contexto de la consulta (periodo, tema, producto, oficial). */
export const useIrAsistente = (periodoId) => useCallback((ctx = {}) => ir('/gerencia/asistente', { periodo: periodoId, ...ctx, t: Date.now() % 100000 }), [periodoId])

/** Encabezado único de Gerencia: selector de aplicaciones, vistas, periodo, corte e informe. */
export function GerenciaCabecera({ ruta }) {
  const periodo = periodoDe(ruta)
  const herramienta = ruta.seccion === 'impacto'
  const cambiar = (id) => ir(ruta.ruta, { ...ruta.params, periodo: id, t: undefined }, { reemplazar: true })
  return (
    <div className="sticky top-0 z-40 border-b border-line bg-white" data-gerencia-cabecera data-no-imprimir>
      <div className="mx-auto flex h-14 max-w-[1680px] items-center gap-2 px-2 sm:gap-3 sm:px-4">
        <AppSwitcher />
        <span className="h-6 w-px shrink-0 bg-line" aria-hidden />
        <a href={href('/gerencia', { periodo })} className="flex shrink-0 items-center gap-2 pl-1 pr-1" aria-label="Gerencia · resumen ejecutivo">
          <span className="grid h-8 w-8 place-items-center rounded-md bg-brand-dark"><span className="block origin-center scale-[0.72]"><Logo compact /></span></span>
          <span className="hidden text-[16px] font-semibold text-ink sm:inline 2xl:inline">Gerencia</span>
        </a>
        {herramienta ? (
          <p className="ml-2 truncate text-[14.5px] text-muted">Herramientas de demostración · <span className="font-medium text-ink">Impacto estimado</span></p>
        ) : (
          <nav aria-label="Vistas de gerencia" className="no-scrollbar -mb-px ml-1 hidden h-full shrink-0 items-stretch xl:flex">
            {VISTAS.map((v) => <Vista key={v.nombre} v={v} ruta={ruta} periodo={periodo} />)}
          </nav>
        )}
        <span className="ml-auto" />
        {!herramienta && (
          <>
            <span className="hidden whitespace-nowrap text-[12.5px] text-muted min-[1840px]:inline" title="Fecha de corte de los datos simulados">Corte {CORTE.corto}</span>
            <label className="relative hidden shrink-0 sm:block min-[1680px]:hidden">
              <span className="sr-only">Periodo de análisis</span>
              <select value={periodo} onChange={(e) => cambiar(e.target.value)} className="h-9 appearance-none rounded-md border border-line bg-white pl-3 pr-8 text-[14px] font-medium text-ink hover:border-[#C3CDD7]" data-periodo-select>
                {PERIODOS.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
              </select>
              <ChevronDown size={15} className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-muted" aria-hidden />
            </label>
            <div role="radiogroup" aria-label="Periodo de análisis" className="hidden shrink-0 rounded-md bg-subtle p-0.5 min-[1680px]:inline-flex" data-periodo>
              {PERIODOS.map((p) => {
                const on = p.id === periodo
                return (
                  <button key={p.id} type="button" role="radio" aria-checked={on} onClick={() => cambiar(p.id)} className={`h-8 whitespace-nowrap rounded px-3 text-[13.5px] font-medium transition-colors ${on ? 'bg-white text-ink shadow-sm' : 'text-muted hover:text-ink'}`}>
                    {p.nombre}
                  </button>
                )
              })}
            </div>
            <a href={href('/gerencia/informe', { periodo })} className="inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md bg-brand px-3 text-[14px] font-semibold text-white transition-colors hover:bg-brand-dark" data-generar-informe>
              <FileText size={15} aria-hidden /> <span className="hidden md:inline xl:hidden min-[1680px]:inline">Generar informe</span><span className="hidden xl:inline min-[1680px]:hidden">Informe</span>
            </a>
          </>
        )}
        <IndicadorDemo className="hidden lg:inline-flex" />
      </div>
      {!herramienta && (
        <>
          <nav aria-label="Vistas de gerencia" className="no-scrollbar flex h-11 items-stretch overflow-x-auto border-t border-line px-2 xl:hidden">
            {VISTAS.map((v) => <Vista key={v.nombre} v={v} ruta={ruta} periodo={periodo} />)}
          </nav>
          <div role="radiogroup" aria-label="Periodo de análisis" className="flex gap-1 border-t border-line px-3 py-1.5 sm:hidden">
            {PERIODOS.map((p) => {
              const on = p.id === periodo
              return (
                <button key={p.id} type="button" role="radio" aria-checked={on} onClick={() => cambiar(p.id)} className={`h-8 flex-1 rounded-md text-[13.5px] font-medium ${on ? 'bg-subtle text-ink' : 'text-muted'}`}>
                  {p.nombre}
                </button>
              )
            })}
          </div>
        </>
      )}
    </div>
  )
}

function Vista({ v, ruta, periodo }) {
  const on = (ruta.seccion ?? null) === v.id
  return (
    <a href={href(rutaVista(v.id), { periodo })} aria-current={on ? 'page' : undefined} className={`flex shrink-0 items-center whitespace-nowrap border-b-2 px-3 text-[14.5px] font-medium transition-colors ${on ? 'border-brand text-brand' : 'border-transparent text-muted hover:text-ink'}`} data-vista-tab={v.id ?? 'resumen'}>
      {v.nombre}
    </a>
  )
}

/** Vista de Gerencia para la ruta actual (el asistente y el impacto los dibuja AgentesHost). */
export function GerenciaVista({ ruta }) {
  const periodo = periodoDe(ruta)
  const irAsistente = useIrAsistente(periodo)
  const props = { periodoId: periodo, ruta, irAsistente }
  if (ruta.seccion === 'cartera') return <Cartera {...props} />
  if (ruta.seccion === 'comercial') return <Comercial {...props} />
  if (ruta.seccion === 'polimarket') return <PoliMarketGerencia {...props} />
  if (ruta.seccion === 'informe') return <Informe {...props} />
  return <Resumen {...props} />
}
