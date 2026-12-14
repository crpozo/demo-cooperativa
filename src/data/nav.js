import { AudioLines, BarChart3, ClipboardCheck, Landmark, ShieldAlert, ShieldCheck, Users } from 'lucide-react'

/** Navegación: dos secciones. `sub` es la sub-vista inicial de las pestañas que tienen dos escenas. */
export const NAV = [
  { id: 'credito', grupo: 'Core operativo', label: 'Crédito', icon: Landmark, badge: 1, rol: 'agente · crédito' },
  { id: 'cumplimiento', grupo: 'Core operativo', label: 'Cumplimiento', icon: ShieldCheck, badge: 2, rol: 'agente · uafe' },
  { id: 'operacion', grupo: 'Core operativo', label: 'Operación y Gerencia', icon: BarChart3, sub: 'conciliacion', rol: 'agente · operaciones' },
  { id: 'comercial', grupo: 'Core operativo', label: 'Comercial', icon: Users, badge: 3, rol: 'agente · comercial' },
  { id: 'cobranza', grupo: 'Expansión · Impacto', label: 'Cobranza y Voz', icon: AudioLines, sub: 'preventiva', rol: 'agente · cobranza' },
  { id: 'escudo', grupo: 'Expansión · Impacto', label: 'Escudo Anti-Estafas', icon: ShieldAlert, badge: 1, rol: 'agente · seguridad' },
  { id: 'campo', grupo: 'Expansión · Impacto', label: 'Campo y Comité', icon: ClipboardCheck, sub: 'visita', rol: 'agente · campo' },
]

export const GRUPOS = [...new Set(NAV.map((n) => n.grupo))]
