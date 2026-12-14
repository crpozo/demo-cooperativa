export const ETAPAS = ['Transferencia inusual', 'Retención', 'Consulta al socio', 'Bloqueo']
export const IMPACTO = { hoy: 'Reclamo al día siguiente, cuando el dinero ya salió', agentes: 'Bloqueo preventivo en 15 segundos, antes del débito' }

export const SOCIO = 'Patricio Xavier Luna'

export const RECIENTES = [
  { hora: '18:12', detalle: 'Pago de servicio básico', canal: 'Banca Móvil · iPhone habitual', monto: '$46.30' },
  { hora: '19:05', detalle: 'Transferencia a cuenta frecuente', canal: 'Banca Móvil · iPhone habitual', monto: '$120.00' },
]

export const INTERCEPTADA = {
  id: 'TRX-9920418',
  monto: '$3,800.00',
  hora: '22:41',
  destino: 'Cuenta externa nueva ••7719 · otro banco',
  senales: [
    { id: 'disp', titulo: 'Dispositivo no reconocido', detalle: 'Android registrado hace 6 minutos' },
    { id: 'dest', titulo: 'Cuenta destino nueva', detalle: 'Beneficiario creado hace 4 minutos' },
    { id: 'hora', titulo: 'Fuera de su horario habitual', detalle: 'Opera entre 08:00 y 19:00' },
    { id: 'monto', titulo: 'Monto 6.3 veces su promedio', detalle: 'Transfiere $600 en promedio' },
  ],
}

export const ALERTA = 'Alerta de seguridad de la Cooperativa Politécnica: detectamos una transferencia inusual de $3,800 a una cuenta nueva, a las 22:41. ¿Fuiste tú?'

export const ACCIONES = [
  { id: 'bloqueo', titulo: 'Operación bloqueada en el Core', detalle: 'TRX-9920418 anulada antes del débito' },
  { id: 'canal', titulo: 'Canal comprometido congelado', detalle: 'Sesión del Android cerrada · clave de Banca Móvil suspendida' },
]

export const TICKET = {
  id: 'TK-2026-55102',
  texto: 'Posible estafa detenida. El socio no reconoce la transferencia. Llamar para restablecer la clave y revisar cómo obtuvieron el acceso.',
}
