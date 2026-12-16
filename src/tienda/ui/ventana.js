import { createContext, useContext } from 'react'

/**
 * Ventana donde se muestra la tienda. Fuera de la demostración es la ventana del navegador;
 * dentro de «Conversaciones» es el navegador simulado que maneja el agente, con su propio desplazamiento.
 */
export const Ventana = createContext(null)
export const useVentana = () => useContext(Ventana)
