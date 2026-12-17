/**
 * Datos institucionales de la Cooperativa de Ahorro y Crédito Politécnica que la demostración usa
 * como referencia. Solo las `REFERENCIAS_OFICIALES` provienen de documentos públicos de la
 * Cooperativa; todo lo demás (oficiales, metas, operaciones) es simulado.
 */

/** Oficina física publicada por la Cooperativa (coacpolitecnica.fin.ec/Contactanos). */
export const OFICINAS = [
  {
    id: 'matriz',
    nombre: 'Matriz Quito',
    ciudad: 'Quito',
    provincia: 'Pichincha',
    direccion: 'Av. Toledo N23-148 y Madrid, Edificio Coloma Román, planta baja',
  },
]
export const OFICINA = OFICINAS[0]
export const oficinaDe = (id) => OFICINAS.find((o) => o.id === id) ?? OFICINA
/** Con una sola oficina, la interfaz oculta filtros y comparaciones por oficina. */
export const VARIAS_OFICINAS = OFICINAS.length > 1

/**
 * Cifras publicadas por la Cooperativa. Se muestran solo como referencia histórica, nunca como
 * datos actuales de la demostración.
 */
export const REFERENCIAS_OFICIALES = {
  socios: {
    fuente: 'Indicadores de buen gobierno, corte al 31 de diciembre de 2025 (Inclusión Financiera.pdf)',
    url: 'https://www.coacpolitecnica.fin.ec/TransparencyAssets/Inclusi%C3%B3n%20Financiera.pdf',
    personasNaturales: { 2023: 4203, 2024: 4444, 2025: 4666 },
    personasJuridicas: { 2024: 4, 2025: 4 },
  },
  balance: {
    fuente: 'Estado de situación financiera al 31 de diciembre de 2025 (Balance General.pdf)',
    url: 'https://www.coacpolitecnica.fin.ec/TransparencyAssets/Balance%20General.pdf',
    corte: '2025-12-31',
    totalActivos: 33790443.7,
    carteraNeta: 17141680.86,
    obligacionesPublico: 27054356.65,
    patrimonio: 4944693.1,
  },
}

/** Fecha de corte del escenario simulado: cierre de la primera quincena de diciembre de 2026. */
export const CORTE = { iso: '2026-12-15', texto: '15 de diciembre de 2026', corto: '15 dic 2026' }

/**
 * Oficiales de cuenta: fuente única para toda la demostración. Todos trabajan en Matriz Quito.
 * `peso` reparte la meta y la actividad comercial simulada; `ritmo` es el desempeño relativo simulado
 * frente a esa meta (métrica objetiva de la demo, no una evaluación de personas reales).
 */
export const OFICIALES = [
  { id: 'OF-01', nombre: 'Paola Guerrero', iniciales: 'PG', oficina: 'matriz', peso: 0.25, ritmo: 1.06, desde: 2017 },
  { id: 'OF-02', nombre: 'Sofía Almeida', iniciales: 'SA', oficina: 'matriz', peso: 0.23, ritmo: 1.01, desde: 2015 },
  { id: 'OF-03', nombre: 'Diego Almeida', iniciales: 'DA', oficina: 'matriz', peso: 0.2, ritmo: 0.97, desde: 2020 },
  { id: 'OF-04', nombre: 'Verónica Jácome', iniciales: 'VJ', oficina: 'matriz', peso: 0.18, ritmo: 0.93, desde: 2019 },
  { id: 'OF-05', nombre: 'Luis Tipán', iniciales: 'LT', oficina: 'matriz', peso: 0.14, ritmo: 0.84, desde: 2023 },
]
export const oficial = (idONombre) => OFICIALES.find((o) => o.id === idONombre || o.nombre === idONombre) ?? null
