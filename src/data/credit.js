export const SOLICITUD = {
  id: 'SOL-2026-004817',
  producto: 'Micro acumulación simple',
  monto: 4500,
  plazo: 18,
  tasa: 20.5,
  socio: 'Carlos Andrés Mendoza',
}

export const DOCUMENTOS = [
  { id: 'cedula', nombre: 'Cédula', archivo: 'Cedula_1718.pdf', campos: ['nombre', 'cedula', 'nacimiento'] },
  { id: 'planilla', nombre: 'Planilla de luz', archivo: 'Planilla_Luz_Quito.pdf', campos: ['direccion', 'titular'] },
  { id: 'estado', nombre: 'Estado de cuenta 6m', archivo: 'Estado_Cuenta_6m.pdf', campos: ['ingresos', 'saldo'] },
]

export const CAMPOS = [
  { id: 'nombre', label: 'Nombres completos', valor: 'Carlos Andrés Mendoza Chiluisa', fuente: 'Cédula · 99.4%', ancho: 2 },
  { id: 'cedula', label: 'Cédula', valor: '1718•••••4', fuente: 'Cédula · 99.8%', mono: true },
  { id: 'nacimiento', label: 'Fecha de nacimiento', valor: '14/03/1988', fuente: 'Cédula · 99.6%', mono: true },
  {
    id: 'direccion',
    label: 'Dirección',
    valor: 'Av. 12 de Octubre N24-359, La Mariscal',
    fuente: 'Planilla · 97.2%',
    ancho: 2,
    alerta: 'No coincide con la dirección de la solicitud (Ladrón de Guevara E11-253, La Floresta).',
  },
  { id: 'titular', label: 'Titular del servicio', valor: 'Tercero (no es el socio)', fuente: 'Planilla · 98.1%', ancho: 2 },
  {
    id: 'ingresos',
    label: 'Ingresos mensuales',
    valor: '$1,085.00',
    fuente: 'Estado de cuenta · 99.4%',
    mono: true,
    alerta: 'El socio declaró $1,200.00; el promedio depositado en 6 meses es $1,085.00 (9.6% menos).',
  },
  { id: 'saldo', label: 'Saldo promedio (6 m)', valor: '$640.00', fuente: 'Estado de cuenta · 99.4%', mono: true },
  { id: 'cuota', label: 'Cuota estimada', valor: '$292.52', fuente: 'Calculado · 20.50% a 18 meses', mono: true },
  { id: 'relacion', label: 'Cuota / ingreso', valor: '27.0%', fuente: 'Calculado · política hasta 40%', mono: true },
]

export const CALCULADOS = ['cuota', 'relacion']

export const SCORES = {
  min: 300,
  max: 950,
  buro: { label: 'Buró tradicional', valor: 585, nota: 'Historial limitado' },
  ia: { label: 'Transaccional IA', valor: 792, nota: 'Bajo riesgo · 6 meses de depósitos recurrentes y pagos puntuales' },
}
