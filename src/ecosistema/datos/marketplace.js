/**
 * PoliMarket · datos simulados. Los convenios, precios y condiciones son ficticios: sirven para
 * mostrar el marketplace y no representan acuerdos reales con ninguna marca. Logos y fotos
 * provienen de Wikimedia Commons (ver docs/CREDITOS_IMAGENES.md).
 */
export const AVISO_CONVENIOS = 'Convenios, precios y condiciones simulados para la demostración. No representan acuerdos vigentes con las marcas mencionadas. Logos y fotos: Wikimedia Commons (dominio público y licencias CC BY, CC BY-SA y Arte Libre).'

/** `barra`: categorías destacadas en la barra superior; el resto aparece en «Explora por categoría». */
export const CATEGORIAS = [
  { id: 'vehiculos', nombre: 'Vehículos', img: 'mk/kia-sportage.jpg', credito: 'cred-vehicular', barra: true },
  { id: 'seguros', nombre: 'Seguros', img: 'mk/salud.jpg', credito: null, barra: true },
  { id: 'telefonia', nombre: 'Telefonía', img: 'celular', credito: null, barra: true },
  { id: 'educacion', nombre: 'Educación', img: 'escolar', credito: 'cred-consumo', barra: true },
  { id: 'viajes', nombre: 'Viajes', img: 'familia', credito: 'cred-consumo', barra: true },
  { id: 'joyeria', nombre: 'Joyería', img: 'mk/joyeria.jpg', credito: 'cred-consumo', barra: true },
  { id: 'tecnologia', nombre: 'Tecnología', img: 'mk/laptop.jpg', credito: 'cred-pc' },
  { id: 'salud', nombre: 'Salud', img: 'salud', credito: null },
  { id: 'hogar', nombre: 'Hogar', img: 'hogar-familia', credito: 'cred-consumo' },
]
export const categoria = (id) => CATEGORIAS.find((c) => c.id === id) ?? null

/** `logo`: archivo en public/tienda/marcas. Sin logo, se muestra el nombre como logotipo tipográfico. */
export const ALIADOS = [
  { id: 'kia', nombre: 'Kia', categoria: 'vehiculos', logo: 'marcas/kia.png' },
  { id: 'hyundai', nombre: 'Hyundai', categoria: 'vehiculos', logo: 'marcas/hyundai.png' },
  { id: 'mazda', nombre: 'Mazda', categoria: 'vehiculos', logo: 'marcas/mazda.png' },
  { id: 'tigo', nombre: 'Tigo', categoria: 'telefonia', logo: 'marcas/tigo.png' },
  { id: 'aseguradora-sur', nombre: 'Aseguradora del Sur', categoria: 'seguros' },
  { id: 'ecuadent', nombre: 'Ecuadent', categoria: 'salud' },
  { id: 'joyeria', nombre: 'Joyería aliada', categoria: 'joyeria', generico: true },
  { id: 'tecnologia', nombre: 'Comercio de tecnología', categoria: 'tecnologia', generico: true },
  { id: 'muebles', nombre: 'Mueblería aliada', categoria: 'hogar', generico: true },
  { id: 'idiomas', nombre: 'Academia de idiomas', categoria: 'educacion', generico: true },
  { id: 'viajes', nombre: 'Agencia de viajes', categoria: 'viajes', generico: true },
]
export const aliado = (id) => ALIADOS.find((a) => a.id === id)

/** `precio` es el precio comercial de referencia; `socio`, el precio con el convenio simulado. */
export const OFERTAS = [
  { id: 'MK-VEH-001', aliado: 'kia', categoria: 'vehiculos', nombre: 'Kia Sportage 2026', precio: 32990, socio: 30990, img: 'mk/kia-sportage.jpg', condicion: 'Dos mantenimientos incluidos', destacado: 1 },
  { id: 'MK-VEH-002', aliado: 'hyundai', categoria: 'vehiculos', nombre: 'Hyundai Tucson 2026', precio: 36490, socio: 34290, img: 'mk/hyundai-tucson.jpg', condicion: 'Matrícula del primer año incluida' },
  { id: 'MK-VEH-003', aliado: 'mazda', categoria: 'vehiculos', nombre: 'Mazda CX-30 2026', precio: 29990, socio: 28190, img: 'mk/mazda-cx30.jpg', condicion: 'Kit de accesorios sin costo' },
  { id: 'MK-SEG-002', aliado: 'aseguradora-sur', categoria: 'seguros', nombre: 'Seguro de salud familiar', precio: 95, socio: 79, mensual: true, img: 'mk/salud.jpg', condicion: 'Cobertura para el socio, cónyuge e hijos', destacado: 2 },
  { id: 'MK-SEG-001', aliado: 'aseguradora-sur', categoria: 'seguros', nombre: 'Seguro vehicular anual', precio: 780, socio: 690, img: 'auto-seguro', condicion: 'Pago en cuotas mensuales' },
  { id: 'MK-TEC-001', aliado: 'tecnologia', categoria: 'tecnologia', nombre: 'Laptop de 14 pulgadas para estudio y trabajo', precio: 899, socio: 779, img: 'mk/laptop.jpg', condicion: 'Garantía extendida a 2 años', destacado: 3 },
  { id: 'MK-JOY-001', aliado: 'joyeria', categoria: 'joyeria', nombre: 'Collar de diamantes en bruto', precio: 1450, socio: 1160, img: 'mk/joyeria.jpg', condicion: '20 % de descuento para socios', destacado: 4 },
  { id: 'MK-TEL-001', aliado: 'tigo', categoria: 'telefonia', nombre: 'Plan pospago 30 GB', precio: 25, socio: 19.9, mensual: true, img: 'celular', condicion: 'Atención en la oficina de la Cooperativa', beneficio: 'ben-telefonia' },
  { id: 'MK-SAL-001', aliado: 'ecuadent', categoria: 'salud', nombre: 'Limpieza y control odontológico', precio: 60, socio: 35, img: 'salud', condicion: 'Para el socio y su familia' },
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
  'cred-consumo': { categoria: 'tecnologia', texto: 'Descubrir productos de comercios aliados' },
  'cred-pc': { categoria: 'tecnologia', texto: 'Ver tecnología con precio para socios' },
  'ben-telefonia': { categoria: 'telefonia', texto: 'Consultar beneficio en el Marketplace' },
  'ben-medicas': { categoria: 'salud', texto: 'Ver beneficios de salud en el Marketplace' },
}

const fmt = (n, dec) => n.toLocaleString('es-EC', { minimumFractionDigits: dec, maximumFractionDigits: dec })
export const precio = (n, mensual) => `$${fmt(n, Number.isInteger(n) ? 0 : 2)}${mensual ? ' al mes' : ''}`
