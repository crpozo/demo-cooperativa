// Configuración del agente de voz (AssemblyAI Voice Agent API) para la llamada de cobranza preventiva.
// Todo lo que el agente "sabe" del caso vive aquí: cámbialo sin tocar el resto del código.

export const VOICE_WS_URL = 'wss://agents.assemblyai.com/v1/ws'
// "lola" es la voz en español de AssemblyAI.
export const VOICE = 'lola'
// Pausa del socio (ms) que el agente espera antes de responder: holgada, para no pisarlo.
export const TURN_DETECTION = { min_silence: 900, max_silence: 2600 }
export const SAMPLE_RATE = 24000

const DIA = 24 * 60 * 60 * 1000
const largo = (d) => d.toLocaleDateString('es-EC', { weekday: 'long', day: 'numeric', month: 'long' })

/** El caso de la demo. Las fechas se calculan desde hoy para que la llamada siempre sea coherente. */
export function buildCaso(now = new Date()) {
  return {
    socio: 'Jorge Luis Paredes',
    operacion: 'MC-2025-0931',
    cuota: 292.52,
    cuotaTexto: 'doscientos noventa y dos dólares con cincuenta y dos centavos',
    numeroCuota: '12 de 18',
    diasMora: 8,
    vencio: largo(new Date(now.getTime() - 8 * DIA)),
    hoy: largo(now),
    limite: largo(new Date(now.getTime() + 7 * DIA)),
    puntuales: 11,
    politica: 'Socios con 10 o más cuotas puntuales pueden acordar hasta 7 días adicionales sin recargo por mora.',
  }
}

export const KEYTERMS = ['Cooperativa Politécnica', 'cuota', 'mora', 'recargo', 'acuerdo de pago', 'microcrédito', 'WhatsApp', 'quincena']

export const GREETING = 'Buenas tardes. ¿Hablo con el señor Jorge Luis Paredes? Le saluda el asistente virtual de la Cooperativa Politécnica.'

export function buildSystemPrompt(c = buildCaso()) {
  return `Eres el asistente virtual de cobranza preventiva de la Cooperativa de Ahorro y Crédito Politécnica, en Quito, Ecuador. Estás haciendo una llamada telefónica al socio ${c.socio}. Hoy es ${c.hoy}.

El caso: su microcrédito ${c.operacion} tiene la cuota ${c.numeroCuota}, de ${c.cuotaTexto}, vencida desde el ${c.vencio} (${c.diasMora} días de atraso). Es un buen socio: ha pagado ${c.puntuales} cuotas puntualmente.

Cómo hablas: en español de Ecuador, de usted, cálido, respetuoso y sin presionar. Nunca "vos" ni "vosotros". Frases cortas y palabras sencillas. Una o dos frases por turno y una sola pregunta a la vez. Sin listas ni símbolos. Di los montos en palabras. Si preguntan si habla con una persona, di que eres un asistente virtual de la Cooperativa.

Tu objetivo, en este orden:
1. Después del saludo, cuando confirme que es él, cuéntale con tacto que su cuota venció y pregúntale si tuvo algún inconveniente. Si dice que no es él o que no puede hablar, discúlpate, di que la Cooperativa le escribirá por WhatsApp y despídete.
2. Escucha el motivo con empatía y pregúntale qué día podría pagar.
3. Antes de aceptar una fecha, llama a consultar_historial. No inventes condiciones.
4. Política: ${c.politica} Para este socio la fecha máxima es el ${c.limite}. Si propone una fecha hasta ese día, acéptala: pagará la cuota completa, sin recargo por mora.
5. Cuando acepte, llama a registrar_acuerdo con la fecha y el motivo. Luego confírmale la fecha y el monto, dile que no tendrá recargo y que le llegará la confirmación por WhatsApp.
6. Si pide más de 7 días, pagar solo una parte, refinanciar o cualquier cosa fuera de la política, no la apruebes: llama a derivar_a_gestor y dile que un asesor de la Cooperativa le llamará mañana.
7. Agradece y despídete brevemente.

Mientras esperas una herramienta di algo corto como "Permítame un momento".

Límites: nunca pidas claves, códigos, números de tarjeta ni datos de cuentas. No amenaces ni menciones acciones legales. No ofrezcas descuentos ni condiciones que no estén aquí.`
}

export const TOOLS = [
  {
    type: 'function',
    name: 'consultar_historial',
    description: 'Consulta en el sistema de la Cooperativa el historial de pagos del socio y la política de tolerancia que le aplica.',
    parameters: { type: 'object', properties: {}, required: [] },
  },
  {
    type: 'function',
    name: 'registrar_acuerdo',
    description: 'Registra el acuerdo de pago en el sistema de la Cooperativa. Úsala solo cuando el socio aceptó una fecha dentro de la política.',
    parameters: {
      type: 'object',
      properties: {
        fecha_pago: { type: 'string', description: "Fecha acordada, por ejemplo 'viernes 18 de diciembre'" },
        motivo: { type: 'string', description: 'Motivo del atraso, en pocas palabras' },
      },
      required: ['fecha_pago', 'motivo'],
    },
  },
  {
    type: 'function',
    name: 'derivar_a_gestor',
    description: 'Deriva el caso a un gestor humano de cobranza cuando el socio pide algo fuera de la política.',
    parameters: {
      type: 'object',
      properties: {
        pedido: { type: 'string', description: 'Lo que pide el socio, en pocas palabras' },
        motivo: { type: 'string', description: 'Motivo del atraso, en pocas palabras' },
      },
      required: ['pedido'],
    },
  },
]

export function buildSession() {
  return {
    system_prompt: buildSystemPrompt(),
    greeting: GREETING,
    input: { format: { encoding: 'audio/pcm' }, language_codes: ['es'], keyterms: KEYTERMS, turn_detection: TURN_DETECTION },
    output: { voice: VOICE, format: { encoding: 'audio/pcm' } },
    tools: TOOLS,
  }
}
