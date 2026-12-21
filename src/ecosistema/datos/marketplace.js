/**
 * PoliMarket · datos simulados. Los convenios, precios y condiciones son ficticios: sirven para
 * mostrar el marketplace y no representan acuerdos reales con ninguna marca. Logos y fotos
 * provienen de Wikimedia Commons (ver docs/CREDITOS_IMAGENES.md).
 *
 * PoliMarket presenta convenios con terceros: no vende. La compra se hace con el aliado y la
 * Cooperativa ofrece el financiamiento con sus propios créditos (Portal financiero).
 */
export const AVISO_CONVENIOS = 'Convenios, precios y condiciones simulados para la demostración. No representan acuerdos vigentes con las marcas mencionadas. La compra se realiza con cada aliado; la Cooperativa solo ofrece el financiamiento. Logos y fotos: Wikimedia Commons (dominio público y licencias CC BY, CC BY-SA, CC0 y Arte Libre).'
export const VIGENCIA_CONVENIOS = '31 de marzo de 2027'

/** `barra`: categorías de la barra superior; el resto aparece en «Explora por categoría». */
export const CATEGORIAS = [
  { id: 'vehiculos', nombre: 'Vehículos', img: 'mk/kia-sportage.jpg', credito: 'cred-vehicular', barra: true, lema: 'Precio de socio en las marcas que más se venden en Ecuador' },
  { id: 'seguros', nombre: 'Seguros', img: 'mk/salud.jpg', credito: null, barra: true, lema: 'Salud, vida y vehículo con primas preferenciales' },
  { id: 'telefonia', nombre: 'Telefonía', img: 'celular', credito: null, barra: true, lema: 'Planes y equipos con tarifa para socios' },
  { id: 'educacion', nombre: 'Educación', img: 'escolar', credito: 'cred-consumo', barra: true, lema: 'Idiomas, preuniversitario y útiles con descuento' },
  { id: 'viajes', nombre: 'Viajes', img: 'familia', credito: 'cred-consumo', barra: true, lema: 'Paquetes nacionales para descansar en familia' },
  { id: 'joyeria', nombre: 'Joyería', img: 'mk/joyeria.jpg', credito: 'cred-consumo', barra: true, lema: 'Descuentos para ocasiones especiales' },
  { id: 'tecnologia', nombre: 'Tecnología', img: 'mk/laptop.jpg', credito: 'cred-pc', lema: 'Equipos para estudiar y trabajar' },
  { id: 'salud', nombre: 'Salud', img: 'salud', credito: null, lema: 'Atención odontológica y chequeos' },
  { id: 'hogar', nombre: 'Hogar', img: 'hogar-familia', credito: 'cred-consumo', lema: 'Muebles y equipamiento con entrega incluida' },
]
export const categoria = (id) => CATEGORIAS.find((c) => c.id === id) ?? null

/**
 * `logo`: archivo en public/tienda/marcas. `simbolo`: el logo es solo un símbolo y se acompaña del
 * nombre. Sin logo, se muestra el nombre como logotipo tipográfico.
 */
export const ALIADOS = [
  { id: 'kia', nombre: 'Kia', categoria: 'vehiculos', logo: 'marcas/kia.png' },
  { id: 'hyundai', nombre: 'Hyundai', categoria: 'vehiculos', logo: 'marcas/hyundai.png' },
  { id: 'toyota', nombre: 'Toyota', categoria: 'vehiculos', logo: 'marcas/toyota.png' },
  { id: 'chevrolet', nombre: 'Chevrolet', categoria: 'vehiculos', logo: 'marcas/chevrolet.png', simbolo: true },
  { id: 'mazda', nombre: 'Mazda', categoria: 'vehiculos', logo: 'marcas/mazda.png' },
  { id: 'suzuki', nombre: 'Suzuki', categoria: 'vehiculos', logo: 'marcas/suzuki.png' },
  { id: 'nissan', nombre: 'Nissan', categoria: 'vehiculos', logo: 'marcas/nissan.png' },
  { id: 'chery', nombre: 'Chery', categoria: 'vehiculos', logo: 'marcas/chery.png', simbolo: true },
  { id: 'tigo', nombre: 'Tigo', categoria: 'telefonia', logo: 'marcas/tigo.png' },
  { id: 'aseguradora-sur', nombre: 'Aseguradora del Sur', categoria: 'seguros' },
  { id: 'equinoccial', nombre: 'Seguros Equinoccial', categoria: 'seguros' },
  { id: 'ecuadent', nombre: 'Ecuadent', categoria: 'salud' },
  { id: 'joyeria', nombre: 'Joyería aliada', categoria: 'joyeria', generico: true },
  { id: 'tecnologia', nombre: 'Comercio de tecnología', categoria: 'tecnologia', generico: true },
  { id: 'muebles', nombre: 'Mueblería aliada', categoria: 'hogar', generico: true },
  { id: 'idiomas', nombre: 'Academia de idiomas', categoria: 'educacion', generico: true },
  { id: 'papeleria', nombre: 'Papelería aliada', categoria: 'educacion', generico: true },
  { id: 'viajes', nombre: 'Agencia de viajes', categoria: 'viajes', generico: true },
]
export const aliado = (id) => ALIADOS.find((a) => a.id === id)
export const MARCAS_VEHICULOS = ALIADOS.filter((a) => a.categoria === 'vehiculos')

const auto = (id, a, nombre, precio, socio, img, extra) => ({
  id,
  aliado: a,
  categoria: 'vehiculos',
  nombre,
  precio,
  socio,
  img,
  incluye: ['Precio preferencial para socios', 'Financiamiento con el crédito vehicular de la Cooperativa', ...extra.incluye],
  ...extra,
})

/**
 * `precio`: precio comercial de referencia; `socio`: precio con el convenio simulado.
 * `detalles`: ficha técnica o condiciones que se muestran en la página de la oferta.
 */
export const OFERTAS = [
  auto('MK-VEH-001', 'kia', 'Kia Sportage 2026', 32990, 30990, 'mk/kia-sportage.jpg', { destacado: 1, condicion: 'Dos mantenimientos incluidos', incluye: ['Dos mantenimientos preventivos sin costo'], detalles: [['Tipo', 'SUV mediano'], ['Motor', '2.0 L gasolina'], ['Transmisión', 'Automática de 6 velocidades'], ['Garantía', '5 años o 100.000 km']] }),
  auto('MK-VEH-002', 'hyundai', 'Hyundai Tucson 2026', 36490, 34290, 'mk/hyundai-tucson.jpg', { condicion: 'Matrícula del primer año incluida', incluye: ['Matrícula del primer año'], detalles: [['Tipo', 'SUV mediano'], ['Motor', '2.0 L gasolina'], ['Transmisión', 'Automática'], ['Garantía', '5 años o 100.000 km']] }),
  auto('MK-VEH-003', 'hyundai', 'Hyundai Creta 2026', 24990, 23490, 'mk/hyundai-creta.jpg', { destacado: 5, condicion: 'Kit de seguridad y alarma', incluye: ['Kit de seguridad y alarma instalada'], detalles: [['Tipo', 'SUV compacto'], ['Motor', '1.6 L gasolina'], ['Transmisión', 'Manual o automática'], ['Garantía', '5 años o 100.000 km']] }),
  auto('MK-VEH-004', 'toyota', 'Toyota Corolla Cross 2026', 34990, 33290, 'mk/toyota-corolla-cross.jpg', { destacado: 6, condicion: 'Tres mantenimientos incluidos', incluye: ['Tres mantenimientos preventivos'], detalles: [['Tipo', 'SUV compacto'], ['Motor', '1.8 L híbrido'], ['Transmisión', 'Automática CVT'], ['Garantía', '3 años o 100.000 km']] }),
  auto('MK-VEH-005', 'chevrolet', 'Chevrolet Onix 2026', 18990, 17790, 'mk/chevrolet-onix.jpg', { condicion: 'Primer mantenimiento y vidrios con película', incluye: ['Primer mantenimiento', 'Película de seguridad en vidrios'], detalles: [['Tipo', 'Sedán compacto'], ['Motor', '1.2 L gasolina'], ['Transmisión', 'Manual de 5 velocidades'], ['Garantía', '3 años o 100.000 km']] }),
  auto('MK-VEH-006', 'mazda', 'Mazda CX-30 2026', 29990, 28190, 'mk/mazda-cx30.jpg', { condicion: 'Kit de accesorios sin costo', incluye: ['Kit de accesorios originales'], detalles: [['Tipo', 'SUV compacto'], ['Motor', '2.0 L gasolina'], ['Transmisión', 'Automática de 6 velocidades'], ['Garantía', '3 años o 100.000 km']] }),
  auto('MK-VEH-007', 'suzuki', 'Suzuki Vitara 2026', 25990, 24490, 'mk/suzuki-vitara.jpg', { condicion: 'Dispositivo de rastreo por un año', incluye: ['Rastreo satelital por un año'], detalles: [['Tipo', 'SUV compacto'], ['Motor', '1.6 L gasolina'], ['Transmisión', 'Manual o automática'], ['Garantía', '3 años o 100.000 km']] }),
  auto('MK-VEH-008', 'nissan', 'Nissan Kicks 2026', 23990, 22690, 'mk/nissan-kicks.jpg', { condicion: 'Dos mantenimientos incluidos', incluye: ['Dos mantenimientos preventivos'], detalles: [['Tipo', 'SUV compacto'], ['Motor', '1.6 L gasolina'], ['Transmisión', 'Automática CVT'], ['Garantía', '3 años o 100.000 km']] }),
  auto('MK-VEH-009', 'chery', 'Chery Tiggo 7 Pro 2026', 27990, 25990, 'mk/chery-tiggo7.jpg', { condicion: 'Bono de $2.000 para socios', incluye: ['Bono directo de $2.000'], detalles: [['Tipo', 'SUV mediano'], ['Motor', '1.5 L turbo'], ['Transmisión', 'Automática CVT'], ['Garantía', '7 años o 150.000 km']] }),

  { id: 'MK-SEG-002', aliado: 'aseguradora-sur', categoria: 'seguros', nombre: 'Seguro de salud familiar', precio: 95, socio: 79, mensual: true, img: 'mk/salud.jpg', condicion: 'Cobertura para el socio, cónyuge e hijos', destacado: 2, incluye: ['Hospitalización y cirugía', 'Consultas ambulatorias', 'Maternidad tras el período de carencia', 'Red de clínicas en Quito y Guayaquil'], detalles: [['Asegurados', 'Socio, cónyuge e hijos hasta 24 años'], ['Monto máximo', '$30.000 por persona y año'], ['Deducible', '$100 anual'], ['Forma de pago', 'Débito mensual de la cuenta de ahorros']] },
  { id: 'MK-SEG-001', aliado: 'aseguradora-sur', categoria: 'seguros', nombre: 'Seguro vehicular todo riesgo', precio: 780, socio: 690, img: 'auto-seguro', condicion: 'Cotiza en línea y paga en 12 cuotas', cotizador: true, incluye: ['Daños propios y robo total o parcial', 'Responsabilidad civil', 'Asistencia en carretera las 24 horas', 'Vehículo de reemplazo'], detalles: [['Prima desde', '$690 al año para un vehículo de $20.000'], ['Deducible', '10 % del siniestro, mínimo $250'], ['Forma de pago', '12 cuotas sin intereses']] },
  { id: 'MK-SEG-003', aliado: 'equinoccial', categoria: 'seguros', nombre: 'Seguro de vida y accidentes', precio: 18, socio: 14, mensual: true, img: 'asesor', condicion: 'Sin exámenes médicos hasta los 60 años', incluye: ['Muerte por cualquier causa', 'Invalidez total y permanente', 'Gastos médicos por accidente'], detalles: [['Suma asegurada', '$20.000'], ['Edad de ingreso', '18 a 60 años'], ['Forma de pago', 'Débito mensual']] },

  { id: 'MK-TEL-001', aliado: 'tigo', categoria: 'telefonia', nombre: 'Plan pospago 30 GB', precio: 25, socio: 19.9, mensual: true, img: 'celular', condicion: 'Atención en la oficina de la Cooperativa', beneficio: 'ben-telefonia', incluye: ['30 GB de navegación', 'Llamadas y SMS ilimitados', 'Redes sociales sin consumo de datos'], detalles: [['Permanencia', 'Sin permanencia mínima'], ['Portabilidad', 'Conservas tu número']] },
  { id: 'MK-TEL-002', aliado: 'tigo', categoria: 'telefonia', nombre: 'Plan familiar de cuatro líneas', precio: 72, socio: 56, mensual: true, img: 'familia', condicion: 'Datos compartidos entre las cuatro líneas', incluye: ['80 GB compartidos', 'Llamadas ilimitadas entre las líneas', 'Control parental'], detalles: [['Líneas', '4'], ['Permanencia', '12 meses']] },
  { id: 'MK-TEL-003', aliado: 'tigo', categoria: 'telefonia', nombre: 'Smartphone de gama media con plan', precio: 389, socio: 319, img: 'celular', condicion: 'Equipo en 12 cuotas con el plan pospago', incluye: ['Pantalla de 6,6 pulgadas', '128 GB de almacenamiento', 'Plan pospago de 30 GB'], detalles: [['Garantía', '1 año'], ['Pago', '12 cuotas en la factura']] },

  { id: 'MK-EDU-001', aliado: 'idiomas', categoria: 'educacion', nombre: 'Curso de inglés de seis meses', precio: 540, socio: 430, img: 'escolar', condicion: 'Modalidad presencial o en línea', destacado: 7, incluye: ['Prueba de nivel sin costo', 'Material digital', 'Certificado al aprobar'], detalles: [['Duración', '6 meses'], ['Horarios', 'Entre semana o sábados']] },
  { id: 'MK-EDU-002', aliado: 'idiomas', categoria: 'educacion', nombre: 'Curso preuniversitario intensivo', precio: 420, socio: 350, img: 'ejecutivo', condicion: 'Para ingreso a universidades públicas', incluye: ['Simulacros de examen', 'Tutorías personalizadas'], detalles: [['Duración', '12 semanas']] },
  { id: 'MK-EDU-003', aliado: 'papeleria', categoria: 'educacion', nombre: 'Kit escolar completo', precio: 120, socio: 96, img: 'papeleria', condicion: '20 % de descuento en temporada escolar', incluye: ['Útiles según la lista del colegio', 'Entrega a domicilio en Quito'], detalles: [['Temporada', 'Régimen Sierra']] },

  { id: 'MK-VIA-001', aliado: 'viajes', categoria: 'viajes', nombre: 'Paquete familiar en la Costa, cuatro días', precio: 1180, socio: 1030, img: 'familia', condicion: 'Precio por persona en temporada baja', incluye: ['Hotel con desayuno', 'Traslados desde Quito', 'Seguro de viaje'], detalles: [['Duración', '4 días y 3 noches'], ['Destinos', 'Salinas, Manta o Puerto López']] },
  { id: 'MK-VIA-002', aliado: 'viajes', categoria: 'viajes', nombre: 'Galápagos, cinco días', precio: 1890, socio: 1650, img: 'jubilacion', condicion: 'Incluye vuelos desde Quito', destacado: 8, incluye: ['Vuelos ida y vuelta', 'Hotel en Santa Cruz', 'Tours guiados'], detalles: [['Duración', '5 días y 4 noches'], ['Precio', 'Por persona en habitación doble']] },

  { id: 'MK-JOY-001', aliado: 'joyeria', categoria: 'joyeria', nombre: 'Collar de diamantes en bruto', precio: 1450, socio: 1160, img: 'mk/joyeria.jpg', condicion: '20 % de descuento para socios', destacado: 4, incluye: ['Certificado de autenticidad', 'Estuche de regalo', 'Grabado sin costo'], detalles: [['Material', 'Oro blanco de 18 quilates'], ['Garantía', 'De por vida en el engaste']] },

  { id: 'MK-TEC-001', aliado: 'tecnologia', categoria: 'tecnologia', nombre: 'Laptop de 14 pulgadas para estudio y trabajo', precio: 899, socio: 779, img: 'mk/laptop.jpg', condicion: 'Garantía extendida a 2 años', destacado: 3, incluye: ['Garantía extendida a 2 años', 'Antivirus por un año'], detalles: [['Procesador', 'Intel Core i5 o equivalente'], ['Memoria', '16 GB'], ['Almacenamiento', '512 GB SSD']] },
  { id: 'MK-SAL-001', aliado: 'ecuadent', categoria: 'salud', nombre: 'Limpieza y control odontológico', precio: 60, socio: 35, img: 'salud', condicion: 'Para el socio y su familia', incluye: ['Profilaxis', 'Control y diagnóstico'], detalles: [['Ciudades', 'Quito']] },
  { id: 'MK-HOG-001', aliado: 'muebles', categoria: 'hogar', nombre: 'Juego de sala de tres piezas', precio: 1250, socio: 1090, img: 'hogar-familia', condicion: 'Entrega e instalación incluidas', incluye: ['Entrega e instalación', 'Garantía de 2 años'], detalles: [['Material', 'Tela antimanchas']] },
]
export const oferta = (id) => OFERTAS.find((o) => o.id === id)
export const ahorro = (o) => o.precio - o.socio
export const descuento = (o) => Math.round((ahorro(o) / o.precio) * 100)
export const ofertasDe = (cat) => (cat ? OFERTAS.filter((o) => o.categoria === cat) : OFERTAS)
export const destacadas = () => OFERTAS.filter((o) => o.destacado).sort((a, b) => a.destacado - b.destacado)

/**
 * Cotizador ilustrativo del seguro vehicular: tasa anual sobre el valor del vehículo según uso y
 * antigüedad, con el descuento del convenio de cada aseguradora. No es una cotización real.
 */
export const ASEGURADORAS_VEHICULO = [
  { id: 'aseguradora-sur', nombre: 'Aseguradora del Sur', descuento: 0.12, deducible: '10 % del siniestro, mínimo $250', extra: 'Vehículo de reemplazo por 10 días' },
  { id: 'equinoccial', nombre: 'Seguros Equinoccial', descuento: 0.08, deducible: '10 % del siniestro, mínimo $300', extra: 'Asistencia legal en accidentes' },
]
export function cotizarSeguroVehicular({ valor, anio, uso }) {
  if (!(valor >= 5000)) return []
  const antig = Math.max(0, 2026 - anio)
  const tasa = (uso === 'trabajo' ? 0.046 : 0.039) + Math.min(antig, 8) * 0.0015
  return ASEGURADORAS_VEHICULO.map((a) => {
    const comercial = Math.max(450, valor * tasa)
    const anual = Math.round(comercial * (1 - a.descuento))
    return { ...a, comercial: Math.round(comercial), anual, mensual: Math.round((anual / 12) * 100) / 100 }
  }).sort((x, y) => x.anual - y.anual)
}

/**
 * Accesos desde el portal: cada producto financiero apunta a una categoría del marketplace.
 * El portal los usa para sus enlaces contextuales; el marketplace, para explicar desde dónde llegó el socio.
 */
export const DESDE_PORTAL = {
  'cred-vehicular': { categoria: 'vehiculos', texto: 'Explorar vehículos con beneficios exclusivos' },
  'cred-vehicular-productivo': { categoria: 'vehiculos', texto: 'Explorar vehículos con beneficios exclusivos' },
  'seg-vehicular': { categoria: 'seguros', texto: 'Cotizar el seguro vehicular con condiciones para socios' },
  'cred-consumo': { categoria: 'tecnologia', texto: 'Descubrir productos de comercios aliados' },
  'cred-pc': { categoria: 'tecnologia', texto: 'Ver tecnología con precio para socios' },
  'ben-telefonia': { categoria: 'telefonia', texto: 'Consultar beneficio en el Marketplace' },
  'ben-medicas': { categoria: 'salud', texto: 'Ver beneficios de salud en el Marketplace' },
}

const fmt = (n, dec) => n.toLocaleString('es-EC', { minimumFractionDigits: dec, maximumFractionDigits: dec })
export const precio = (n, mensual) => `$${fmt(n, Number.isInteger(n) ? 0 : 2)}${mensual ? ' al mes' : ''}`
