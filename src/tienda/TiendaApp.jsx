import { useCallback, useEffect, useState } from 'react'
import { ArrowLeft, Maximize, Minimize, RotateCcw } from 'lucide-react'
import Logo from '../components/Logo.jsx'
import * as E from './estado/estado.js'
import { TiendaProvider, useTienda } from './estado/TiendaContext.jsx'
import { Btn, Dialogo, Segmento } from './ui/base.jsx'
import Catalogo from './ui/Catalogo.jsx'
import Movil from './ui/Movil.jsx'
import { descargarSimulacion } from './pdfs.js'
import CampanaDemo from './vistas/CampanaDemo.jsx'
import ConversacionDemo from './vistas/ConversacionDemo.jsx'
import OportunidadDemo from './vistas/OportunidadDemo.jsx'
import ResultadosDemo from './vistas/ResultadosDemo.jsx'

/** Cinco pestañas independientes: se abren en cualquier orden y comparten el mismo escenario. */
const PESTANAS = [
  { id: 'catalogo', nombre: 'Catálogo', vista: Catalogo },
  { id: 'campanas', nombre: 'Campañas', vista: CampanaDemo },
  { id: 'conversaciones', nombre: 'Conversaciones', vista: ConversacionDemo },
  { id: 'oportunidades', nombre: 'Oportunidades', vista: OportunidadDemo },
  { id: 'resultados', nombre: 'Resultados', vista: ResultadosDemo },
]
const AREAS = [
  { id: 'agentes', nombre: 'Agentes inteligentes' },
  { id: 'tienda', nombre: 'Tienda financiera' },
]

/** Consulta por WhatsApp desde una ficha del catálogo, en el mismo teléfono de la demostración. */
function Consulta() {
  const { s, set, hacer } = useTienda()
  const id = s.ui.consulta
  const conv = id && s.convs[id]
  if (!conv) return null
  const cerrar = () => set((x) => ({ ...x, ui: { ...x.ui, consulta: null } }))
  const ultimo = conv.mensajes.at(-1)
  return (
    <div className="fixed inset-0 z-[80] grid place-items-center bg-tn-deep/55 p-4" onMouseDown={(e) => e.target === e.currentTarget && cerrar()} role="dialog" aria-label="Consulta por WhatsApp">
      <div className="flex flex-col items-center gap-3">
        <Movil
          alto="min(640px, calc(100dvh - 90px))"
          mensajes={conv.mensajes}
          botones={ultimo?.de === 'agente' ? ultimo.botones ?? [] : []}
          interactivo
          onBoton={(b) => hacer(E.enviar, id, { boton: b.id, texto: b.texto })}
          onTexto={(texto) => hacer(E.enviar, id, { texto })}
          onDoc={() => conv.sim && descargarSimulacion(conv.sim)}
        />
        <Btn variante="oscuro" tam="sm" onClick={cerrar}>Cerrar</Btn>
      </div>
    </div>
  )
}

function Marco() {
  const { s, set, restablecer, aviso, onSalir } = useTienda()
  const [confirmar, setConfirmar] = useState(false)
  const [completa, setCompleta] = useState(!!document.fullscreenElement)
  const actual = PESTANAS.find((x) => x.id === s.ui.seccion) ?? PESTANAS[0]
  const Vista = actual.vista
  const oscuro = actual.id === 'resultados'

  useEffect(() => {
    document.title = 'Tienda financiera · Cooperativa Politécnica'
    return () => {
      document.title = 'COAC Politécnica · Agentes de IA'
    }
  }, [])
  useEffect(() => {
    const f = () => setCompleta(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', f)
    return () => document.removeEventListener('fullscreenchange', f)
  }, [])

  const irA = useCallback(
    (id) => {
      set((x) => E.ir(x, id, { asistente: null, envioId: null, oppId: null }))
      window.scrollTo({ top: 0 })
    },
    [set],
  )
  const pantallaCompleta = () => (document.fullscreenElement ? document.exitFullscreen?.() : document.documentElement.requestFullscreen?.().catch(() => {}))

  return (
    <div className={`tienda min-h-screen ${oscuro ? '!bg-[#080A0D]' : ''}`} data-tienda>
      <header className="sticky top-0 z-40 bg-tn-deep text-white">
        <div className="flex h-14 items-center gap-2 px-3 sm:gap-3 sm:px-5">
          <button type="button" onClick={() => onSalir()} aria-label="Volver a Agentes inteligentes" className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-white/85 hover:bg-white/10 2xl:hidden">
            <ArrowLeft size={18} aria-hidden />
          </button>
          <span className="hidden shrink-0 sm:block"><Logo /></span>
          <span className="shrink-0 sm:hidden"><Logo compact /></span>
          <Segmento oscuro className="ml-1 hidden 2xl:inline-flex" opciones={AREAS} valor="tienda" onChange={(v) => v === 'agentes' && onSalir()} />
          <nav aria-label="Secciones de la demostración" className="no-scrollbar ml-2 hidden h-full min-w-0 items-stretch gap-0.5 overflow-x-auto md:flex">
            {PESTANAS.map((x) => (
              <button key={x.id} type="button" onClick={() => irA(x.id)} aria-current={x.id === actual.id ? 'page' : undefined} data-seccion={x.id} className={`titulo shrink-0 border-b-[3px] px-3 pt-[3px] text-[15.5px] font-bold transition-colors ${x.id === actual.id ? 'border-ty text-white' : 'border-transparent text-white/65 hover:text-white'}`}>
                {x.nombre}
              </button>
            ))}
          </nav>
          <span className="ml-auto" />
          <button type="button" onClick={() => setConfirmar(true)} className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg px-2.5 text-[14px] font-semibold text-white/85 hover:bg-white/10" data-restablecer>
            <RotateCcw size={16} aria-hidden /> <span className="hidden lg:inline">Reiniciar demo</span>
          </button>
          <button type="button" onClick={pantallaCompleta} aria-label={completa ? 'Salir de pantalla completa' : 'Pantalla completa'} title={completa ? 'Salir de pantalla completa' : 'Pantalla completa'} className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-white/85 hover:bg-white/10" data-pantalla-completa>
            {completa ? <Minimize size={17} aria-hidden /> : <Maximize size={17} aria-hidden />}
          </button>
        </div>
        {/* En pantallas pequeñas las pestañas pasan a una segunda línea. */}
        <nav aria-label="Secciones de la demostración" className="no-scrollbar flex h-11 items-stretch gap-0.5 overflow-x-auto border-t border-white/10 px-2 md:hidden">
          {PESTANAS.map((x) => (
            <button key={x.id} type="button" onClick={() => irA(x.id)} aria-current={x.id === actual.id ? 'page' : undefined} className={`titulo shrink-0 border-b-[3px] px-3 text-[14.5px] font-bold ${x.id === actual.id ? 'border-ty text-white' : 'border-transparent text-white/65'}`}>
              {x.nombre}
            </button>
          ))}
        </nav>
      </header>

      <main>
        <Vista onIr={irA} />
      </main>

      <Consulta />

      {aviso && (
        <div role="status" className="tn-entra fixed bottom-6 left-1/2 z-[90] max-w-[92vw] -translate-x-1/2 rounded-lg bg-tn-deep px-4 py-3 text-[15px] font-medium text-white shadow-xl">
          {aviso}
        </div>
      )}
      {confirmar && (
        <Dialogo
          titulo="Reiniciar demostración"
          onClose={() => setConfirmar(false)}
          pie={
            <>
              <Btn variante="linea" onClick={() => setConfirmar(false)}>Cancelar</Btn>
              <Btn variante="peligro" icono={RotateCcw} onClick={() => { setConfirmar(false); restablecer() }} data-confirmar-restablecer>Reiniciar</Btn>
            </>
          }
        >
          <p className="text-[16px] leading-relaxed text-ink">La campaña, la conversación de Andrés y la solicitud vuelven al inicio. No afecta al área de Agentes inteligentes.</p>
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
