import { cuotaMensual, fmtUSD } from '../lib/format.js'

const cuotaVehicular = fmtUSD(cuotaMensual(18000, 11.5, 48), true)

export const SOCIOS = [
  {
    id: 'paredes',
    nombre: 'María Elena Paredes',
    perfil: 'Docente · socia desde 2016',
    saldo: 410,
    senal: 'Dejó de acreditar su rol hace 2 meses y transfirió $3,200 a otra entidad',
    producto: 'Alerta de fuga',
    tone: 'red',
    oferta: 'Retención: Ahorro Ideal hasta 8% o Plazo Fijo hasta 7.2%',
    nota: 'El mensaje no menciona la transferencia ni el rol: son datos de uso interno.',
    mensaje: `Hola, María Elena. Le saluda [nombre del asesor] de la Cooperativa Politécnica.

Lleva diez años con nosotros y queremos asegurarnos de que le estamos sirviendo bien. Por su trayectoria como socia tiene disponibles dos opciones preferentes:

• Ahorro Ideal: aportes mensuales con tasa de hasta 8% anual.
• Inversión a Plazo Fijo: desde $100, con tasa de hasta 7.2% anual.

¿Le gustaría que le llame para contarle los detalles, o prefiere pasar por la Matriz en la Av. Toledo y Madrid?`,
  },
  {
    id: 'tipan',
    nombre: 'Luis Fernando Tipán',
    perfil: 'Ingeniero independiente · socio desde 2019',
    saldo: 9400,
    senal: 'Saldo ocioso de $9,400 en ahorro a la vista desde hace 45 días',
    producto: 'Inversión a Plazo Fijo 7.2%',
    tone: 'blue',
    oferta: '$7,000 a 12 meses → hasta $504 de interés · conserva $2,400 de liquidez',
    nota: 'Se sugiere invertir $7,000 y dejar 2 meses de gasto disponible.',
    mensaje: `Hola, Luis Fernando. Le saluda [nombre del asesor] de la Cooperativa Politécnica.

Vimos que tiene fondos disponibles en su cuenta de ahorros y queremos que le rindan más. Dos opciones que puede abrir hoy mismo:

• Inversión a Plazo Fijo: desde $100, con tasa de hasta 7.2% anual. Por ejemplo, $7,000 a 12 meses generarían hasta $504 de interés.
• Ahorro Ideal: aportes mensuales con tasa de hasta 8% anual.

Su dinero sigue en su cooperativa y usted elige el plazo. ¿Le envío una simulación con el monto que prefiera?`,
  },
  {
    id: 'villacis',
    nombre: 'Ing. Andrés Villacís',
    perfil: 'Microempresario · socio desde 2020',
    saldo: 1320,
    senal: '24 cuotas pagadas puntualmente y capacidad de pago libre',
    producto: 'Crédito Vehicular 11.50%',
    tone: 'green',
    oferta: `$18,000 a 48 meses → cuota aproximada de ${cuotaVehicular}`,
    nota: 'Preaprobación sujeta a verificación final y avalúo del vehículo.',
    mensaje: `Hola, Ing. Villacís. Le saluda [nombre del asesor] de la Cooperativa Politécnica.

Gracias por sus 24 cuotas pagadas a tiempo. Por su buen historial tiene dos opciones preaprobadas:

• Crédito Vehicular al 11.50% anual. Por ejemplo, $18,000 a 48 meses con cuota aproximada de ${cuotaVehicular}.
• Ampliación de su microcrédito actual, con el mismo proceso ágil que ya conoce.

La preaprobación está sujeta a verificación final. ¿Prefiere que le llame o le envío los requisitos por este medio?`,
  },
  { id: 'cando', nombre: 'Gabriela Cando', perfil: 'Empleada pública · socia desde 2018', saldo: 2180, senal: 'Sin señales relevantes', producto: null },
  { id: 'quishpe', nombre: 'Marco Quishpe', perfil: 'Comerciante · socio desde 2022', saldo: 760, senal: 'Sin señales relevantes', producto: null },
]
