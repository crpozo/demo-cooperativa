// Datos ficticios del Centro de operaciones: socios, tipos de solicitud y sus flujos.
// Cada solicitud se genera con datos coherentes entre sí (la cuota sale del monto y el plazo,
// la intervención humana sale de los datos del caso, no de un sorteo aparte).

const NOMBRES = ['María José', 'Luis Fernando', 'Ana Lucía', 'Carlos Andrés', 'Rosa Elena', 'Diego Armando', 'Gabriela', 'Jorge Luis', 'Verónica', 'Segundo Manuel', 'Paola Andrea', 'Byron', 'Mercedes', 'Edison', 'Karina', 'Wilson', 'Daniela', 'Patricio', 'Lorena', 'Fausto', 'Nelly', 'Cristian', 'Mayra', 'Ángel', 'Blanca', 'Marco Vinicio', 'Silvia', 'Henry', 'Tatiana', 'Galo']
const APELLIDOS = ['Quishpe', 'Guamán', 'Chicaiza', 'Morales', 'Cevallos', 'Andrade', 'Tipán', 'Zambrano', 'Vera', 'Paredes', 'Cárdenas', 'Yánez', 'Toapanta', 'Benítez', 'Loor', 'Pilataxi', 'Narváez', 'Macías', 'Simbaña', 'Espinoza', 'Villacís', 'Caiza', 'Mendoza', 'Ordóñez', 'Tenesaca', 'Almeida', 'Sarango', 'Proaño', 'Chávez', 'Lema']
const CIUDADES = [['Quito', '17'], ['Guayaquil', '09'], ['Cuenca', '01'], ['Ambato', '18'], ['Riobamba', '06'], ['Loja', '11'], ['Ibarra', '10'], ['Manta', '13'], ['Latacunga', '05'], ['Santo Domingo', '23']]
const CANALES = ['WhatsApp', 'la agencia', 'la web', 'una llamada']
const TASA_CREDITO = 0.156 // tasa anual usada solo para calcular la cuota en la demostración
const TASA_PLAZO = { 90: 0.055, 180: 0.065, 360: 0.075 } // tasas referenciales de la demostración
export const DIAS_TOLERANCIA = 7 // misma regla simulada de la llamada de cobranza

const usd = (n, dec = 0) => `$${n.toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec })}`
const de = (r, lista) => lista[Math.floor(r() * lista.length)]
const entre = (r, a, b) => a + r() * (b - a)
const paso = (agente, accion, hecho, evidencia, r) => ({ agente, accion, hecho, evidencia, dur: entre(r, 5, 14) })

export const DEPARTAMENTOS = ['Crédito', 'Atención al socio', 'Inversiones', 'Cumplimiento', 'Operaciones', 'Cobranza']

/** Tipos de solicitud. `peso` reparte la carga; `primero` es quien la recibe. */
export const TIPOS = {
  credito: { label: 'Solicitud de crédito', depto: 'Crédito', peso: 18, primero: 'agente de atención' },
  consulta: { label: 'Consulta de socio', depto: 'Atención al socio', peso: 24, primero: 'agente de atención' },
  inversion: { label: 'Consulta de inversión', depto: 'Inversiones', peso: 12, primero: 'agente de atención' },
  documentos: { label: 'Verificación de documentos', depto: 'Cumplimiento', peso: 14, primero: 'agente documental' },
  actualizacion: { label: 'Actualización de datos', depto: 'Operaciones', peso: 12, primero: 'agente de atención' },
  cobranza: { label: 'Seguimiento de pago', depto: 'Cobranza', peso: 14, primero: 'agente de seguimiento' },
  revision: { label: 'Pedido de atención humana', depto: 'Atención al socio', peso: 6, primero: 'agente de atención' },
}

/** Reparte `n` solicitudes entre los tipos según su peso. Con una sola, muestra el flujo más completo. */
export function mezcla(n, r) {
  if (n === 1) return ['credito']
  const ids = Object.keys(TIPOS)
  const total = ids.reduce((s, id) => s + TIPOS[id].peso, 0)
  const out = ids.slice(0, Math.min(n, ids.length)) // con 10 o más aparecen todos los tipos
  while (out.length < n) {
    let x = r() * total
    out.push(ids.find((id) => (x -= TIPOS[id].peso) < 0) ?? ids[0])
  }
  return out
}

const GENERADORES = {
  credito(r) {
    const monto = 1500 + Math.floor(r() * 22) * 500
    const plazo = de(r, [12, 18, 24, 36])
    const i = TASA_CREDITO / 12
    const cuota = (monto * i) / (1 - (1 + i) ** -plazo)
    const ingreso = Math.round(entre(r, 650, 2400) / 10) * 10
    const relacion = Math.round((cuota / ingreso) * 100)
    const destino = de(r, ['capital de trabajo', 'compra de mercadería', 'arreglo del local', 'equipo para el negocio'])
    return {
      resumen: `${usd(monto)} a ${plazo} meses para ${destino}`,
      resultado: 'Decisión registrada por el asesor de crédito',
      humano: { despues: 4, motivo: 'Decisión del asesor de crédito', detalle: 'Los agentes preparan el expediente; aprobar o negar un crédito siempre lo decide una persona.' },
      pasos: [
        paso('atencion', 'Recibe la solicitud y los documentos', 'solicitud y documentos recibidos', [`Pedido: ${usd(monto)} a ${plazo} meses`, `Destino: ${destino}`, 'Documentos recibidos: cédula, RUC y estado de cuenta'], r),
        paso('documental', 'Lee la cédula, el RUC y el estado de cuenta', 'tres documentos leídos', ['Cédula: nombre y número legibles', 'RUC: actividad económica activa', `Estado de cuenta: depósitos promedio de ${usd(ingreso)} al mes`], r),
        paso('cumplimiento', 'Compara los datos entre documentos', 'datos comparados', ['Nombre y cédula coinciden en los tres documentos', 'Sin coincidencias en las listas de control de la demo'], r),
        paso('financiero', 'Calcula la capacidad de pago', 'capacidad de pago calculada', [`Cuota estimada: ${usd(cuota, 2)} (tasa de la demostración)`, `Ingreso observado: ${usd(ingreso)}`, `La cuota representa el ${relacion}% del ingreso`], r),
        paso('operaciones', 'Prepara el expediente en el sistema', 'expediente preparado', ['Expediente completo y listo para revisión', relacion > 40 ? 'Observación: la cuota supera el 40% del ingreso' : 'Sin observaciones'], r),
      ],
    }
  },
  consulta(r) {
    const tema = de(r, ['el saldo de su cuenta de ahorros', 'la fecha de su próxima cuota', 'los requisitos para un crédito', 'el horario de la agencia', 'un débito que no reconoce', 'cómo activar la banca móvil'])
    const reclamo = tema.includes('no reconoce')
    return {
      resumen: `Pregunta por ${tema}`,
      resultado: reclamo ? 'Reclamo atendido por un asesor' : 'Consulta respondida al socio',
      humano: reclamo ? { despues: 1, motivo: 'Reclamo por un débito no reconocido', detalle: 'Un reclamo sobre dinero del socio lo revisa un asesor.' } : null,
      pasos: [
        paso('atencion', 'Entiende la consulta del socio', 'consulta entendida', [`Tema: ${tema}`, reclamo ? 'Clasificada como reclamo' : 'Clasificada como consulta informativa'], r),
        paso('operaciones', 'Busca la información en el sistema', 'información encontrada', ['Consulta al sistema simulado de la Cooperativa', reclamo ? 'El débito aparece en los movimientos del socio' : 'Dato disponible para responder'], r),
        paso('atencion', 'Responde al socio', 'respuesta enviada', ['Respuesta enviada por el mismo canal'], r),
      ],
    }
  },
  inversion(r) {
    const monto = de(r, [1000, 2500, 5000, 8000, 12000, 20000, 35000])
    const dias = de(r, [90, 180, 360])
    const interes = (monto * TASA_PLAZO[dias] * dias) / 360
    const alto = monto >= 20000
    return {
      resumen: `Depósito a plazo de ${usd(monto)} a ${dias} días`,
      resultado: alto ? 'Atendida por un asesor de inversiones' : 'Simulación enviada al socio',
      humano: alto ? { despues: 1, motivo: 'Monto alto: lo atiende un asesor de inversiones', detalle: 'En esta demo, los depósitos desde $20,000 pasan a un asesor.' } : null,
      pasos: [
        paso('atencion', 'Entiende qué quiere invertir', 'pedido entendido', [`Monto: ${usd(monto)}`, `Plazo: ${dias} días`], r),
        paso('financiero', 'Simula el depósito a plazo', 'simulación calculada', [`Tasa referencial de la demostración: ${(TASA_PLAZO[dias] * 100).toFixed(1)}% anual`, `Interés estimado al vencimiento: ${usd(interes, 2)}`], r),
        paso('atencion', 'Envía la simulación al socio', 'simulación enviada', ['Simulación enviada por el mismo canal'], r),
      ],
    }
  },
  documentos(r) {
    const doc = de(r, ['cédula', 'planilla de luz', 'RUC', 'certificado de ingresos', 'papeleta de votación'])
    const estado = de(r, ['ok', 'ok', 'ok', 'vencido', 'ilegible'])
    return {
      resumen: `Validar ${doc}`,
      resultado: estado === 'ok' ? 'Documento validado' : 'Documento revisado por una persona',
      humano: estado === 'ok' ? null : { despues: 1, motivo: estado === 'vencido' ? `Documento vencido: ${doc}` : `Documento poco legible: ${doc}`, detalle: 'El agente no da por válido un documento dudoso.' },
      pasos: [
        paso('documental', `Lee el documento: ${doc}`, 'documento leído', [`Documento recibido: ${doc}`, estado === 'ilegible' ? 'Lectura con baja confianza: imagen borrosa' : 'Lectura con buena confianza'], r),
        paso('cumplimiento', 'Valida vigencia y coincidencia de datos', 'validación terminada', [estado === 'vencido' ? 'La fecha de vigencia ya pasó' : estado === 'ilegible' ? 'No se puede confirmar el número del documento' : 'Vigente y coincide con la ficha del socio'], r),
      ],
    }
  },
  actualizacion(r) {
    const campo = de(r, ['teléfono celular', 'dirección del domicilio', 'correo electrónico', 'correo y teléfono a la vez'])
    const doble = campo.includes('a la vez')
    return {
      resumen: `Cambiar ${campo}`,
      resultado: 'Ficha del socio actualizada',
      humano: doble ? { despues: 1, motivo: 'Cambia todos sus medios de contacto', detalle: 'Cambiar correo y teléfono juntos puede ser un intento de suplantación: lo confirma una persona.' } : null,
      pasos: [
        paso('atencion', 'Recibe el dato nuevo', 'dato nuevo recibido', [`Dato a cambiar: ${campo}`], r),
        paso('documental', 'Verifica el respaldo del cambio', 'respaldo verificado', [campo.includes('dirección') ? 'Planilla de servicio a nombre del socio' : 'Confirmación desde el contacto registrado', doble ? 'No queda ningún contacto anterior para confirmar' : 'Respaldo suficiente'], r),
        paso('operaciones', 'Actualiza la ficha en el sistema', 'ficha actualizada', ['Ficha actualizada en el sistema simulado', 'Cambio anotado en el historial del socio'], r),
      ],
    }
  },
  cobranza(r) {
    const cuota = Math.round(entre(r, 85, 420) * 100) / 100
    const atraso = 2 + Math.floor(r() * 18)
    const dias = de(r, [2, 3, 5, 7, 7, 10, 15])
    const fuera = dias > DIAS_TOLERANCIA
    return {
      resumen: `Cuota de ${usd(cuota, 2)} con ${atraso} días de atraso`,
      resultado: fuera ? 'Acuerdo definido por un gestor' : 'Compromiso de pago registrado',
      humano: fuera ? { despues: 1, motivo: `Pide ${dias} días: fuera de la regla`, detalle: `La regla simulada permite acordar hasta ${DIAS_TOLERANCIA} días. Más plazo lo decide un gestor.` } : null,
      pasos: [
        paso('seguimiento', 'Revisa la cuota y el historial de pagos', 'historial revisado', [`Cuota vencida: ${usd(cuota, 2)}`, `Atraso: ${atraso} días`, `Regla simulada: hasta ${DIAS_TOLERANCIA} días sin recargo`], r),
        paso('atencion', 'Contacta al socio y escucha su propuesta', 'propuesta recibida', [`El socio propone pagar en ${dias} días`, fuera ? 'La propuesta supera la regla' : 'La propuesta cumple la regla'], r),
        paso('operaciones', 'Registra el compromiso de pago', 'compromiso registrado', ['Compromiso registrado en el sistema simulado', 'Recordatorio programado un día antes'], r),
      ],
    }
  },
  revision(r) {
    const tema = de(r, ['una queja por la atención recibida', 'la muerte de un familiar titular', 'un trámite que no entiende', 'una negociación de su deuda'])
    return {
      resumen: `Quiere hablar con una persona por ${tema}`,
      resultado: 'Atendida por una persona',
      humano: { despues: 0, motivo: 'El socio pidió hablar con una persona', detalle: 'Cuando el socio lo pide, el agente no insiste: pasa el caso con el contexto.' },
      pasos: [paso('atencion', 'Recoge el pedido y resume el contexto', 'contexto resumido para la persona', [`Motivo: ${tema}`, 'Resumen preparado para quien atienda'], r)],
    }
  },
}

export function crearSolicitud(tipo, i, r) {
  const [ciudad, prov] = de(r, CIUDADES)
  const nombre = `${de(r, NOMBRES)} ${de(r, APELLIDOS)} ${de(r, APELLIDOS)}`
  const g = GENERADORES[tipo](r)
  return {
    id: `S-${String(i + 1).padStart(3, '0')}`,
    tipo,
    depto: TIPOS[tipo].depto,
    canal: de(r, CANALES),
    socio: {
      nombre,
      // Cédula ficticia y enmascarada: no corresponde a ninguna persona.
      cedula: `${prov}•••••${String(Math.floor(r() * 1000)).padStart(3, '0')}`,
      ciudad,
      numero: `${10000 + Math.floor(r() * 89999)}`,
      desde: 2009 + Math.floor(r() * 16),
    },
    ...g,
  }
}
