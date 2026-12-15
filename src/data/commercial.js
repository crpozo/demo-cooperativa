import { cuotaMensual, fmtUSD } from '../lib/format.js'
import { agenciaDe, socioPorNumero } from './agencias.js'

const cuotaVehicular = fmtUSD(cuotaMensual(18000, 11.5, 48), true)

export const ETAPAS = ['Calificación', 'Oferta', 'Mensaje WhatsApp', 'Aprobación']
export const IMPACTO = { hoy: 'Campañas masivas iguales para todos', agentes: 'Oferta personal en 20 segundos por socio' }

/** Escala de la calificación del cliente (0 a 100). */
export const ESCALA = { max: 100, minimoOferta: 60 }
export const nivel = (score) =>
  score >= 85 ? { label: 'Excelente', color: 'bg-emerald-600', texto: 'text-emerald-700' }
  : score >= 70 ? { label: 'Buena', color: 'bg-brand', texto: 'text-brand' }
  : score >= ESCALA.minimoOferta ? { label: 'Aceptable', color: 'bg-amber-500', texto: 'text-amber-700' }
  : { label: 'En seguimiento', color: 'bg-zinc-400', texto: 'text-zinc-500' }

const PRODUCTOS = {
  vehicular: {
    producto: 'Crédito Vehicular 11.50%',
    tone: 'green',
    oferta: { tag: 'Sujeto a evaluación', titulo: 'Crédito Vehicular', tasa: '11.50% anual', detalle: `Ejemplo: $18,000 a 48 meses, cuota aproximada de ${cuotaVehicular}. Sujeto a verificación final.` },
    respuestas: ['Ver requisitos', 'Ampliar mi microcrédito', 'Ahora no'],
    nota: 'Preaprobación sujeta a verificación final y avalúo del vehículo.',
  },
  plazo: {
    producto: 'Inversión a Plazo Fijo 7.2%',
    tone: 'blue',
    oferta: { tag: 'Oferta para usted', titulo: 'Inversión a Plazo Fijo', tasa: 'hasta 7.2% anual', detalle: 'Ejemplo: $7,000 a 12 meses generan hasta $504 de interés. Desde $100.' },
    respuestas: ['Enviar simulación', 'Ver Ahorro Ideal 8%', 'Ahora no'],
    nota: 'Se sugiere invertir $7,000 y dejar 2 meses de gasto disponible.',
  },
  ahorro: {
    producto: 'Ahorro Ideal 8%',
    tone: 'amber',
    oferta: { tag: 'Beneficio por trayectoria', titulo: 'Ahorro Ideal', tasa: 'hasta 8% anual', detalle: 'Aportes mensuales desde su cuenta. También Plazo Fijo desde $100, hasta 7.2%.' },
    respuestas: ['Quiero saber más', 'Prefiero que me llamen', 'Ahora no'],
    nota: 'El mensaje no menciona la calificación del socio: es un dato de uso interno.',
  },
}

/**
 * Producto más conveniente según la calificación y las condiciones del socio.
 * Devuelve { id, motivo } o null si la calificación aún no habilita una oferta.
 */
export function sugerir({ score, saldo, antiguedad, cuotasPuntuales, capacidadLibre }) {
  if (score < ESCALA.minimoOferta) return null
  if (score >= 85 && cuotasPuntuales && capacidadLibre >= 450) return { id: 'vehicular', motivo: `${cuotasPuntuales} cuotas puntuales · capacidad de pago libre de ${fmtUSD(capacidadLibre)} al mes` }
  if (score >= 70 && saldo >= 5000) return { id: 'plazo', motivo: `${fmtUSD(saldo)} disponibles en ahorro a la vista` }
  if (antiguedad >= 8) return { id: 'ahorro', motivo: `${antiguedad} años como socia · aportes al día` }
  return null
}

const ANIO = 2026
const BASE = [
  { id: 'paredes', numero: '002216', nombre: 'María Elena Paredes', iniciales: 'MP', perfil: 'Docente · socia desde 2016', saldo: 410, score: 74, mensaje: 'Hola, María Elena. Le saluda la Cooperativa Politécnica. Lleva 10 años con nosotros y queremos ofrecerle una opción preferente para que su ahorro crezca:' },
  { id: 'tipan', numero: '007352', nombre: 'Luis Fernando Tipán', iniciales: 'LT', perfil: 'Ingeniero independiente · socio desde 2019', saldo: 9400, score: 82, mensaje: 'Hola, Luis Fernando. Le saluda la Cooperativa Politécnica. Tiene fondos disponibles en su cuenta y queremos que le rindan más:' },
  { id: 'villacis', numero: '007741', nombre: 'Ing. Andrés Villacís', iniciales: 'AV', perfil: 'Microempresario · socio desde 2020', saldo: 1320, score: 91, cuotasPuntuales: '24 / 24', capacidadLibre: 520, mensaje: 'Hola, Ing. Villacís. Le saluda la Cooperativa Politécnica. Gracias por sus 24 cuotas pagadas a tiempo. Por su buen historial tiene preaprobado:' },
  { id: 'cando', numero: '006093', nombre: 'Gabriela Cando', iniciales: 'GC', perfil: 'Empleada pública · socia desde 2018', saldo: 2180, score: 58 },
  { id: 'quishpe', numero: '009184', nombre: 'Marco Quishpe', iniciales: 'MQ', perfil: 'Comerciante · socio desde 2022', saldo: 760, score: 46 },
]

export const SOCIOS = BASE.map((b) => {
  const registro = socioPorNumero(b.numero)
  const sugerido = sugerir({ ...b, antiguedad: ANIO - registro.desde })
  return {
    ...b,
    agencia: agenciaDe(registro.agencia).nombre.replace('Agencia ', ''),
    oficial: registro.oficial,
    motivo: sugerido?.motivo,
    ...(sugerido ? PRODUCTOS[sugerido.id] : { producto: null }),
  }
})
