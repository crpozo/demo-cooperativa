import { AHORROS, AYUDAS, BACK_TO_BACK_MARGEN, CREDITO_GENERAL_WEB, DESGRAVAMEN_POR_MIL, DPF, PLAN_VITAL, TASAS_CREDITO, TASA_OTROS_AHORROS, VIGENCIA, VISTA } from './tasas.js'

/**
 * Catálogo central de la Tienda financiera. Cada producto tiene un identificador estable y
 * toma sus cifras de `tasas.js`. Lo que la Cooperativa no publica se deja en blanco:
 * la interfaz muestra entonces «Consulte las condiciones con un asesor».
 */
export const CONSULTE = 'Consulte las condiciones con un asesor.'

export const CATEGORIAS = [
  { id: 'creditos', nombre: 'Créditos', singular: 'Crédito' },
  { id: 'ahorros', nombre: 'Ahorros', singular: 'Ahorro' },
  { id: 'inversiones', nombre: 'Inversiones', singular: 'Inversión' },
  { id: 'seguros', nombre: 'Seguros', singular: 'Seguro y protección' },
  { id: 'beneficios', nombre: 'Beneficios', singular: 'Beneficio para socios' },
  { id: 'digitales', nombre: 'Servicios digitales', singular: 'Servicio digital' },
]

/** Objetivos financieros: así busca un socio, sin saber el nombre bancario del producto. */
export const OBJETIVOS = [
  { id: 'vehiculo', nombre: 'Comprar un vehículo', claves: 'carro auto vehiculo camioneta moto kia transporte movilidad' },
  { id: 'vivienda', nombre: 'Comprar o mejorar la vivienda', claves: 'casa departamento vivienda terreno hogar inmueble hipoteca remodelar construir' },
  { id: 'negocio', nombre: 'Impulsar un negocio', claves: 'negocio emprendimiento local tienda panaderia taller capital maquinaria horno pyme microempresa' },
  { id: 'dia', nombre: 'Resolver una necesidad', claves: 'gastos imprevisto urgencia viaje deudas estudios compras' },
  { id: 'estudios', nombre: 'Estudiar y equiparse', claves: 'computadora laptop pc universidad colegio escuela estudios utiles' },
  { id: 'ahorrar', nombre: 'Ahorrar para una meta', claves: 'ahorrar ahorro ahorros plata guardar meta alcancia' },
  { id: 'invertir', nombre: 'Hacer crecer el dinero', claves: 'invertir inversion poliza rendimiento intereses ganar plazo fijo dpf' },
  { id: 'proteger', nombre: 'Proteger a la familia', claves: 'seguro asegurar proteccion cobertura familia' },
  { id: 'sostenible', nombre: 'Vivir de forma sostenible', claves: 'ecologico solar paneles verde sostenible ambiente electrico' },
  { id: 'gestionar', nombre: 'Gestionar la cuenta', claves: 'saldo transferir pagar app celular internet en linea' },
]

const fuente = { vigencia: VIGENCIA.periodo, fuente: VIGENCIA.documento, url: VIGENCIA.url }
const web = { fuente: 'Sitio web de la Cooperativa Politécnica', url: VIGENCIA.sitio }
const p2 = (n) => `${n.toFixed(2).replace('.', ',')}%`
const d = (n) => `$${Number.isInteger(n) ? n : n.toFixed(2).replace('.', ',')}`

/* ───────── Créditos (13 modalidades) ───────── */
const BENEF_CREDITO = ['Tasa fija durante todo el plazo', 'Flexibilidad en monto y plazo', 'Amortización francesa o alemana']
const credito = (id, clave, nombre, o) => {
  const t = TASAS_CREDITO[clave]
  return {
    id,
    nombre,
    categoria: 'creditos',
    tipo: 'propio',
    tasa: t.nominal,
    tasaTexto: `${p2(t.nominal)} nominal anual`,
    condiciones: [
      ['Tasa nominal anual', p2(t.nominal)],
      ['Tasa efectiva anual', p2(t.efectiva)],
      ['Tipo de tasa', 'Fija'],
    ],
    beneficios: BENEF_CREDITO,
    sim: 'credito',
    flujo: 'credito',
    disponibilidad: 'comercial',
    asesor: true,
    nota: CREDITO_GENERAL_WEB,
    ...fuente,
    ...o,
  }
}

const CREDITOS = [
  credito('cred-vehicular', 'vehicular', 'Crédito vehicular', {
    familia: 'Vehículos',
    img: 'vehiculo',
    desc: 'Financia tu próximo vehículo con cuotas fijas.',
    util: 'Sirve para comprar un vehículo de uso personal o familiar. El vehículo queda en prenda como garantía (crédito vehicular prendario).',
    objetivos: ['vehiculo'],
    claves: 'prendario',
    activo: 'vehículo',
    plazos: [36, 48, 60],
    ejemplo: { precio: 20000, entrada: 5000, meses: 60 },
    relacionados: ['seg-vehicular', 'cred-vehicular-productivo', 'seg-desgravamen'],
    cruzada: 'seg-vehicular',
    destacado: 1,
  }),
  credito('cred-inmobiliario', 'inmobiliario', 'Crédito inmobiliario', {
    familia: 'Vivienda',
    img: 'vivienda',
    desc: 'Da el paso hacia tu casa o departamento.',
    util: 'Sirve para financiar la compra de una vivienda. Es la tasa referencial más baja de la oferta de crédito de la Cooperativa.',
    objetivos: ['vivienda'],
    claves: 'hipotecario',
    activo: 'inmueble',
    plazos: [120, 180, 240],
    ejemplo: { precio: 95000, entrada: 25000, meses: 180 },
    relacionados: ['seg-hogar', 'seg-incendios', 'seg-desgravamen'],
    cruzada: 'seg-hogar',
    destacado: 2,
  }),
  credito('cred-consumo', 'consumo-general', 'Crédito de consumo general', {
    familia: 'Para ti y tu familia',
    img: 'hogar-familia',
    desc: 'Para los planes y gastos de tu hogar.',
    util: 'Sirve para financiar compras, estudios, viajes, arreglos del hogar y otras necesidades personales.',
    objetivos: ['dia', 'vivienda'],
    claves: 'personal libre inversion prestamo',
    plazos: [12, 24, 36, 48],
    ejemplo: { monto: 5000, meses: 36 },
    relacionados: ['cred-emergente', 'cred-credicoop', 'seg-desgravamen'],
  }),
  credito('cred-emergente', 'emergente', 'Crédito emergente', {
    familia: 'Para ti y tu familia',
    img: 'asesor',
    desc: 'Una respuesta para necesidades urgentes.',
    util: 'Línea de consumo pensada para imprevistos. Los montos, plazos y requisitos los confirma un asesor.',
    objetivos: ['dia'],
    claves: 'urgente imprevisto emergencia rapido prestamo',
    plazos: [6, 12, 18],
    ejemplo: { monto: 1500, meses: 12 },
    relacionados: ['cred-consumo', 'cred-quirografario'],
  }),
  credito('cred-quirografario', 'quirografario', 'Crédito quirografario', {
    familia: 'Para ti y tu familia',
    img: 'ejecutivo',
    desc: 'Crédito de consumo de la línea quirografaria.',
    util: 'Línea de consumo de la Cooperativa. Las garantías, montos y plazos que aplican los confirma un asesor.',
    objetivos: ['dia'],
    claves: 'firma personal prestamo',
    plazos: [12, 24, 36],
    ejemplo: { monto: 3000, meses: 24 },
    relacionados: ['cred-consumo', 'cred-credicoop'],
  }),
  credito('cred-credicoop', 'credicoop', 'Credicoop', {
    familia: 'Para ti y tu familia',
    img: 'familia',
    desc: 'La línea de consumo propia de la Cooperativa.',
    util: 'Línea de crédito de consumo para socios. Las condiciones de acceso las confirma un asesor.',
    objetivos: ['dia'],
    claves: 'socios prestamo cooperativa',
    plazos: [12, 24, 36],
    ejemplo: { monto: 4000, meses: 24 },
    relacionados: ['cred-consumo', 'cred-quirografario'],
  }),
  credito('cred-pc', 'pc', 'Crédito PC', {
    familia: 'Para ti y tu familia',
    img: 'laptop',
    desc: 'Equípate para estudiar o trabajar.',
    util: 'Sirve para financiar la compra de equipos de computación.',
    objetivos: ['estudios'],
    claves: 'computadora laptop portatil tecnologia equipo',
    plazos: [12, 18, 24],
    ejemplo: { monto: 1200, meses: 18 },
    relacionados: ['aho-escolar', 'cred-consumo'],
  }),
  {
    ...credito('cred-back-to-back', 'consumo-general', 'Crédito Back to Back', {
      familia: 'Para ti y tu familia',
      img: 'inversion',
      desc: 'Liquidez sin cancelar tu inversión.',
      util: 'Crédito respaldado por tu depósito a plazo fijo en la Cooperativa: obtienes liquidez mientras tu inversión sigue vigente.',
      objetivos: ['dia', 'invertir'],
      claves: 'respaldo garantia poliza liquidez',
      plazos: [6, 12, 18],
      ejemplo: { monto: 4000, meses: 12 },
      relacionados: ['inv-dpf', 'cred-consumo'],
    }),
    tasa: null,
    margenDpf: BACK_TO_BACK_MARGEN,
    tasaTexto: `${BACK_TO_BACK_MARGEN} puntos sobre la tasa de tu plazo fijo`,
    condiciones: [
      ['Tasa de referencia', `${BACK_TO_BACK_MARGEN} puntos porcentuales sobre la tasa del depósito a plazo fijo que lo respalda`],
      ['Tipo de tasa', 'Fija'],
    ],
  },
  credito('micro-minorista', 'micro-minorista', 'Microcrédito minorista', {
    familia: 'Negocios',
    img: 'panaderia',
    desc: 'Capital para que tu negocio dé el siguiente paso.',
    util: 'Sirve para financiar capital de trabajo, mercadería o equipos de un negocio pequeño. El asesor define la modalidad de microcrédito que corresponde según el tamaño del negocio.',
    objetivos: ['negocio'],
    claves: 'microcredito emprendedor capital de trabajo mercaderia',
    plazos: [12, 18, 24, 36],
    ejemplo: { monto: 4000, meses: 24 },
    relacionados: ['micro-simple', 'micro-ampliada', 'cred-vehicular-productivo'],
  }),
  credito('micro-simple', 'micro-simple', 'Microcrédito de acumulación simple', {
    familia: 'Negocios',
    img: 'papeleria',
    desc: 'Para negocios que ya están creciendo.',
    util: 'Modalidad de microcrédito para negocios en crecimiento. El asesor confirma la modalidad que corresponde según el tamaño del negocio.',
    objetivos: ['negocio'],
    claves: 'microcredito emprendedor local inventario',
    plazos: [12, 24, 36],
    ejemplo: { monto: 8000, meses: 24 },
    relacionados: ['micro-minorista', 'micro-ampliada'],
  }),
  credito('micro-ampliada', 'micro-ampliada', 'Microcrédito de acumulación ampliada', {
    familia: 'Negocios',
    img: 'taller',
    desc: 'Inversión para ampliar tu empresa.',
    util: 'Modalidad de microcrédito para negocios consolidados que necesitan una inversión mayor. El asesor confirma la modalidad que corresponde.',
    objetivos: ['negocio'],
    claves: 'microcredito maquinaria ampliar empresa',
    plazos: [24, 36, 48],
    ejemplo: { monto: 15000, meses: 36 },
    relacionados: ['micro-simple', 'cred-vehicular-productivo'],
  }),
  credito('cred-vehicular-productivo', 'vehicular-productivo', 'Crédito vehicular productivo', {
    familia: 'Negocios',
    img: 'camion',
    desc: 'El vehículo de trabajo que tu negocio necesita.',
    util: 'Sirve para financiar un vehículo destinado a una actividad productiva: reparto, transporte o trabajo.',
    objetivos: ['negocio', 'vehiculo'],
    claves: 'camion camioneta furgoneta reparto transporte trabajo',
    activo: 'vehículo',
    plazos: [36, 48, 60],
    ejemplo: { precio: 28000, entrada: 8000, meses: 48 },
    relacionados: ['cred-vehicular', 'micro-ampliada', 'seg-vehicular'],
    cruzada: 'seg-vehicular',
  }),
  credito('cred-ecologico', 'ecologico', 'Crédito ecológico', {
    familia: 'Sostenible',
    img: 'solar',
    desc: 'Financia decisiones que cuidan el ambiente.',
    util: 'Línea de crédito para proyectos y bienes amigables con el ambiente. El destino que califica lo confirma un asesor.',
    objetivos: ['sostenible', 'vivienda'],
    claves: 'verde solar paneles energia electrico sostenible',
    plazos: [24, 36, 48],
    ejemplo: { monto: 6000, meses: 36 },
    relacionados: ['cred-consumo', 'seg-hogar'],
  }),
]

/* ───────── Ahorros ───────── */
const ahorro = (id, clave, nombre, o) => {
  const a = AHORROS[clave]
  return {
    id,
    nombre,
    categoria: 'ahorros',
    tipo: 'propio',
    tasa: a.tasa,
    tasaTexto: `${p2(a.tasa)} anual`,
    apertura: a.apertura,
    aporteMin: a.aporte,
    plazo: a.plazo,
    condiciones: [
      ['Tasa de interés anual', p2(a.tasa)],
      ['Plazo mínimo', a.plazo ? `${a.plazo} meses` : 'Abierto'],
      ['Monto de apertura', d(a.apertura)],
      ['Depósito mínimo mensual', a.aporte ? d(a.aporte) : 'No establece'],
    ],
    beneficios: ['Apertura y mantenimiento de la cuenta sin costo', 'Aportes mensuales desde el mínimo publicado', 'Tasa preferencial frente al ahorro a la vista'],
    sim: 'ahorro',
    flujo: 'ahorro',
    disponibilidad: 'comercial',
    asesor: true,
    objetivos: ['ahorrar'],
    cruzada: 'inv-dpf',
    ...fuente,
    ...o,
  }
}
const otroAhorro = (id, nombre, util) => ({
  id,
  nombre,
  categoria: 'ahorros',
  tipo: 'propio',
  secundario: true,
  img: 'ahorro',
  tasa: TASA_OTROS_AHORROS,
  tasaTexto: `${p2(TASA_OTROS_AHORROS)} anual`,
  desc: 'Modalidad de ahorro listada en el tarifario.',
  util,
  condiciones: [['Tasa de interés anual', p2(TASA_OTROS_AHORROS)]],
  beneficios: [],
  sim: null,
  flujo: 'info',
  disponibilidad: 'consulta',
  asesor: true,
  objetivos: ['ahorrar'],
  claves: 'ahorro otros',
  relacionados: ['aho-ideal', 'aho-vista'],
  aviso: 'El tarifario publica su tasa, pero no confirma si admite nuevas aperturas. Un asesor puede indicarte si está disponible para ti.',
  ...fuente,
})

const AHORRO_LIST = [
  {
    id: 'aho-vista',
    nombre: 'Ahorro a la vista',
    categoria: 'ahorros',
    tipo: 'propio',
    img: 'celular',
    tasa: VISTA[VISTA.length - 1].tasa,
    tasaTexto: `De ${p2(VISTA[0].tasa)} a ${p2(VISTA[VISTA.length - 1].tasa)} anual, según el saldo`,
    desc: 'Tu cuenta de todos los días, siempre disponible.',
    util: 'Es la cuenta de ahorros con disponibilidad inmediata. La tasa depende del saldo que mantengas.',
    condiciones: VISTA.map((b, i) => [
      b.hasta === Infinity ? `Más de $${fmt(VISTA[i - 1].hasta)}` : `${i ? `Más de $${fmt(VISTA[i - 1].hasta)} y` : ''} hasta $${fmt(b.hasta)}`.trim(),
      p2(b.tasa),
    ]),
    tablaVista: true,
    beneficios: ['Dinero disponible en todo momento', 'Apertura, mantenimiento y retiros en ventanilla sin costo', 'Consulta por internet y canal telefónico sin costo'],
    sim: 'ahorro',
    flujo: 'ahorro',
    disponibilidad: 'comercial',
    asesor: true,
    objetivos: ['ahorrar', 'gestionar'],
    claves: 'cuenta libreta disponible corriente',
    relacionados: ['aho-ideal', 'dig-app', 'inv-dpf'],
    cruzada: 'inv-dpf',
    ...fuente,
  },
  ahorro('aho-escolar', 'escolar', 'Ahorro Escolar', {
    img: 'escolar',
    desc: 'Llega al regreso a clases con todo listo.',
    util: 'Ahorro programado para cubrir matrícula, uniformes y útiles del próximo año escolar.',
    objetivos: ['ahorrar', 'estudios'],
    claves: 'colegio escuela hijo hijos utiles matricula clases',
    relacionados: ['aho-navidad', 'aho-buhito', 'cred-pc'],
    destacado: 4,
  }),
  ahorro('aho-navidad', 'navidad', 'Ahorro Navidad', {
    img: 'navidad',
    desc: 'Una Navidad tranquila se planifica desde hoy.',
    util: 'Ahorro programado para los gastos de diciembre: regalos, cena y reuniones familiares.',
    claves: 'diciembre regalos fin de año navideño',
    relacionados: ['aho-escolar', 'aho-ideal'],
  }),
  ahorro('aho-jubilacion', 'jubilacion', 'Ahorro Jubilación', {
    img: 'jubilacion',
    desc: 'Construye hoy la tranquilidad de mañana.',
    util: 'Ahorro programado de largo plazo para complementar tus ingresos al retirarte. Es la tasa de ahorro más alta del tarifario.',
    claves: 'retiro jubilacion pension vejez futuro',
    relacionados: ['aho-gold', 'inv-dpf'],
  }),
  ahorro('aho-inteligente', 'inteligente', 'Ahorro Inteligente', {
    img: 'ahorro',
    desc: 'Haz que tu constancia rinda más.',
    util: 'Ahorro programado a 12 meses para quienes pueden aportar desde $100 al mes.',
    claves: 'programado meta rendimiento',
    relacionados: ['aho-gold', 'aho-ejecutivo', 'aho-ideal'],
  }),
  ahorro('aho-gold', 'gold', 'Ahorro Gold', {
    img: 'ejecutivo',
    desc: 'El mejor rendimiento del ahorro a 12 meses.',
    util: 'Ahorro programado a 12 meses con la tasa más alta de ese plazo, para aportes desde $100 al mes.',
    claves: 'programado premium rendimiento',
    relacionados: ['aho-inteligente', 'aho-ejecutivo', 'inv-dpf'],
  }),
  ahorro('aho-ejecutivo', 'ejecutivo', 'Ahorro Ejecutivo', {
    img: 'inversion',
    desc: 'Un plan de ahorro al ritmo de tu trabajo.',
    util: 'Ahorro programado a 12 meses con un aporte mensual desde $38,33.',
    claves: 'programado profesional sueldo',
    relacionados: ['aho-gold', 'aho-inteligente'],
  }),
  ahorro('aho-ideal', 'ideal', 'Ahorro Ideal', {
    img: 'ahorro',
    desc: 'Empieza a ahorrar con $1.',
    util: 'Ahorro programado para crear el hábito: abre con $1 y aporta desde $10 al mes.',
    claves: 'programado empezar primer ahorro meta',
    relacionados: ['aho-inteligente', 'aho-escolar'],
  }),
  ahorro('aho-buhito', 'buhito', 'Ahorro Buhíto', {
    img: 'infantil',
    desc: 'El primer ahorro de los más pequeños.',
    util: 'Cuenta de ahorro infantil con plazo abierto, para que niñas y niños aprendan a ahorrar.',
    claves: 'niños niño hijos infantil buhito menores',
    relacionados: ['aho-escolar', 'aho-ideal'],
  }),
  otroAhorro('aho-plan', 'Ahorro Plan', 'Modalidad de ahorro con tasa publicada en el tarifario.'),
  otroAhorro('aho-futuro', 'Ahorro Futuro', 'Modalidad de ahorro con tasa publicada en el tarifario.'),
  otroAhorro('aho-fondo-reserva-1', 'Ahorro Fondo Reserva 1', 'Modalidad de ahorro asociada a fondos de reserva, con tasa publicada en el tarifario.'),
  otroAhorro('aho-fondo-reserva-2', 'Ahorro Fondo Reserva 2', 'Modalidad de ahorro asociada a fondos de reserva, con tasa publicada en el tarifario.'),
  otroAhorro('aho-navideno', 'Ahorro Navideño', 'Modalidad de ahorro listada en el tarifario, distinta del Ahorro Navidad.'),
  otroAhorro('aho-decimo-tercero', 'Décimo tercer sueldo', 'Modalidad de ahorro vinculada al décimo tercer sueldo.'),
  otroAhorro('aho-decimo-cuarto', 'Décimo cuarto sueldo', 'Modalidad de ahorro vinculada al décimo cuarto sueldo.'),
]

/* ───────── Inversiones ───────── */
const INVERSIONES = [
  {
    id: 'inv-dpf',
    nombre: 'Depósito a plazo fijo',
    categoria: 'inversiones',
    tipo: 'propio',
    img: 'inversion',
    tasa: DPF.bandas[DPF.bandas.length - 1].tasas[5],
    tasaTexto: `De ${p2(DPF.bandas[0].tasas[0])} a ${p2(DPF.bandas[DPF.bandas.length - 1].tasas[5])} anual, según monto y plazo`,
    desc: 'Haz crecer el dinero que no vas a usar.',
    util: 'Inviertes un monto por un plazo definido y recibes un interés que depende de cuánto inviertes y por cuánto tiempo.',
    condiciones: [
      ['Inversión mínima', `$${DPF.minimo}`],
      ['Plazo mínimo', `${DPF.plazoMinimo} días`],
      ['Tasa de interés', 'Según el monto y el plazo'],
    ],
    matrizDpf: true,
    beneficios: ['Tasa definida desde el inicio', 'Plazos desde 31 días', 'Apertura sin costo'],
    sim: 'inversion',
    flujo: 'inversion',
    disponibilidad: 'comercial',
    asesor: true,
    objetivos: ['invertir'],
    claves: 'poliza dpf certificado rendimiento intereses ganar invertir plata',
    relacionados: ['cred-back-to-back', 'aho-gold', 'aho-jubilacion'],
    destacado: 3,
    ...fuente,
  },
]

/* ───────── Seguros y protección (servicios de aliados) ───────── */
const seguro = (id, nombre, proveedor, img, desc, util, o = {}) => ({
  id,
  nombre,
  categoria: 'seguros',
  tipo: 'aliado',
  proveedor,
  img,
  tasa: null,
  desc,
  util,
  condiciones: [],
  beneficios: [],
  sim: null,
  flujo: 'seguro',
  disponibilidad: 'cotizacion',
  asesor: true,
  objetivos: ['proteger'],
  aviso: proveedor ? `Servicio ofrecido por ${proveedor}, aliado de la Cooperativa. La Cooperativa no emite este seguro: coberturas y primas las define el proveedor.` : 'Coberturas y costos los confirma un asesor.',
  ...web,
  ...o,
})
const SEGUROS = [
  seguro('seg-vehicular', 'Seguro vehicular', 'Multiapoyo', 'auto-seguro', 'Protección para tu vehículo.', 'Protección para automóviles, con cobertura contra accidentes, robos y daños a terceros.', { objetivos: ['proteger', 'vehiculo'], claves: 'carro auto asegurar choque robo', relacionados: ['cred-vehicular', 'seg-vida'] }),
  seguro('seg-hogar', 'Seguro de hogar', 'Multiapoyo', 'casa', 'Tu vivienda, protegida.', 'Cubre tu vivienda contra riesgos como incendios, robos y desastres naturales.', { objetivos: ['proteger', 'vivienda'], claves: 'casa departamento vivienda asegurar robo', relacionados: ['cred-inmobiliario', 'seg-incendios'] }),
  seguro('seg-vida', 'Seguro de vida', 'Multiapoyo', 'familia', 'Seguridad financiera para los tuyos.', 'Brinda seguridad financiera a tus seres queridos.', {
    claves: 'familia vida asegurar',
    relacionados: ['seg-salud', 'plan-vital-1'],
    aviso: 'Servicio ofrecido por Multiapoyo, aliado de la Cooperativa. La Cooperativa no emite este seguro. El tarifario publica costos mensuales referenciales por cobertura; la contratación la confirma el asesor del proveedor.',
    tablaVida: true,
    ...fuente,
  }),
  seguro('seg-salud', 'Seguro de salud', 'Multiapoyo', 'salud', 'Atención médica cuando la necesites.', 'Cobertura médica con acceso a una red de hospitales y clínicas.', { claves: 'medico clinica hospital salud asegurar', relacionados: ['plan-vital-1', 'seg-vida'] }),
  seguro('seg-desgravamen', 'Seguro de desgravamen', 'Grupo Mancheno', 'asesor', 'Tu crédito, respaldado.', 'Seguro asociado a las operaciones de crédito. Grupo Mancheno brinda asistencia a los socios en este seguro.', {
    claves: 'credito deuda desgravamen',
    relacionados: ['cred-consumo', 'cred-inmobiliario'],
    condiciones: [['Valor mensual publicado', `${String(DESGRAVAMEN_POR_MIL).replace('.', ',')} por mil del cupo utilizado`]],
    ...fuente,
  }),
  seguro('seg-incendios', 'Seguro de incendios', 'Grupo Mancheno', 'casa', 'Respaldo para tu patrimonio.', 'Seguro contra incendios. Grupo Mancheno brinda asistencia a los socios en este seguro.', { objetivos: ['proteger', 'vivienda'], claves: 'incendio casa vivienda', relacionados: ['seg-hogar', 'cred-inmobiliario'] }),
  ...[1, 2, 3].map((n) =>
    seguro(`plan-vital-${n}`, `Plan Vital ${n}`, null, 'salud', `Plan de asistencia con beneficio de $${fmt(PLAN_VITAL[n])}.`, 'Plan de asistencia del tarifario de servicios complementarios, con opciones para el titular, titular más dependiente o titular más familia.', {
      claves: 'plan vital asistencia salud familia',
      relacionados: [1, 2, 3].filter((x) => x !== n).map((x) => `plan-vital-${x}`).concat('seg-salud'),
      condiciones: [
        ['Beneficio publicado', `$${fmt(PLAN_VITAL[n])}`],
        ['Modalidades', 'Titular · Titular + dependiente · Titular + familia'],
      ],
      ...fuente,
    }),
  ),
]

/* ───────── Beneficios para socios (informativos) ───────── */
const beneficio = (id, nombre, clave, util) => ({
  id,
  nombre,
  categoria: 'beneficios',
  tipo: 'beneficio',
  img: 'asesor',
  tasa: null,
  desc: 'Ayuda económica del fondo de asistencia para socios.',
  util,
  condiciones: [
    ['Ayuda publicada', `$${fmt(AYUDAS.montos[clave])}`],
    ['Aporte mensual al fondo', `$${AYUDAS.costoMensual},00`],
  ],
  beneficios: [],
  sim: null,
  flujo: 'info',
  disponibilidad: 'informativo',
  asesor: true,
  objetivos: ['proteger'],
  claves: 'ayuda fondo asistencia beneficio socio',
  aviso: `${AYUDAS.condicion} No es un producto comercial y está sujeto al reglamento de la Cooperativa.`,
  relacionados: ['ben-medicas', 'seg-vida'],
  ...fuente,
})
const BENEFICIOS = [
  beneficio('ben-nacimiento', 'Ayuda por nacimiento', 'nacimiento', 'Ayuda económica por el nacimiento de cada hijo del socio.'),
  beneficio('ben-fallecimiento-socio', 'Ayuda por fallecimiento del socio', 'fallecimiento-socio', 'Ayuda económica para la familia en caso de fallecimiento del socio.'),
  beneficio('ben-fallecimiento-conyuge', 'Ayuda por fallecimiento del cónyuge', 'fallecimiento-conyuge', 'Ayuda económica en caso de fallecimiento del cónyuge del socio.'),
  beneficio('ben-fallecimiento-padres', 'Ayuda por fallecimiento del padre o madre', 'fallecimiento-padres', 'Ayuda económica en caso de fallecimiento del padre o la madre del socio.'),
  {
    id: 'ben-medicas',
    nombre: 'Ayudas médicas',
    categoria: 'beneficios',
    tipo: 'beneficio',
    img: 'salud',
    tasa: null,
    desc: 'Apoyo para gastos médicos, según el reglamento.',
    util: 'Beneficio económico para gastos médicos de los socios, de acuerdo con el reglamento de ayudas de la Cooperativa.',
    condiciones: [],
    beneficios: [],
    sim: null,
    flujo: 'info',
    disponibilidad: 'informativo',
    asesor: true,
    objetivos: ['proteger'],
    claves: 'ayuda medica salud gastos reglamento',
    aviso: 'Sujeto al reglamento de ayudas médicas, nacimiento y fallecimiento. No es un producto comercial ni garantiza elegibilidad.',
    relacionados: ['seg-salud', 'ben-nacimiento'],
    fuente: 'Reglamento de ayudas médicas, nacimiento y fallecimiento',
    url: `${VIGENCIA.sitio}/Transparencia`,
  },
  {
    id: 'ben-telefonia',
    nombre: 'Telefonía con Movistar',
    categoria: 'beneficios',
    tipo: 'aliado',
    proveedor: 'Movistar',
    img: 'celular',
    tasa: null,
    desc: 'Servicios de telefonía para socios.',
    util: 'Los socios pueden acceder a servicios de telefonía de Movistar con atención en la Cooperativa.',
    condiciones: [],
    beneficios: [],
    sim: null,
    flujo: 'info',
    disponibilidad: 'informativo',
    asesor: true,
    objetivos: ['gestionar'],
    claves: 'celular telefono plan movil movistar',
    aviso: 'Servicio prestado por Movistar. Planes y precios los define el proveedor.',
    relacionados: ['dig-app'],
    ...web,
  },
]

/* ───────── Servicios digitales (informativos o de demostración) ───────── */
const digital = (id, nombre, desc, util, claves, o = {}) => ({
  id,
  nombre,
  categoria: 'digitales',
  tipo: 'digital',
  img: 'celular',
  tasa: null,
  desc,
  util,
  condiciones: [],
  beneficios: [],
  sim: null,
  flujo: 'info',
  disponibilidad: 'informativo',
  asesor: false,
  objetivos: ['gestionar'],
  claves,
  aviso: 'En esta demostración el servicio es informativo: no se ejecuta ninguna transacción real.',
  relacionados: ['dig-cooperativa-digital', 'dig-app', 'dig-atencion'].filter((x) => x !== id),
  ...web,
  ...o,
})
const DIGITALES = [
  digital('dig-cooperativa-digital', 'Cooperativa Digital', 'Tu cooperativa desde el navegador.', 'Portal en línea para consultar tus cuentas y operar sin ir a la ofincia.', 'banca web internet en linea portal'),
  digital('dig-app', 'Aplicación móvil', 'Tu cooperativa en el celular.', 'Aplicación para consultar y operar tus cuentas desde el celular.', 'app celular movil aplicacion'),
  digital('dig-saldos', 'Consulta de saldos', 'Revisa cuánto tienes, cuando quieras.', 'Consulta el saldo de tus cuentas por los canales digitales. Según el tarifario, la consulta por internet no tiene costo.', 'saldo cuanto tengo consultar', { condiciones: [['Consulta por internet', '$0,00']], ...fuente }),
  digital('dig-movimientos', 'Consulta de movimientos', 'El detalle de tus transacciones.', 'Revisa los depósitos, retiros y pagos de tus cuentas.', 'movimientos estado de cuenta historial'),
  digital('dig-transferencias', 'Transferencias', 'Envía dinero sin hacer fila.', 'Transfiere a cuentas de la Cooperativa o de otras instituciones.', 'transferir enviar dinero plata interbancaria', {
    condiciones: [
      ['Dentro de la Cooperativa, medios electrónicos', '$0,00'],
      ['Interbancaria por canales digitales', '$0,36'],
    ],
    ...fuente,
  }),
  digital('dig-pago-servicios', 'Pago de servicios', 'Paga tus planillas desde donde estés.', 'Paga servicios básicos y otras recaudaciones por los canales de la Cooperativa.', 'pagar luz agua telefono planilla servicios'),
  digital('dig-sim-creditos', 'Simulación de créditos', 'Calcula tu cuota antes de decidir.', 'Estima la cuota de un crédito según el monto, el plazo y el tipo de amortización.', 'simulador calcular cuota credito', { accion: 'simular-credito' }),
  digital('dig-sim-inversiones', 'Simulación de inversiones', 'Mira cuánto puede rendir tu dinero.', 'Estima el interés de un depósito a plazo fijo según el monto y el plazo.', 'simulador calcular interes inversion plazo fijo', { accion: 'simular-inversion' }),
  digital('dig-atencion', 'Atención al socio', 'Estamos para ayudarte.', 'Canales de atención de la Cooperativa: oficina Matriz Quito, contact center y WhatsApp.', 'ayuda contacto reclamo atencion telefono whatsapp', { asesor: true, img: 'asesor' }),
]

function fmt(n) {
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.')
}

/* ───────── Preguntas frecuentes compartidas por tipo ───────── */
const FAQ = {
  credito: (p) => [
    ['¿La tasa está garantizada?', `No. ${p.tasa ? `El ${p2(p.tasa)} es la tasa nominal anual` : 'La tasa indicada es la'} referencial del tarifario de ${VIGENCIA.periodo} y puede cambiar.`],
    ['¿Qué incluye la cuota estimada?', 'Solo capital e interés. No incluye seguros, impuestos ni otros cargos que puedan aplicar.'],
    ['¿Cuáles son los requisitos?', CONSULTE],
    ['¿La simulación significa que el crédito está aprobado?', 'No. La simulación es informativa. La aprobación depende del análisis que realiza la Cooperativa.'],
  ],
  ahorro: (p) => [
    ['¿Cuánto necesito para empezar?', p.apertura != null ? `Abres con ${d(p.apertura)}${p.aporteMin ? ` y aportas desde ${d(p.aporteMin)} al mes` : ''}.` : CONSULTE],
    ['¿La tasa puede cambiar?', `Sí. Es la tasa referencial del tarifario de ${VIGENCIA.periodo}.`],
    ['¿Tiene costo de mantenimiento?', 'Según el tarifario, la apertura y el mantenimiento de cuentas de ahorro no tienen costo.'],
  ],
  inversion: () => [
    ['¿De qué depende la tasa?', 'Del monto que inviertes y del plazo en días, según la matriz publicada en el tarifario.'],
    ['¿El rendimiento está garantizado?', `La simulación es una estimación con la tasa referencial de ${VIGENCIA.periodo}. La tasa definitiva se fija al contratar.`],
    ['¿Cuál es el mínimo?', `$${DPF.minimo} y ${DPF.plazoMinimo} días.`],
  ],
  seguro: (p) => [
    ['¿Quién emite el seguro?', p.proveedor ? `${p.proveedor}, aliado de la Cooperativa. La Cooperativa no emite el seguro.` : CONSULTE],
    ['¿Cuánto cuesta?', 'Depende de la cotización del proveedor. Puedes pedir que un asesor te contacte.'],
    ['¿Es obligatorio?', 'No. Es un servicio opcional.'],
  ],
  info: () => [
    ['¿Cómo accedo?', CONSULTE],
    ['¿Tiene costo?', 'Revisa las condiciones publicadas en esta ficha o consulta con un asesor.'],
  ],
}

export const PRODUCTOS = [...CREDITOS, ...AHORRO_LIST, ...INVERSIONES, ...SEGUROS, ...BENEFICIOS, ...DIGITALES].map((p) => ({
  requisitos: null,
  relacionados: [],
  claves: '',
  ...p,
  faq: FAQ[p.flujo](p),
}))

const POR_ID = new Map(PRODUCTOS.map((p) => [p.id, p]))
export const producto = (id) => POR_ID.get(id)
export const categoria = (id) => CATEGORIAS.find((c) => c.id === id)
export const DESTACADOS = PRODUCTOS.filter((p) => p.destacado).sort((a, b) => a.destacado - b.destacado)
/** Productos que pueden protagonizar una campaña comercial. */
export const PARA_CAMPANA = PRODUCTOS.filter((p) => p.disponibilidad === 'comercial' || p.disponibilidad === 'cotizacion')

export const COLECCIONES = [
  { id: 'vehiculo', titulo: 'Encuentra tu próximo vehículo', texto: 'Financia el auto y protégelo desde el primer día.', img: 'vehiculo', ids: ['cred-vehicular', 'cred-vehicular-productivo', 'seg-vehicular'] },
  { id: 'vivienda', titulo: 'Tu primera vivienda', texto: 'La tasa referencial más baja de nuestros créditos.', img: 'vivienda', ids: ['cred-inmobiliario', 'seg-hogar', 'seg-incendios'] },
  { id: 'negocio', titulo: 'Impulsa tu negocio', texto: 'Microcrédito y vehículo de trabajo para crecer.', img: 'panaderia', ids: ['micro-minorista', 'micro-simple', 'micro-ampliada', 'cred-vehicular-productivo'] },
  { id: 'ahorrar', titulo: 'Empieza a ahorrar', texto: 'Planes desde $1 para cada meta del año.', img: 'escolar', ids: ['aho-ideal', 'aho-escolar', 'aho-navidad', 'aho-buhito'] },
  { id: 'invertir', titulo: 'Haz crecer tu dinero', texto: 'Plazo fijo desde $100 y ahorros de mayor tasa.', img: 'inversion', ids: ['inv-dpf', 'aho-gold', 'aho-jubilacion'] },
  { id: 'proteger', titulo: 'Protege a tu familia', texto: 'Seguros y planes de asistencia con nuestros aliados.', img: 'familia', ids: ['seg-vida', 'seg-salud', 'seg-hogar', 'plan-vital-1'] },
]

/* ───────── Búsqueda sin tildes y con el vocabulario del socio ───────── */
export const normalizar = (s) =>
  String(s ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
const CLAVES_OBJ = Object.fromEntries(OBJETIVOS.map((o) => [o.id, o.claves]))
const INDICE = new Map(
  PRODUCTOS.map((p) => [
    p.id,
    normalizar([p.nombre, p.desc, p.util, p.claves, p.familia, p.proveedor, categoria(p.categoria).nombre, ...(p.objetivos ?? []).map((o) => CLAVES_OBJ[o])].join(' '))
      .split(/[^a-z0-9]+/)
      .filter(Boolean),
  ]),
)

export const RANGOS_TASA = [
  { id: 'hasta5', nombre: 'Hasta 5%', ok: (t) => t <= 5 },
  { id: '5a10', nombre: 'De 5% a 10%', ok: (t) => t > 5 && t <= 10 },
  { id: '10a15', nombre: 'De 10% a 15%', ok: (t) => t > 10 && t <= 15 },
  { id: 'mas15', nombre: 'Más de 15%', ok: (t) => t > 15 },
]
export const TIPOS = [
  { id: 'propio', nombre: 'Producto de la Cooperativa' },
  { id: 'aliado', nombre: 'Servicio de un aliado' },
  { id: 'beneficio', nombre: 'Beneficio para socios' },
  { id: 'digital', nombre: 'Servicio digital' },
]

/** Busca en el catálogo. Cada palabra debe coincidir con el inicio de alguna palabra del producto. */
export function buscar({ q = '', categoria: cat, objetivo, tasa, tipo, simulador, asesor } = {}) {
  const palabras = normalizar(q).split(/[^a-z0-9]+/).filter((w) => w.length > 1)
  const rango = RANGOS_TASA.find((r) => r.id === tasa)
  return PRODUCTOS.filter((p) => {
    if (cat && cat !== 'todos' && p.categoria !== cat) return false
    if (objetivo && !(p.objetivos ?? []).includes(objetivo)) return false
    if (rango && !(p.tasa != null && rango.ok(p.tasa))) return false
    if (tipo && p.tipo !== tipo) return false
    if (simulador && !p.sim) return false
    if (asesor && !p.asesor) return false
    const idx = INDICE.get(p.id)
    return palabras.every((w) => idx.some((x) => x.startsWith(w) || (w.length > 4 && w.startsWith(x) && x.length > 3)))
  })
}

/** Productos que se pueden comparar entre sí: misma categoría y mismo tipo de simulación. */
export const comparables = (p) => PRODUCTOS.filter((x) => x.id !== p.id && x.sim && x.sim === p.sim && x.categoria === p.categoria && x.tasa != null)
