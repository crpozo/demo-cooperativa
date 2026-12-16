import { CARLOS } from './socios.js'

/** Agencias y socios ficticios, coherentes con los casos del resto de la demo. */
export const AGENCIAS = [
  { id: 'matriz', nombre: 'Matriz Quito', ciudad: 'Quito', provincia: 'Pichincha', direccion: 'Ladrón de Guevara E11-253 y Andalucía', jefe: 'Patricia Jaramillo', socios: 18420 },
  { id: 'sur', nombre: 'Agencia Quito Sur', ciudad: 'Quito', provincia: 'Pichincha', direccion: 'Av. Morán Valverde y Quitumbe Ñan', jefe: 'Hernán Lozada', socios: 7960 },
  { id: 'valle', nombre: 'Agencia Valle de los Chillos', ciudad: 'Sangolquí', provincia: 'Pichincha', direccion: 'Av. General Enríquez y Venezuela', jefe: 'Daniela Proaño', socios: 5310 },
  { id: 'ibarra', nombre: 'Agencia Ibarra', ciudad: 'Ibarra', provincia: 'Imbabura', direccion: 'Bolívar 7-41 y Oviedo', jefe: 'Wilson Chamorro', socios: 3840 },
  { id: 'ambato', nombre: 'Agencia Ambato', ciudad: 'Ambato', provincia: 'Tungurahua', direccion: 'Av. Cevallos 12-30 y Montalvo', jefe: 'Verónica Naranjo', socios: 4620 },
  { id: 'riobamba', nombre: 'Agencia Riobamba', ciudad: 'Riobamba', provincia: 'Chimborazo', direccion: '10 de Agosto 24-18 y Larrea', jefe: 'Fausto Guevara', socios: 2970 },
  { id: 'cuenca', nombre: 'Agencia Cuenca', ciudad: 'Cuenca', provincia: 'Azuay', direccion: 'Gran Colombia 9-52 y Benigno Malo', jefe: 'Ximena Ordóñez', socios: 3450 },
  { id: 'guayaquil', nombre: 'Agencia Guayaquil', ciudad: 'Guayaquil', provincia: 'Guayas', direccion: 'Av. 9 de Octubre 1205 y Machala', jefe: 'Rolando Macías', socios: 6180 },
]

const socio = (numero, cedula, nombre, agencia, desde, actividad, productos, oficial) => ({ numero, cedula, nombre, agencia, desde, actividad, productos, oficial, autorizacion: true })

export const SOCIOS_AGENCIA = [
  socio(CARLOS.numeroSocio, CARLOS.cedula, CARLOS.nombre, 'matriz', Number(CARLOS.socioDesde.slice(-4)), 'Comerciante · papelería', ['Ahorros a la vista', 'Crédito vehicular en trámite'], 'Sofía Almeida'),
  socio('004471', '1709358842', 'Rosa Amelia Guamán', 'matriz', 2015, 'Comerciante', ['Ahorros a la vista'], 'Sofía Almeida'),
  socio('002216', '1704417265', 'María Elena Paredes', 'matriz', 2016, 'Docente', ['Ahorros a la vista'], 'Sofía Almeida'),
  socio('006093', '1715526690', 'Gabriela Cando', 'matriz', 2018, 'Empleada pública', ['Ahorros a la vista'], 'Jorge Benítez'),
  socio('007352', '1721983376', 'Luis Fernando Tipán', 'sur', 2019, 'Ingeniero independiente', ['Ahorros a la vista'], 'Paúl Simbaña'),
  socio('009184', '1724471908', 'Marco Quishpe', 'sur', 2022, 'Comerciante', ['Ahorros a la vista'], 'Paúl Simbaña'),
  socio('008427', '1712260415', 'Ana Lucía Toapanta', 'sur', 2020, 'Comerciante', ['Ahorros a la vista', 'Microcrédito'], 'Paúl Simbaña'),
  socio('007741', '1716645127', 'Andrés Villacís', 'valle', 2020, 'Microempresario', ['Ahorros a la vista', 'Microcrédito al día'], 'Lorena Caiza'),
  socio('008850', '1719032254', 'Mariana Cevallos', 'valle', 2021, 'Comerciante', ['Ahorros a la vista'], 'Lorena Caiza'),
  socio('009511', '1723360981', 'Diego Yánez', 'valle', 2022, 'Servicios', ['Ahorros a la vista', 'Plazo fijo'], 'Lorena Caiza'),
  socio('010236', '1002847713', 'Blanca Inés Farinango', 'ibarra', 2021, 'Artesana', ['Ahorros a la vista', 'Microcrédito'], 'Milton Pupiales'),
  socio('010874', '1003319260', 'Jairo Terán', 'ibarra', 2023, 'Transportista', ['Ahorros a la vista'], 'Milton Pupiales'),
  socio('011302', '1802754496', 'Segundo Chicaiza', 'ambato', 2019, 'Transportista', ['Ahorros a la vista', 'Crédito de consumo'], 'Gladys Masaquiza'),
  socio('011958', '1803926071', 'Norma Pilataxi', 'ambato', 2022, 'Comerciante · calzado', ['Ahorros a la vista'], 'Gladys Masaquiza'),
  socio('012440', '0602918834', 'Ángel Guamán Yuquilema', 'riobamba', 2020, 'Agricultor', ['Ahorros a la vista', 'Microcrédito'], 'Elsa Morocho'),
  socio('012907', '0603375512', 'Carmen Lema', 'riobamba', 2024, 'Docente', ['Ahorros a la vista'], 'Elsa Morocho'),
  socio('013365', '0103846627', 'Fernando Quezada', 'cuenca', 2018, 'Joyero', ['Ahorros a la vista', 'Plazo fijo'], 'Mateo Vintimilla'),
  socio('013812', '0104592318', 'Lucía Tenesaca', 'cuenca', 2023, 'Enfermera', ['Ahorros a la vista'], 'Mateo Vintimilla'),
  socio('014279', '0917735204', 'Kléber Zambrano', 'guayaquil', 2021, 'Comerciante', ['Ahorros a la vista', 'Microcrédito'], 'Andrea Quimí'),
  socio('014730', '0926481157', 'Jéssica Villamar', 'guayaquil', 2024, 'Empleada privada', ['Ahorros a la vista'], 'Andrea Quimí'),
]

export const agenciaDe = (id) => AGENCIAS.find((a) => a.id === id)
export const socioPorNumero = (numero) => SOCIOS_AGENCIA.find((s) => s.numero === numero)
