import { useEffect, useState } from 'react'
import { ArrowLeft, Building2, Play, RotateCcw, UserRound } from 'lucide-react'
import Logo from '../components/Logo.jsx'
import * as E from './estado/estado.js'
import { estadoEscena } from './estado/recorrido.js'
import { TiendaProvider, useTienda } from './estado/TiendaContext.jsx'
import { Btn, Dialogo, Segmento } from './ui/base.jsx'
import Campanas from './ui/Campanas.jsx'
import Catalogo from './ui/Catalogo.jsx'
import Conversaciones from './ui/Conversaciones.jsx'
import Oportunidades from './ui/Oportunidades.jsx'
import Recorrido, { NUEVO_RECORRIDO } from './ui/Recorrido.jsx'
import Resultados from './ui/Resultados.jsx'

const SECCIONES = [
  { id: 'catalogo', nombre: 'Catálogo', socio: true, vista: Catalogo },
  { id: 'campanas', nombre: 'Campañas', vista: Campanas },
  { id: 'conversaciones', nombre: 'Conversaciones', socio: true, vista: Conversaciones },
  { id: 'oportunidades', nombre: 'Oportunidades', vista: Oportunidades },
  { id: 'resultados', nombre: 'Resultados', vista: Resultados },
]
const VISTAS = [
  { id: 'socio', nombre: 'Vista del socio', icono: UserRound },
  { id: 'coop', nombre: 'Vista de la cooperativa', icono: Building2 },
]
const AREAS = [
  { id: 'agentes', nombre: 'Agentes inteligentes' },
  { id: 'tienda', nombre: 'Tienda financiera' },
]

function Marco() {
  const { s, set, restablecer, recorrido, setRecorrido, aviso, onSalir } = useTienda()
  const [confirmar, setConfirmar] = useState(false)
  const coop = s.ui.vista === 'coop'
  const visibles = SECCIONES.filter((x) => coop || x.socio)
  const actual = visibles.find((x) => x.id === s.ui.seccion) ?? visibles[0]
  const Vista = actual.vista

  // El socio nunca ve la gestión de campañas, el CRM ni los indicadores.
  useEffect(() => {
    if (!coop && !SECCIONES.find((x) => x.id === s.ui.seccion)?.socio) set((x) => E.ir(x, 'catalogo'))
  }, [coop, s.ui.seccion, set])
  useEffect(() => {
    document.title = 'Tienda financiera · Cooperativa Politécnica'
    return () => {
      document.title = 'COAC Politécnica · Agentes de IA'
    }
  }, [])

  const iniciar = () => {
    set(estadoEscena(0))
    setRecorrido(NUEVO_RECORRIDO)
    window.scrollTo({ top: 0 })
  }
  const cambiarVista = (v) => set((x) => ({ ...x, ui: { ...x.ui, vista: v } }))
  const irA = (id) => {
    set((x) => E.ir(x, id, { asistente: null, envioId: null, oppId: null }))
    window.scrollTo({ top: 0 })
  }

  return (
    <div className="tienda min-h-screen" style={{ '--tn-alto': recorrido ? '264px' : '200px', paddingBottom: recorrido ? 64 : 0 }} data-tienda data-vista={s.ui.vista}>
      <header className="sticky top-0 z-40 flex h-14 items-center gap-3 bg-tn-deep px-3 text-white sm:px-6">
        <button type="button" onClick={onSalir} aria-label="Volver a Agentes inteligentes" className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-white/85 hover:bg-white/10 xl:hidden">
          <ArrowLeft size={18} aria-hidden />
        </button>
        <span className="hidden sm:block"><Logo /></span>
        <span className="sm:hidden"><Logo compact /></span>
        <Segmento oscuro className="ml-2 hidden xl:inline-flex" opciones={AREAS} valor="tienda" onChange={(v) => v === 'agentes' && onSalir()} />
        <span className="titulo hidden truncate text-[16px] font-bold sm:block xl:hidden">Tienda financiera</span>
        <span className="ml-auto" />
        <Segmento oscuro className="hidden md:inline-flex" opciones={VISTAS} valor={s.ui.vista} onChange={cambiarVista} />
        <Segmento oscuro className="md:hidden" opciones={[{ id: 'socio', nombre: 'Socio' }, { id: 'coop', nombre: 'Cooperativa' }]} valor={s.ui.vista} onChange={cambiarVista} />
        {!recorrido && (
          <Btn variante="acento" tam="sm" icono={Play} onClick={iniciar} data-iniciar-recorrido className="hidden lg:inline-flex">
            Iniciar recorrido comercial
          </Btn>
        )}
        <button type="button" onClick={() => setConfirmar(true)} aria-label="Restablecer demostración" title="Restablecer demostración" data-restablecer className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-white/85 hover:bg-white/10">
          <RotateCcw size={17} aria-hidden />
        </button>
      </header>

      <nav aria-label="Secciones de la tienda" className="border-b border-[#DCE3EA] bg-white">
        <div className="no-scrollbar mx-auto flex max-w-[1720px] items-center gap-1 overflow-x-auto px-3 sm:px-6">
          {visibles.map((x) => (
            <button key={x.id} type="button" onClick={() => irA(x.id)} aria-current={x.id === actual.id ? 'page' : undefined} data-seccion={x.id} className={`titulo h-12 shrink-0 border-b-[3px] px-3 text-[16px] font-bold transition-colors ${x.id === actual.id ? 'border-ty text-tn-deep' : 'border-transparent text-muted hover:text-ink'}`}>
              {x.nombre}
            </button>
          ))}
          <span className="ml-auto hidden shrink-0 pl-4 text-[13.5px] text-muted lg:block">Demostración con datos simulados · {coop ? 'gestión interna de la Cooperativa' : 'así lo ve el socio'}</span>
          {!recorrido && (
            <Btn variante="acento" tam="sm" icono={Play} onClick={iniciar} className="ml-auto lg:hidden">
              Recorrido
            </Btn>
          )}
        </div>
      </nav>

      <main>
        <Vista />
      </main>

      <Recorrido />

      {aviso && (
        <div role="status" className={`tn-entra fixed left-1/2 z-[90] max-w-[92vw] -translate-x-1/2 rounded-lg bg-tn-deep px-4 py-3 text-[15px] font-medium text-white shadow-xl ${recorrido ? 'bottom-[84px]' : 'bottom-6'}`}>
          {aviso}
        </div>
      )}
      {confirmar && (
        <Dialogo
          titulo="Restablecer demostración"
          onClose={() => setConfirmar(false)}
          pie={
            <>
              <Btn variante="linea" onClick={() => setConfirmar(false)}>Cancelar</Btn>
              <Btn variante="peligro" icono={RotateCcw} onClick={() => { setConfirmar(false); restablecer() }} data-confirmar-restablecer>Restablecer</Btn>
            </>
          }
        >
          <p className="text-[16px] leading-relaxed text-ink">Se borran las campañas, conversaciones y cambios hechos en esta demostración, y la tienda vuelve a su estado inicial. No afecta al área de Agentes inteligentes.</p>
        </Dialogo>
      )}
    </div>
  )
}

export default function TiendaApp({ onSalir }) {
  return (
    <TiendaProvider onSalir={onSalir}>
      <Marco />
    </TiendaProvider>
  )
}
