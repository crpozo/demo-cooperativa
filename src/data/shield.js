export const ETAPAS = ['Transferencia sospechosa', 'Dinero en pausa', 'Pregunta al socio', 'Bloqueo']
export const IMPACTO = { hoy: 'El socio reclama al día siguiente, cuando el dinero ya salió', agentes: 'La estafa se detiene en segundos, antes de que salga el dinero' }

export const SOCIO = 'Patricio Xavier Luna'

/** El caso, contado antes de empezar para que el público sepa qué va a ver. */
export const CASO = {
  titulo: 'El caso: intentan vaciar la cuenta de un socio',
  texto: 'Son las 22:41. Un estafador consiguió la clave de Patricio y, desde otro celular, intenta sacar $3,800 de su cuenta. Patricio no lo sabe.',
}

export const RECIENTES = [
  { hora: '18:12', detalle: 'Pago de luz', canal: 'desde su celular de siempre', monto: '$46.30' },
  { hora: '19:05', detalle: 'Transferencia a un familiar', canal: 'desde su celular de siempre', monto: '$120.00' },
]

export const INTERCEPTADA = {
  id: 'TRX-9920418',
  monto: '$3,800.00',
  hora: '22:41',
  destino: 'Hacia una cuenta de otro banco que nunca había usado',
  senales: [
    { id: 'disp', titulo: 'Celular desconocido', detalle: 'Se conectó por primera vez hace 6 minutos' },
    { id: 'dest', titulo: 'Cuenta destino nueva', detalle: 'La agregaron hace 4 minutos' },
    { id: 'hora', titulo: 'Hora inusual', detalle: 'Nunca opera después de las 20:00' },
    { id: 'monto', titulo: 'Monto muy alto', detalle: 'Más de 30 veces lo que suele transferir' },
  ],
  /** Nivel de sospecha según cuántas señales lleva encontradas el agente. */
  sospecha: [
    { pct: 0, nivel: 'Sin señales' },
    { pct: 31, nivel: 'Baja' },
    { pct: 58, nivel: 'Media' },
    { pct: 79, nivel: 'Alta' },
    { pct: 94, nivel: 'Muy alta' },
  ],
}

export const ALERTA = 'Hola, Patricio. Le escribe la Cooperativa Politécnica. Alguien intenta transferir $3,800 de su cuenta a una cuenta nueva. El dinero aún no ha salido. ¿Fue usted?'

export const ACCIONES = [
  { id: 'bloqueo', titulo: 'Transferencia cancelada', detalle: 'Los $3,800 nunca salieron de la cuenta' },
  { id: 'canal', titulo: 'Celular desconocido desconectado', detalle: 'Se cerró su acceso y se suspendió la clave robada' },
]

export const TICKET = {
  id: 'TK-2026-55102',
  texto: 'Posible estafa detenida. El socio no reconoce la transferencia. Llamarlo para darle una clave nueva y revisar cómo le robaron la anterior.',
}
