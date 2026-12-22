import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { inicial } from './estado.js'
import { VIVO_VISIBLE } from '../demo/vivo.js'

const CLAVE = 'coac.ecosistema.v6'
/** Estados de versiones anteriores de esta demo (con agencias y cifras antiguas): se descartan. */
const ANTERIORES = ['coac.tienda.v4', 'coac.ecosistema.v5']
const Ctx = createContext(null)

function cargar() {
  try {
    // Solo se borran las claves propias de versiones anteriores de esta demostración.
    ANTERIORES.forEach((k) => localStorage.removeItem(k))
    const s = JSON.parse(localStorage.getItem(CLAVE))
    // Al recargar, el chat del asistente empieza cerrado.
    if (s?.v === inicial().v && s.demo?.conv) {
      // Un navegador que quedó en «En vivo» vuelve a la conversación automática mientras ese modo esté oculto.
      const demo = !VIVO_VISIBLE && s.demo.ctrl?.modo === 'vivo' ? inicial().demo : s.demo
      return { ...s, demo, ui: { ...s.ui, consulta: null } }
    }
  } catch {
    /* sin estado guardado */
  }
  return inicial()
}

/**
 * Estado compartido de la Tienda financiera. Todas las pantallas leen y escriben aquí:
 * `hacer(fn, ...args)` aplica una transición pura de `estado.js`.
 * Se guarda en el navegador para repetir la demostración; «Reiniciar demo» vuelve al inicio.
 *
 * `reproduciendo` no se guarda: al volver a abrir la página la conversación espera al presentador.
 */
export function TiendaProvider({ children, onSalir }) {
  const [s, setS] = useState(cargar)
  const [recorrido, setRecorrido] = useState(null) // compatibilidad con las vistas avanzadas anteriores
  const [aviso, setAviso] = useState(null)
  const [reproduciendo, setReproduciendo] = useState(false)
  const [reinicios, setReinicios] = useState(0) // cambia en cada «Reiniciar demo»: las animaciones vuelven a empezar
  const reloj = useRef()

  useEffect(() => {
    const id = setTimeout(() => {
      try {
        localStorage.setItem(CLAVE, JSON.stringify(s))
      } catch {
        /* almacenamiento no disponible */
      }
    }, 300)
    return () => clearTimeout(id)
  }, [s])

  const hacer = useCallback((fn, ...args) => setS((x) => fn(x, ...args)), [])
  const avisar = useCallback((texto) => {
    setAviso(texto)
    clearTimeout(reloj.current)
    reloj.current = setTimeout(() => setAviso(null), 3200)
  }, [])
  const restablecer = useCallback(() => {
    setRecorrido(null)
    setReproduciendo(false)
    setS((x) => ({ ...inicial(), ui: { ...inicial().ui, seccion: x.ui.seccion } }))
    setReinicios((n) => n + 1)
    avisar('Demostración reiniciada.')
  }, [avisar])

  const valor = useMemo(
    () => ({ s, set: setS, hacer, restablecer, recorrido, setRecorrido, aviso, avisar, onSalir, reproduciendo, setReproduciendo, reinicios }),
    [s, hacer, restablecer, recorrido, aviso, avisar, onSalir, reproduciendo, reinicios],
  )
  return <Ctx.Provider value={valor}>{children}</Ctx.Provider>
}

export const useTienda = () => useContext(Ctx)
