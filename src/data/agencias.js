import { CARLOS } from './socios.js'
import { OFICINAS } from '../ecosistema/datos/institucion.js'
import { SOCIOS_CORTE } from '../ecosistema/datos/modelo.js'

/**
 * Oficina de la Cooperativa y directorio de socios de ejemplo. La Cooperativa publica una sola
 * oficina física (Matriz Quito); la lista admite más oficinas si algún día existieran.
 * Los socios y sus oficiales de cuenta son ficticios.
 */
export const AGENCIAS = OFICINAS.map((o) => ({ ...o, socios: SOCIOS_CORTE }))

const socio = (numero, cedula, nombre, agencia, desde, actividad, productos, oficial) => ({ numero, cedula, nombre, agencia, desde, actividad, productos, oficial, autorizacion: true })

export const SOCIOS_AGENCIA = [
  socio(CARLOS.numeroSocio, CARLOS.cedula, CARLOS.nombre, 'matriz', Number(CARLOS.socioDesde.slice(-4)), 'Comerciante · papelería', ['Ahorros a la vista', 'Crédito vehicular en trámite'], 'Sofía Almeida'),
  socio('004471', '1709358842', 'Rosa Amelia Guamán', 'matriz', 2015, 'Comerciante', ['Ahorros a la vista'], 'Sofía Almeida'),
  socio('002216', '1704417265', 'María Elena Paredes', 'matriz', 2016, 'Docente', ['Ahorros a la vista'], 'Sofía Almeida'),
  socio('006093', '1715526690', 'Gabriela Cando', 'matriz', 2018, 'Empleada pública', ['Ahorros a la vista'], 'Luis Tipán'),
  socio('007352', '1721983376', 'Luis Fernando Tipán', 'matriz', 2019, 'Ingeniero independiente', ['Ahorros a la vista'], 'Diego Almeida'),
  socio('009184', '1724471908', 'Marco Quishpe', 'matriz', 2022, 'Comerciante', ['Ahorros a la vista'], 'Diego Almeida'),
  socio('008427', '1712260415', 'Ana Lucía Toapanta', 'matriz', 2020, 'Comerciante', ['Ahorros a la vista', 'Microcrédito'], 'Diego Almeida'),
  socio('007741', '1716645127', 'Andrés Villacís', 'matriz', 2020, 'Microempresario', ['Ahorros a la vista', 'Microcrédito al día'], 'Verónica Jácome'),
  socio('008850', '1719032254', 'Mariana Cevallos', 'matriz', 2021, 'Comerciante', ['Ahorros a la vista'], 'Verónica Jácome'),
  socio('009511', '1723360981', 'Diego Yánez', 'matriz', 2022, 'Servicios', ['Ahorros a la vista', 'Plazo fijo'], 'Verónica Jácome'),
  socio('010236', '1002847713', 'Blanca Inés Farinango', 'matriz', 2021, 'Artesana', ['Ahorros a la vista', 'Microcrédito'], 'Paola Guerrero'),
  socio('010874', '1003319260', 'Jairo Terán', 'matriz', 2023, 'Transportista', ['Ahorros a la vista'], 'Paola Guerrero'),
  socio('011302', '1802754496', 'Segundo Chicaiza', 'matriz', 2019, 'Transportista', ['Ahorros a la vista', 'Crédito de consumo'], 'Diego Almeida'),
  socio('011958', '1803926071', 'Norma Pilataxi', 'matriz', 2022, 'Comerciante · calzado', ['Ahorros a la vista'], 'Diego Almeida'),
  socio('012440', '0602918834', 'Ángel Guamán Yuquilema', 'matriz', 2020, 'Agricultor', ['Ahorros a la vista', 'Microcrédito'], 'Verónica Jácome'),
  socio('012907', '0603375512', 'Carmen Lema', 'matriz', 2024, 'Docente', ['Ahorros a la vista'], 'Verónica Jácome'),
  socio('013365', '0103846627', 'Fernando Quezada', 'matriz', 2018, 'Joyero', ['Ahorros a la vista', 'Plazo fijo'], 'Luis Tipán'),
  socio('013812', '0104592318', 'Lucía Tenesaca', 'matriz', 2023, 'Enfermera', ['Ahorros a la vista'], 'Luis Tipán'),
  socio('014279', '0917735204', 'Kléber Zambrano', 'matriz', 2021, 'Comerciante', ['Ahorros a la vista', 'Microcrédito'], 'Paola Guerrero'),
  socio('014730', '0926481157', 'Jéssica Villamar', 'matriz', 2024, 'Empleada privada', ['Ahorros a la vista'], 'Paola Guerrero'),
]

export const agenciaDe = (id) => AGENCIAS.find((a) => a.id === id)
export const socioPorNumero = (numero) => SOCIOS_AGENCIA.find((s) => s.numero === numero)
