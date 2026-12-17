import { useEffect } from 'react'
import CampanaDemo from '../../tienda/vistas/CampanaDemo.jsx'
import ConversacionDemo from '../../tienda/vistas/ConversacionDemo.jsx'
import OportunidadDemo from '../../tienda/vistas/OportunidadDemo.jsx'
import ResultadosDemo from '../../tienda/vistas/ResultadosDemo.jsx'
import Oportunidades from '../../tienda/ui/Oportunidades.jsx'
import { SOCIO_DEMO, TIENDA, ir } from '../rutas.js'
import Automatizaciones from './Automatizaciones.jsx'
import Convenios from './Convenios.jsx'
import Inicio from './Inicio.jsx'
import Portafolio from './Portafolio.jsx'
import Solicitudes from './Solicitudes.jsx'
import { SECCIONES } from './menu.js'

const irTienda = (id) => ir(TIENDA[id] ?? '/gestion')
/** Las vistas de la antigua Tienda conservan su marco visual (`.tienda`) y su navegación interna. */
const T = ({ children }) => <div className="tienda min-h-[calc(100dvh-var(--chrome,56px))]">{children}</div>

/**
 * Página nativa de Gestión interna para la ruta actual. Las vistas de agentes no se dibujan aquí:
 * las muestra AgentesHost, que permanece montado.
 */
export default function GestionPagina({ ruta, onGuiada }) {
  const { seccion, vista } = ruta
  const existe = !seccion || SECCIONES.some((x) => x.id === seccion)
  useEffect(() => {
    if (!existe) ir('/gestion', null, { reemplazar: true })
  }, [existe])
  if (ruta.agente || !existe) return null

  switch (seccion) {
    case null:
    case 'inicio':
      return <Inicio />
    case 'socios':
      if (vista === SOCIO_DEMO) return <T><OportunidadDemo onIr={irTienda} /></T>
      return <T><Oportunidades titulo={null} /></T>
    case 'solicitudes':
      return <Solicitudes ruta={ruta} />
    case 'conversaciones':
      return <T><ConversacionDemo onIr={irTienda} /></T>
    case 'campanas':
      return <T><CampanaDemo onIr={irTienda} /></T>
    case 'portafolio':
      return <Portafolio />
    case 'convenios':
      return <Convenios />
    case 'automatizaciones':
      return <Automatizaciones onGuiada={onGuiada} />
    case 'resultados':
      return <T><ResultadosDemo onIr={irTienda} /></T>
    default:
      return null
  }
}
