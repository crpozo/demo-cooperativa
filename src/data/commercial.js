import { cuotaMensual, fmtUSD } from '../lib/format.js'

const cuotaVehicular = fmtUSD(cuotaMensual(18000, 11.5, 48), true)

export const ETAPAS = ['Señal', 'Oferta', 'Mensaje WhatsApp', 'Aprobación']
export const IMPACTO = { hoy: 'Campañas masivas iguales para todos', agentes: 'Oferta personal en 20 segundos por socio' }

export const SOCIOS = [
  {
    id: 'paredes',
    nombre: 'María Elena Paredes',
    iniciales: 'MP',
    perfil: 'Docente · socia desde 2016',
    saldo: 410,
    senal: { label: 'Riesgo de fuga', valor: '84%', pct: 84, color: 'bg-red-600' },
    detalle: 'Sin acreditar su rol hace 2 meses · transfirió $3,200 a otra entidad',
    producto: 'Alerta de fuga',
    tone: 'red',
    mensaje: 'Hola, María Elena. Le saluda la Cooperativa Politécnica. Lleva 10 años con nosotros y queremos ofrecerle una opción preferente para que su ahorro crezca:',
    oferta: { tag: 'Beneficio por trayectoria', titulo: 'Ahorro Ideal', tasa: 'hasta 8% anual', detalle: 'Aportes mensuales desde su cuenta. También Plazo Fijo desde $100, hasta 7.2%.' },
    respuestas: ['Quiero saber más', 'Prefiero que me llamen', 'Ahora no'],
    nota: 'El mensaje no menciona la transferencia ni el rol: son datos de uso interno.',
  },
  {
    id: 'tipan',
    nombre: 'Luis Fernando Tipán',
    iniciales: 'LT',
    perfil: 'Ingeniero independiente · socio desde 2019',
    saldo: 9400,
    senal: { label: 'Saldo ocioso', valor: '45 días', pct: 72, color: 'bg-brand' },
    detalle: '$9,400 en ahorro a la vista sin movimiento relevante',
    producto: 'Inversión a Plazo Fijo 7.2%',
    tone: 'blue',
    mensaje: 'Hola, Luis Fernando. Le saluda la Cooperativa Politécnica. Tiene fondos disponibles en su cuenta y queremos que le rindan más:',
    oferta: { tag: 'Oferta para usted', titulo: 'Inversión a Plazo Fijo', tasa: 'hasta 7.2% anual', detalle: 'Ejemplo: $7,000 a 12 meses generan hasta $504 de interés. Desde $100.' },
    respuestas: ['Enviar simulación', 'Ver Ahorro Ideal 8%', 'Ahora no'],
    nota: 'Se sugiere invertir $7,000 y dejar 2 meses de gasto disponible.',
  },
  {
    id: 'villacis',
    nombre: 'Ing. Andrés Villacís',
    iniciales: 'AV',
    perfil: 'Microempresario · socio desde 2020',
    saldo: 1320,
    senal: { label: 'Cuotas puntuales', valor: '24 / 24', pct: 100, color: 'bg-emerald-600' },
    detalle: 'Capacidad de pago libre de $520 al mes',
    producto: 'Crédito Vehicular 11.50%',
    tone: 'green',
    mensaje: 'Hola, Ing. Villacís. Le saluda la Cooperativa Politécnica. Gracias por sus 24 cuotas pagadas a tiempo. Por su buen historial tiene preaprobado:',
    oferta: { tag: 'Preaprobado', titulo: 'Crédito Vehicular', tasa: '11.50% anual', detalle: `Ejemplo: $18,000 a 48 meses, cuota aproximada de ${cuotaVehicular}. Sujeto a verificación final.` },
    respuestas: ['Ver requisitos', 'Ampliar mi microcrédito', 'Ahora no'],
    nota: 'Preaprobación sujeta a verificación final y avalúo del vehículo.',
  },
  { id: 'cando', nombre: 'Gabriela Cando', iniciales: 'GC', perfil: 'Empleada pública · socia desde 2018', saldo: 2180, senal: { label: 'Sin señales', valor: '—', pct: 6, color: 'bg-zinc-300' }, producto: null },
  { id: 'quishpe', nombre: 'Marco Quishpe', iniciales: 'MQ', perfil: 'Comerciante · socio desde 2022', saldo: 760, senal: { label: 'Sin señales', valor: '—', pct: 4, color: 'bg-zinc-300' }, producto: null },
]
