import { cuotaMensual, fmtUSD } from '../lib/format.js'

const cuotaVehicular = fmtUSD(cuotaMensual(18000, 11.5, 48), true)

export const SOCIOS = [
  {
    id: 'paredes',
    nombre: 'María Elena Paredes',
    perfil: 'Docente · socia desde 2016',
    tipo: 'Alerta de fuga',
    prioridad: 'Riesgo alto',
    tone: 'crimson',
    senal: 'Dejó de acreditar su rol hace 2 meses y transfirió $3,200 a otra entidad.',
    indicador: { label: 'Probabilidad de fuga', value: '84%' },
    evidencias: [
      { dato: 'Última acreditación de rol', valor: '30 sep 2026' },
      { dato: 'Transferencia saliente', valor: '$3,200.00' },
      { dato: 'Saldo actual vs. promedio', valor: '$410 / $2,850' },
      { dato: 'Productos vigentes', valor: 'Ahorro a la vista' },
    ],
    canal: 'Guion de llamada',
    oferta: 'Ahorro Programado / Ahorro Ideal (hasta 8%) o Plazo Fijo (hasta 7.2%)',
    notaInterna: 'No mencionar la transferencia ni la acreditación del rol: son datos de uso interno.',
    mensaje: `GUION DE LLAMADA · Retención

Apertura
«Buenos días, María Elena. Le saluda [nombre del asesor] de la Cooperativa Politécnica. ¿Tiene dos minutos? La llamo porque lleva diez años con nosotros y quiero asegurarme de que le estamos sirviendo bien.»

Escuchar primero
«¿Cómo ha sido su experiencia con la cooperativa en estos últimos meses? ¿Hay algo que podamos mejorar?»

Propuesta
«Por su trayectoria como socia quiero comentarle dos opciones: el Ahorro Programado, que paga hasta 8% anual con aportes mensuales desde su cuenta, y la Inversión a Plazo Fijo, desde $100 y hasta 7.2% anual.»

Cierre
«Si le parece, le envío el detalle por WhatsApp y agendamos una cita en la Matriz, en la Av. Toledo y Madrid, cuando le quede cómodo.»`,
  },
  {
    id: 'tipan',
    nombre: 'Luis Fernando Tipán',
    perfil: 'Ingeniero independiente · socio desde 2019',
    tipo: 'Oportunidad de captación',
    prioridad: 'Prioridad media',
    tone: 'brand',
    senal: 'Mantiene un saldo ocioso de $9,400 en ahorro a la vista desde hace 45 días.',
    indicador: { label: 'Saldo sin rendimiento', value: '$9,400' },
    evidencias: [
      { dato: 'Saldo a la vista', valor: '$9,400.00' },
      { dato: 'Días sin movimiento relevante', valor: '45' },
      { dato: 'Gasto mensual promedio', valor: '$1,150.00' },
      { dato: 'Inversiones vigentes', valor: 'Ninguna' },
    ],
    canal: 'WhatsApp',
    oferta: 'Inversión a Plazo Fijo (desde $100, hasta 7.2% anual) o Ahorro Programado / Ahorro Ideal (hasta 8%)',
    notaInterna: 'Sugerir invertir $7,000 y dejar $2,400 de liquidez (2 meses de gasto).',
    mensaje: `Hola, Luis Fernando. Le saluda [nombre del asesor] de la Cooperativa Politécnica.

Vimos que tiene fondos disponibles en su cuenta de ahorros y queremos que le rindan más. Dos opciones que puede abrir hoy mismo:

• Inversión a Plazo Fijo: desde $100, con tasa de hasta 7.2% anual. Por ejemplo, $7,000 a 12 meses generarían hasta $504 de interés.
• Ahorro Programado / Ahorro Ideal: aportes mensuales con tasa de hasta 8% anual.

Su dinero sigue en su cooperativa y usted elige el plazo. ¿Le envío una simulación con el monto que prefiera?`,
  },
  {
    id: 'villacis',
    nombre: 'Ing. Andrés Villacís',
    perfil: 'Microempresario · socio desde 2020',
    tipo: 'Oportunidad de colocación',
    prioridad: 'Prioridad media',
    tone: 'emerald',
    senal: '24 cuotas pagadas puntualmente y capacidad de pago libre.',
    indicador: { label: 'Cuotas puntuales', value: '24 / 24' },
    evidencias: [
      { dato: 'Microcrédito vigente', valor: '$8,000 · saldo $2,100' },
      { dato: 'Días de atraso acumulados', valor: '0' },
      { dato: 'Capacidad de pago libre', valor: '$520.00 / mes' },
      { dato: 'Scoring transaccional', valor: '811' },
    ],
    canal: 'WhatsApp',
    oferta: 'Crédito Vehicular preaprobado (11.50%) o ampliación de microcrédito',
    notaInterna: 'Preaprobación sujeta a verificación final y avalúo del vehículo.',
    mensaje: `Hola, Ing. Villacís. Le saluda [nombre del asesor] de la Cooperativa Politécnica.

Gracias por sus 24 cuotas pagadas a tiempo. Por su buen historial tiene dos opciones preaprobadas:

• Crédito Vehicular al 11.50% anual. Por ejemplo, $18,000 a 48 meses con cuota aproximada de ${cuotaVehicular}.
• Ampliación de su microcrédito actual, con el mismo proceso ágil que ya conoce.

La preaprobación está sujeta a verificación final. ¿Prefiere que le llame o le envío los requisitos por este medio?`,
  },
]

export const scriptComercial = (s) => ({
  agent: 'Agente Comercial',
  title: `Generar acción comercial · ${s.nombre}`,
  hitl: {
    text: 'El mensaje no se envía al socio. Queda en la bandeja del asesor, que lo revisa, lo ajusta y decide si contactar.',
    signer: 'Asesor Comercial',
  },
  steps: [
    { label: 'Consultar posición y movimientos del socio', tool: 'Core Bancario', ms: 600, result: `${s.evidencias.length} señales`, cite: { source: 'Core · posición consolidada', excerpt: s.evidencias.map((e) => `${e.dato}: ${e.valor}`).join(' · ') } },
    { label: 'Clasificar la señal y su prioridad', tool: 'Motor de Señales', ms: 700, result: s.tipo },
    { label: 'Seleccionar productos con condiciones vigentes', tool: 'Tarifario Vigente', ms: 600, result: '2 productos', cite: { source: 'Tarifario COAC Politécnica (ilustrativo)', excerpt: 'Plazo Fijo: desde USD 100, hasta 7.2% anual · Ahorro Programado / Ahorro Ideal: hasta 8% anual · Crédito Vehicular: 11.50% anual.' } },
    { label: 'Verificar consentimiento de contacto', tool: 'Core Bancario', ms: 400, result: 'Autorizado' },
    { label: `Redactar ${s.canal === 'WhatsApp' ? 'mensaje de WhatsApp' : 'guion de llamada'}`, tool: 'Redactor Comercial', ms: 1000, result: 'Borrador listo' },
  ],
})
