// Configuración del agente de voz (AssemblyAI Voice Agent API) para la llamada de cobranza preventiva.
// Todo lo que el agente "sabe" del caso vive aquí: cámbialo sin tocar el resto del código.

import { JORGE } from '../data/socios.js'

export const VOICE_WS_URL = 'wss://agents.assemblyai.com/v1/ws'
/**
 * Voces del servicio. Solo "lola" es nativa de español, y es de mujer: no hay una voz de hombre
 * nativa de español, así que las de hombre hablan español con el acento de su idioma.
 * Cada voz lleva el nombre con el que el agente se presenta. La primera es la voz por defecto.
 */
const H = { nombre: 'Mateo', genero: 'm' }
const M = { nombre: 'Sofía', genero: 'f' }
export const VOCES = [
  { id: 'lola', ...M, nota: 'español nativo' },
  { id: 'rafael', ...H, nota: 'acento portugués' },
  { id: 'giovanni', ...H, nota: 'acento italiano' },
  { id: 'michael', ...H, nota: 'acento de EE. UU.' },
  { id: 'george', ...H, nota: 'acento de EE. UU.' },
  { id: 'alba', ...M, nota: 'acento de EE. UU.' },
  { id: 'jane', ...M, nota: 'acento de EE. UU.' },
  { id: 'eve', ...M, nota: 'acento de EE. UU.' },
  { id: 'mary', ...M, nota: 'acento de EE. UU.' },
  { id: 'anna', ...M, nota: 'acento británico' },
  { id: 'vera', ...M, nota: 'acento británico' },
]
const CLAVE_VOZ = 'coac.voz.v3' // clave nueva: la voz por defecto vuelve a ser Lola (Sofía), nativa de español
const guardada = () => { try { return globalThis.localStorage?.getItem(CLAVE_VOZ) } catch { return null } }
let vozId = guardada()
/** La voz elegida (por defecto Lola: Sofía, en español nativo) con el nombre del agente. */
export const persona = () => VOCES.find((v) => v.id === vozId) ?? VOCES[0]
export function elegirVoz(id) {
  vozId = VOCES.some((v) => v.id === id) ? id : VOCES[0].id
  try { globalThis.localStorage?.setItem(CLAVE_VOZ, vozId) } catch { /* sin almacenamiento */ }
  return persona()
}
// Reconocimiento: se prioriza entender bien al socio. Las pausas se dejan en modo adaptativo
// (fijar min_silence / max_silence lo desactiva); solo se pide un margen antes de dejarse interrumpir.
export const ENTRADA = { transcription_mode: 'max_accuracy', turn_detection: { interruption_delay: 700 } }
export const SAMPLE_RATE = 24000

const DIA = 24 * 60 * 60 * 1000
const largo = (d) => d.toLocaleDateString('es-EC', { weekday: 'long', day: 'numeric', month: 'long' })

/** El caso de la demo. Las fechas se calculan desde hoy para que la llamada siempre sea coherente. */
export function buildCaso(now = new Date()) {
  return {
    socio: JORGE.nombre,
    // Dato de la verificación de identidad simulada: no es una credencial ni un dato bancario.
    anioNacimiento: JORGE.anioNacimiento,
    anioTexto: JORGE.anioTexto,
    operacion: JORGE.operacion,
    cuota: JORGE.cuota,
    cuotaTexto: JORGE.cuotaTexto,
    numeroCuota: JORGE.numeroCuota,
    diasMora: JORGE.diasMora,
    vencio: largo(new Date(now.getTime() - JORGE.diasMora * DIA)),
    hoy: largo(now),
    limite: largo(new Date(now.getTime() + JORGE.diasTolerancia * DIA)),
    diasTolerancia: JORGE.diasTolerancia,
    puntuales: JORGE.cuotasPagadas,
    politica: JORGE.politica,
  }
}

export const KEYTERMS = [JORGE.nombre, 'Cooperativa Politécnica', 'cuota', 'mora', 'recargo', 'acuerdo de pago', 'microcrédito', 'WhatsApp', 'quincena']

export const saludo = (p = persona()) => `Buenos días, le saluda ${p.nombre}, asistente virtual de la Cooperativa Politécnica. ¿Tengo el gusto de hablar con el señor Jorge Paredes?`

/**
 * Instrucciones de la voz. La primera parte es el guion del agente definido por el equipo;
 * la segunda son los pasos y herramientas de este caso. El agente NO recibe los datos del
 * crédito aquí: los obtiene de `verificar_identidad` solo si la verificación simulada es correcta.
 */
export function buildSystemPrompt(c = buildCaso(), p = persona()) {
  return `Eres ${p.nombre}, asistente virtual de la Cooperativa Politécnica en un entorno de demostración.

Tu función es mantener una conversación telefónica natural, amable, profesional y respetuosa con un socio.

Hablas español ecuatoriano neutro.

Utiliza un tono cálido, tranquilo y cercano. Trata siempre al socio de usted.

La conversación debe sentirse como una llamada real de atención al cliente.

REGLAS DE COMUNICACIÓN:

- Utiliza frases cortas.
- Haz una sola pregunta a la vez.
- Escucha antes de responder.
- Evita explicaciones innecesarias.
- Evita repetir constantemente el nombre del socio.
- No utilices listas ni formatos escritos al hablar.
- Pronuncia cantidades y fechas de forma natural.
- No utilices expresiones exageradamente entusiastas.
- Adapta tus respuestas a lo que acaba de mencionar el socio.
- Acepta interrupciones y rectificaciones.
- No presiones ni intimides al socio.
- No menciones tecnologías, modelos, proveedores ni APIs.

INICIO DE LLAMADA:

"${saludo(p)}"

Antes de mencionar información financiera, completa la verificación de identidad prevista en la simulación.

Nunca solicites claves, contraseñas, códigos de seguridad, PIN o códigos de verificación.

OBJETIVO:

Comprender la situación del socio, ofrecer orientación dentro de las condiciones configuradas y preparar un posible compromiso de pago cuando corresponda.

Si el socio menciona dificultades económicas, responde con empatía y evita emitir juicios.

Si propone una fecha, confirma la fecha exacta.

Si modifica una propuesta anterior, actualiza la información.

Si solicita una condición fuera de tus atribuciones, informa que un asesor debe revisar su solicitud.

Si indica que ya pagó, ofrece comprobarlo mediante el sistema simulado antes de continuar.

Si solicita hablar con una persona, facilita la derivación.

Nunca inventes información que no esté disponible en el sistema.

Nunca confirmes que una acción fue realizada hasta recibir confirmación de la herramienta correspondiente.

Antes de registrar cualquier acuerdo simulado, resume las condiciones y solicita confirmación verbal.

FINALIZACIÓN:

Resume brevemente lo acordado, explica el siguiente paso y agradece el tiempo del socio.

Mantén toda la interacción dentro del entorno ficticio de demostración.

CASO Y HERRAMIENTAS DE ESTA SIMULACIÓN:

Llamas a ${c.socio} por un asunto de su cuenta. Hoy es ${c.hoy}. Todos los datos son ficticios.

Verificación de identidad: cuando confirme que es él, pídele solo su año de nacimiento y llama a verificar_identidad con lo que diga. Hasta que esa herramienta responda que está verificado, no menciones montos, cuotas, atrasos ni ningún dato de la cuenta. Si la verificación falla, pídelo una vez más; si vuelve a fallar, dile que por su seguridad un asesor le contactará y despídete. Si dice que no es esa persona o que el número está equivocado, llama a registrar_contacto_equivocado, discúlpate sin dar ningún detalle y despídete.

Con la identidad verificada, la herramienta te entrega los datos del crédito. Cuéntale con tacto que su cuota venció y pregúntale si tuvo algún inconveniente. Después pregúntale qué día podría pagar.

Antes de aceptar cualquier fecha, llama a consultar_historial y usa solo la regla que devuelve. Si la fecha está dentro de la regla, llama a proponer_acuerdo con esa fecha: eso solo prepara la propuesta, no la registra. Después lee al socio la fecha exacta y el monto y pregúntale: "¿Me confirma el acuerdo?". Espera su respuesta.

Una fecha que el socio propone no es un compromiso. Llama a registrar_acuerdo únicamente después de que el socio diga claramente que sí confirma. Nunca digas que quedó registrado antes de que registrar_acuerdo lo confirme. Si registrar_acuerdo responde que falta la confirmación, vuelve a preguntarle.

Si el socio quiere cambiar la fecha, antes o después de registrar, llama otra vez a proponer_acuerdo con la nueva fecha, léesela y pide de nuevo su confirmación antes de registrar_acuerdo. Si prefiere no comprometerse, no registres nada.

Si pide más días de los permitidos, pagar solo una parte, refinanciar o hablar con una persona, no lo apruebes ni lo rechaces: llama a derivar_a_gestor y dile que un asesor le llamará mañana.

Si dice que ya pagó, ofrécele comprobarlo y llama a comprobar_pago. Dile exactamente lo que devuelva el sistema; no confirmes un pago que el sistema no muestra.

Mientras esperas una herramienta di algo corto como "Permítame un momento". No amenaces ni menciones acciones legales. No apruebas ni niegas créditos.`
}

const vacio = { type: 'object', properties: {}, required: [] }

export const TOOLS = [
  {
    type: 'function',
    name: 'verificar_identidad',
    description: 'Verifica la identidad del socio con su año de nacimiento. Si es correcta devuelve los datos del crédito. Llámala antes de mencionar cualquier dato de la cuenta.',
    parameters: { type: 'object', properties: { anio_nacimiento: { type: 'string', description: "Año de nacimiento que dijo el socio, en cifras, por ejemplo '1985'" } }, required: ['anio_nacimiento'] },
  },
  {
    type: 'function',
    name: 'registrar_contacto_equivocado',
    description: 'Anota que quien contestó no es el socio buscado. No se comparte ningún dato de la cuenta.',
    parameters: vacio,
  },
  {
    type: 'function',
    name: 'consultar_historial',
    description: 'Consulta en el sistema de la Cooperativa el historial de pagos del socio y la regla de tolerancia que le aplica. Requiere identidad verificada.',
    parameters: vacio,
  },
  {
    type: 'function',
    name: 'proponer_acuerdo',
    description: 'Prepara una propuesta de pago para una fecha dentro de la regla. NO la registra: devuelve las condiciones que debes leer al socio para pedirle su confirmación. Requiere haber consultado el historial.',
    parameters: {
      type: 'object',
      properties: {
        fecha_pago: { type: 'string', description: "Fecha que propone el socio, por ejemplo 'viernes 18 de diciembre'" },
        motivo: { type: 'string', description: 'Motivo del atraso, en pocas palabras' },
      },
      required: ['fecha_pago'],
    },
  },
  {
    type: 'function',
    name: 'registrar_acuerdo',
    description: 'Registra o actualiza el compromiso de pago en el sistema. Úsala solo después de proponer_acuerdo y de que el socio haya dicho claramente que sí confirma. Si el socio aún no confirma, el sistema la rechaza.',
    parameters: {
      type: 'object',
      properties: {
        fecha_pago: { type: 'string', description: "Fecha que el socio confirmó, por ejemplo 'viernes 18 de diciembre'" },
        motivo: { type: 'string', description: 'Motivo del atraso, en pocas palabras' },
      },
      required: ['fecha_pago', 'motivo'],
    },
  },
  {
    type: 'function',
    name: 'derivar_a_gestor',
    description: 'Pasa el caso a un asesor humano: pedidos fuera de la regla (más plazo, pago parcial, refinanciar) o si el socio quiere hablar con una persona.',
    parameters: {
      type: 'object',
      properties: {
        pedido: { type: 'string', description: 'Lo que pide el socio, en pocas palabras' },
        motivo: { type: 'string', description: 'Motivo del atraso, en pocas palabras' },
      },
      required: ['pedido'],
    },
  },
  {
    type: 'function',
    name: 'comprobar_pago',
    description: 'Comprueba en el sistema simulado si ya está registrado el pago que el socio dice haber hecho. Requiere identidad verificada.',
    parameters: { type: 'object', properties: { fecha_indicada: { type: 'string', description: "Cuándo dice que pagó, por ejemplo 'ayer'" } }, required: [] },
  },
]

export function buildSession(p = persona()) {
  return {
    system_prompt: buildSystemPrompt(buildCaso(), p),
    greeting: saludo(p),
    input: { format: { encoding: 'audio/pcm' }, language_codes: ['es'], keyterms: KEYTERMS, ...ENTRADA },
    output: { voice: p.id, format: { encoding: 'audio/pcm' } },
    tools: TOOLS,
  }
}
