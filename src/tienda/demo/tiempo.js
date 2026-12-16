import { useCallback, useEffect, useRef } from 'react'

export const CANCELADO = Symbol('cancelado')
const dormir = (ms) => new Promise((r) => setTimeout(r, ms))

/**
 * Secuencias animadas cancelables. `iniciar(fn)` ejecuta una coreografía asíncrona; cada
 * `esperar(ms)` respeta la pausa (se congela sin perder el punto) y la velocidad, y lanza
 * CANCELADO si la secuencia se canceló: al cambiar de pestaña, al repetir o al reiniciar.
 * Solo puede haber una secuencia viva por instancia: no se duplican temporizadores ni mensajes.
 */
export function useSecuencia({ pausado = false, rapido = false } = {}) {
  const token = useRef(0)
  const pausa = useRef(pausado)
  pausa.current = pausado
  const factor = useRef(1)
  factor.current = rapido ? 0.55 : 1

  const iniciar = useCallback((fn) => {
    const mio = ++token.current
    const vivo = () => token.current === mio
    const esperar = async (ms) => {
      let resta = ms
      for (;;) {
        await dormir(Math.min(Math.max(resta * factor.current, 0), 60))
        if (!vivo()) throw CANCELADO
        if (!pausa.current) resta -= 60 / factor.current
        if (resta <= 0) return
      }
    }
    Promise.resolve()
      .then(() => fn({ esperar, vivo }))
      .catch((e) => {
        if (e !== CANCELADO) console.error(e)
      })
    return mio
  }, [])
  const cancelar = useCallback(() => {
    token.current += 1
  }, [])
  useEffect(() => cancelar, [cancelar])
  return { iniciar, cancelar, factor, pausa }
}
