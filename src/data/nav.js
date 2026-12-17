import { Activity, AudioLines, BarChart3, Calculator, Building2, ClipboardCheck, Landmark, PhoneCall, ShieldAlert, ShieldCheck, Users } from 'lucide-react'

/** Navegación: dos secciones. `sub` es la sub-vista inicial de las pestañas que tienen dos escenas. */
export const NAV = [
  { id: 'credito', grupo: 'Core operativo', label: 'Crédito', icon: Landmark, rol: 'agente · crédito' },
  { id: 'agencias', grupo: 'Core operativo', label: 'Directorio de socios', icon: Building2, rol: 'agente · directorio' },
  { id: 'cumplimiento', grupo: 'Core operativo', label: 'Cumplimiento', icon: ShieldCheck, rol: 'agente · uafe' },
  { id: 'operacion', grupo: 'Core operativo', label: 'Operación y Gerencia', icon: BarChart3, sub: 'conciliacion', rol: 'agente · operaciones' },
  { id: 'centro', grupo: 'Core operativo', label: 'Centro de operaciones', icon: Activity, rol: 'agentes · operaciones' },
  { id: 'comercial', grupo: 'Core operativo', label: 'Comercial', icon: Users, rol: 'agente · comercial' },
  { id: 'llamada', grupo: 'Expansión · Impacto', label: 'Llamada en vivo', icon: PhoneCall, rol: 'agente · voz' },
  { id: 'cobranza', grupo: 'Expansión · Impacto', label: 'Cobranza y Voz', icon: AudioLines, sub: 'preventiva', rol: 'agente · cobranza' },
  { id: 'escudo', grupo: 'Expansión · Impacto', label: 'Escudo Anti-Estafas', icon: ShieldAlert, rol: 'agente · seguridad' },
  { id: 'campo', grupo: 'Expansión · Impacto', label: 'Campo e Indicadores', icon: ClipboardCheck, sub: 'visita', rol: 'agente · campo' },
  { id: 'impacto', grupo: 'Expansión · Impacto', label: 'Impacto en la cooperativa', corto: 'Impacto estimado', icon: Calculator, rol: 'estimación' },
]

export const GRUPOS = [...new Set(NAV.map((n) => n.grupo))]
