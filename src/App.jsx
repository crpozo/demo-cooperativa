import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { RotateCcw } from 'lucide-react'
import SettingsPanel from './components/SettingsPanel.jsx'
import { AgentProvider, useAgentShell } from './agent/AgentContext.jsx'
import { EXPERIENCIAS } from './data/experiencias.js'
import * as E from './tienda/estado/estado.js'
import { TiendaProvider, useTienda } from './tienda/estado/TiendaContext.jsx'
import { Btn, Dialogo } from './tienda/ui/base.jsx'
import { ControlesDemo, useAtajoSelector } from './ecosistema/AppSwitcher.jsx'
import AgentesHost, { rutaDeExperiencia } from './ecosistema/agentes/AgentesHost.jsx'
import CabeceraSitio from './ecosistema/CabeceraSitio.jsx'
import PortalApp from './ecosistema/portal/PortalApp.jsx'
import MarketplaceApp from './ecosistema/marketplace/MarketplaceApp.jsx'
import { GestionBarra, GestionMenu } from './ecosistema/gestion/GestionMarco.jsx'
import GestionPagina from './ecosistema/gestion/GestionPagina.jsx'
import { GerenciaCabecera, GerenciaVista } from './ecosistema/gerencia/Gerencia.jsx'
import { solicitudAndres } from './ecosistema/datos/solicitudes.js'
import { ESPACIOS, TIENDA, ir, rutaDeAgente, useRuta } from './ecosistema/rutas.js'

const TITULO = 'Ecosistema Digital Politécnica'

/**
 * App Shell del Ecosistema Digital Politécnica: proveedores de estado compartido, controles de la
 * demostración (los abre el selector de aplicaciones de cada encabezado) y los cuatro espacios (Portal financiero, Marketplace, Gestión interna, Gerencia).
 */
export default function App() {
  return (
    <AgentProvider>
      <TiendaProvider onSalir={(destino) => ir(destino?.tab ? rutaDeAgente(destino.tab, destino.sub) : '/gestion/solicitudes/analisis')}>
        <Ecosistema />
      </TiendaProvider>
    </AgentProvider>
  )
}

/**
 * La sección de la antigua Tienda (`s.ui.seccion`) sigue a la ruta, y las acciones internas que
 * cambian de sección (por ejemplo «Revisar la conversación») mueven la ruta. Fuera de esas vistas
 * la sección queda en null, para que cualquier acción posterior vuelva a navegar.
 */
function useSincronizarTienda(ruta) {
  const { s, set } = useTienda()
  const actual = useRef(ruta)
  actual.current = ruta
  useEffect(() => {
    const destino = ruta.tienda ?? null
    if (s.ui.seccion === destino) return
    if (!destino) set((x) => ({ ...x, ui: { ...x.ui, seccion: null } }))
    else set((x) => E.ir(x, destino, { asistente: null, envioId: null, oppId: null, productoId: x.ui.productoId }))
  }, [ruta.ruta]) // eslint-disable-line react-hooks/exhaustive-deps
  const previa = useRef(s.ui.seccion)
  useEffect(() => {
    const sec = s.ui.seccion
    if (sec === previa.current) return // montaje o doble ejecución de StrictMode
    previa.current = sec
    if (sec && TIENDA[sec] && actual.current.tienda !== sec) ir(TIENDA[sec])
  }, [s.ui.seccion])
}

function Ecosistema() {
  const ruta = useRuta()
  const { setGuiado, reducido } = useAgentShell()
  const { s, restablecer, aviso } = useTienda()
  const [presentando, setPresentando] = useState(false)
  const [ajustes, setAjustes] = useState(false)
  const [reiniciar, setReiniciar] = useState(false)
  const [menu, setMenu] = useState(false) // cajón de Gestión en móvil
  const [colapsado, setColapsado] = useState(false)
  useSincronizarTienda(ruta)
  useAtajoSelector()
  const controles = useMemo(() => ({ reiniciar: () => setReiniciar(true), ajustes: () => setAjustes(true) }), [])

  // Movimiento reducido: lo leen las hojas de estilo para quitar zoom, recorridos y trazos animados.
  useEffect(() => {
    document.documentElement.dataset.motion = reducido ? 'reducido' : 'completo'
  }, [reducido])
  useEffect(() => {
    document.title = `${ESPACIOS.find((e) => e.id === ruta.espacio).nombre} · ${TITULO}`
  }, [ruta.espacio])
  useEffect(() => {
    if (!window.location.hash) ir(ruta.ruta, null, { reemplazar: true })
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    setMenu(false)
  }, [ruta.ruta])
  // Cada página nueva empieza arriba (la ficha de producto y el marketplace cambian por parámetros).
  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [ruta.ruta, ruta.params.producto, ruta.params.categoria])

  const guiada = useCallback(() => {
    setGuiado(true)
    setPresentando(true)
    ir(rutaDeExperiencia(EXPERIENCIAS[0]))
  }, [setGuiado])
  const alternarMenu = () => (window.matchMedia('(min-width: 1024px)').matches ? setColapsado((c) => !c) : setMenu(true))

  const { espacio } = ruta
  const interno = espacio === 'gestion' || espacio === 'gerencia'
  const lateral = espacio === 'gestion' && !presentando ? (colapsado ? 'lg:pl-[64px]' : 'lg:pl-[232px]') : ''
  // Solo se anima el ancho al colapsar el menú, no al entrar a Gestión desde otro espacio.
  const espacioPrevio = useRef(espacio)
  const animar = espacioPrevio.current === espacio
  useEffect(() => {
    espacioPrevio.current = espacio
  }, [espacio])
  const pendientes = solicitudAndres(s).oficialAsignado ? 0 : 1

  return (
    <ControlesDemo.Provider value={controles}>
      {!(interno && presentando) && <CabeceraSitio ruta={ruta} />}
      {espacio === 'portal' && <PortalApp ruta={ruta} />}
      {espacio === 'marketplace' && <MarketplaceApp ruta={ruta} />}
      {espacio === 'gestion' && !presentando && <GestionMenu actual={ruta.seccion ?? 'inicio'} colapsado={colapsado} abierto={menu} onCerrar={() => setMenu(false)} pendientes={pendientes} />}

      {/* Gestión y Gerencia comparten este contenedor: así el motor de agentes nunca se desmonta. */}
      <div className={`${interno ? `eco-${espacio}` : 'hidden'} ${presentando ? 'min-h-dvh' : 'min-h-[calc(100dvh-68px)]'} ${animar ? 'transition-[padding] duration-200' : ''} ${lateral}`} data-espacio={espacio}>
        {espacio === 'gestion' && !presentando && <GestionBarra ruta={ruta} onMenu={alternarMenu} onPresentar={() => setPresentando(true)} />}
        {espacio === 'gerencia' && !presentando && <GerenciaCabecera ruta={ruta} />}
        {espacio === 'gestion' && <GestionPagina ruta={ruta} onGuiada={guiada} />}
        {espacio === 'gerencia' && !ruta.agente && <GerenciaVista ruta={ruta} />}
        <AgentesHost ruta={ruta} presentando={presentando} onPresentando={setPresentando} ajustesAbiertos={ajustes} />
      </div>

      <SettingsPanel open={ajustes} onClose={() => setAjustes(false)} />
      {aviso && (
        <div role="status" className="tienda tn-entra fixed bottom-6 left-1/2 z-[90] max-w-[92vw] -translate-x-1/2 rounded-lg !bg-tn-deep px-4 py-3 text-[15px] font-medium !text-white shadow-xl">
          {aviso}
        </div>
      )}
      {reiniciar && (
        <div className="tienda">
          <Dialogo
            titulo="Reiniciar demostración"
            onClose={() => setReiniciar(false)}
            pie={
              <>
                <Btn variante="linea" onClick={() => setReiniciar(false)}>Cancelar</Btn>
                <Btn variante="peligro" icono={RotateCcw} onClick={() => { setReiniciar(false); restablecer() }} data-confirmar-restablecer>Reiniciar</Btn>
              </>
            }
          >
            <p className="text-[16px] leading-relaxed text-ink">La campaña, la conversación de Andrés, su solicitud y los favoritos del Marketplace vuelven al inicio. Cada automatización conserva su propio botón para repetirse.</p>
          </Dialogo>
        </div>
      )}
    </ControlesDemo.Provider>
  )
}
