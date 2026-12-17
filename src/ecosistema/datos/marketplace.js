/**
 * PoliMarket · datos simulados de la primera fase. Los convenios, precios y condiciones son
 * ficticios: sirven para mostrar la estructura del marketplace y no representan acuerdos
 * reales verificados con ninguna marca. Las marcas se muestran solo como texto.
 */
export const AVISO_CONVENIOS = 'Convenios, precios y condiciones simulados para la demostración. No representan acuerdos vigentes con las marcas mencionadas.'

export const CATEGORIAS = [
  { id: 'vehiculos', nombre: 'Vehículos', img: 'vehiculo', credito: 'cred-vehicular' },
  { id: 'tecnologia', nombre: 'Tecnología', img: 'laptop', credito: 'cred-pc' },
  { id: 'telefonia', nombre: 'Telefonía', img: 'celular', credito: null },
  { id: 'salud', nombre: 'Salud', img: 'salud', credito: null },
  { id: 'seguros', nombre: 'Seguros', img: 'asesor', credito: null },
  { id: 'hogar', nombre: 'Hogar', img: 'hogar-familia', credito: 'cred-consumo' },
  { id: 'educacion', nombre: 'Educación', img: 'escolar', credito: 'cred-consumo' },
  { id: 'viajes', nombre: 'Viajes', img: 'familia', credito: 'cred-consumo' },
]
export const categoria = (id) => CATEGORIAS.find((c) => c.id === id) ?? null

export const ALIADOS = [
  { id: 'kia', nombre: 'Kia', categoria: 'vehiculos' },
  { id: 'hyundai', nombre: 'Hyundai', categoria: 'vehiculos' },
  { id: 'mazda', nombre: 'Mazda', categoria: 'vehiculos' },
  { id: 'movistar', nombre: 'Movistar', categoria: 'telefonia' },
  { id: 'ecuadent', nombre: 'Ecuadent', categoria: 'salud' },
  { id: 'aseguradora-sur', nombre: 'Aseguradora del Sur', categoria: 'seguros' },
  { id: 'tecnologia', nombre: 'Comercio de tecnología', categoria: 'tecnologia', generico: true },
  { id: 'muebles', nombre: 'Mueblería aliada', categoria: 'hogar', generico: true },
  { id: 'idiomas', nombre: 'Academia de idiomas', categoria: 'educacion', generico: true },
  { id: 'viajes', nombre: 'Agencia de viajes', categoria: 'viajes', generico: true },
]
export const aliado = (id) => ALIADOS.find((a) => a.id === id)

/** `precio` es el precio comercial de referencia; `socio`, el precio con el convenio simulado. */
export const OFERTAS = [
  { id: 'MK-VEH-001', aliado: 'kia', categoria: 'vehiculos', nombre: 'SUV compacta 2026', precio: 24990, socio: 23490, img: 'vehiculo', condicion: 'Dos mantenimientos incluidos', destacado: 1 },
  { id: 'MK-VEH-002', aliado: 'hyundai', categoria: 'vehiculos', nombre: 'Furgón de carga liviano 2026', precio: 27990, socio: 26490, img: 'camion', condicion: 'Para negocios: matrícula del primer año incluida' },
  { id: 'MK-VEH-003', aliado: 'mazda', categoria: 'vehiculos', nombre: 'Hatchback 2026', precio: 21990, socio: 20790, img: 'auto-seguro', condicion: 'Kit de accesorios sin costo' },
  { id: 'MK-TEL-001', aliado: 'movistar', categoria: 'telefonia', nombre: 'Plan pospago 30 GB', precio: 25, socio: 19.9, mensual: true, img: 'celular', condicion: 'Atención en agencias de la Cooperativa', beneficio: 'ben-telefonia', destacado: 2 },
  { id: 'MK-TEC-001', aliado: 'tecnologia', categoria: 'tecnologia', nombre: 'Laptop de 14 pulgadas para estudio y trabajo', precio: 899, socio: 779, img: 'laptop', condicion: 'Garantía extendida a 2 años', destacado: 3 },
  { id: 'MK-SAL-001', aliado: 'ecuadent', categoria: 'salud', nombre: 'Limpieza y control odontológico', precio: 60, socio: 35, img: 'salud', condicion: 'Para el socio y su familia' },
  { id: 'MK-SEG-001', aliado: 'aseguradora-sur', categoria: 'seguros', nombre: 'Seguro vehicular anual', precio: 780, socio: 690, img: 'asesor', condicion: 'Pago en cuotas mensuales' },
  { id: 'MK-HOG-001', aliado: 'muebles', categoria: 'hogar', nombre: 'Juego de sala de tres piezas', precio: 1250, socio: 1090, img: 'hogar-familia', condicion: 'Entrega e instalación incluidas' },
  { id: 'MK-EDU-001', aliado: 'idiomas', categoria: 'educacion', nombre: 'Curso de inglés de seis meses', precio: 540, socio: 430, img: 'escolar', condicion: 'Modalidad presencial o en línea' },
  { id: 'MK-VIA-001', aliado: 'viajes', categoria: 'viajes', nombre: 'Paquete familiar de cuatro días', precio: 1180, socio: 1030, img: 'familia', condicion: 'Precio por persona en temporada baja' },
]
export const oferta = (id) => OFERTAS.find((o) => o.id === id)
export const ahorro = (o) => o.precio - o.socio
export const ofertasDe = (cat) => (cat ? OFERTAS.filter((o) => o.categoria === cat) : OFERTAS)

/**
 * Accesos desde el portal: cada producto financiero apunta a una categoría del marketplace.
 * El portal los usa para sus enlaces contextuales; el marketplace, para explicar desde dónde llegó el socio.
 */
export const DESDE_PORTAL = {
  'cred-vehicular': { categoria: 'vehiculos', texto: 'Explorar vehículos con beneficios exclusivos' },
  'cred-vehicular-productivo': { categoria: 'vehiculos', texto: 'Explorar vehículos con beneficios exclusivos' },
  'seg-vehicular': { categoria: 'seguros', texto: 'Comparar seguros con condiciones para socios' },
  'cred-consumo': { categoria: 'hogar', texto: 'Descubrir productos de comercios aliados' },
  'cred-pc': { categoria: 'tecnologia', texto: 'Ver tecnología con precio para socios' },
  'ben-telefonia': { categoria: 'telefonia', texto: 'Consultar beneficio en el Marketplace' },
  'ben-medicas': { categoria: 'salud', texto: 'Ver beneficios de salud en el Marketplace' },
}

const fmt = (n, dec) => n.toLocaleString('es-EC', { minimumFractionDigits: dec, maximumFractionDigits: dec })
export const precio = (n, mensual) => `$${fmt(n, Number.isInteger(n) ? 0 : 2)}${mensual ? ' al mes' : ''}`
