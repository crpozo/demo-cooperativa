import { useRef, useState } from 'react'
import { AlertTriangle, BadgeCheck, Check, ChevronLeft, ChevronRight, FileSearch, Lock, MessageCircle, ScanLine, UserCheck, X } from 'lucide-react'
import AgentHeader from '../components/Pipeline.jsx'
import CoreWindow from '../components/CoreWindow.jsx'
import Phone from '../components/Phone.jsx'
import CreditDoc from '../components/CreditDocs.jsx'
import { Analisis, CUOTA, FichaSolicitud, Hallazgo, Inspeccion, Resultado, SistemaCentral, duracionTexto, pendientes } from '../components/CreditScenes.jsx'
import { Pill } from '../components/ui.jsx'
import { useAgent, useAgentShell } from '../agent/AgentContext.jsx'
import { CAMPOS, CHAT, CORE, DATOS_SOLICITUD, DOCUMENTOS, ETAPAS, HALLAZGOS, MOVIMIENTOS, REQUISITOS, SOLICITUD, planillaDisponible } from '../data/credit.js'
import { fmtUSD } from '../lib/format.js'

const campo = (id) => CAMPOS.find((c) => c.id === id)
const CON_PLANILLA = planillaDisponible(REQUISITOS)
const FORMULARIO = CAMPOS.filter((c) => c.doc)
const ORIGEN = Object.fromEntries(DOCUMENTOS.map((d) => [d.id, d]))
const CORE_TABS = [{ id: 'exp', label: 'Datos del socio' }, { id: 'gar', label: 'Garantías' }, { id: 'his', label: 'Historial' }]
const CORE_INICIAL = { pantalla: 'buscar', busqueda: '', resultados: false, registros: 0, campos: {}, adjuntos: 0, obs: '', estado: null }
const ANALISIS_INICIAL = { meses: 0, lineas: false, calculo: 0, indicador: false }
const PREGUNTA = 'Encontramos información que requiere confirmación.'

/**
 * Caso de estudio en seis escenas: la solicitud, los documentos, las inconsistencias,
 * el análisis financiero, el expediente y el resultado. El agente prepara la solicitud;
 * nunca aprueba ni rechaza el crédito.
 */
export default function CreditTab() {
  const { reducido } = useAgentShell()
  const agent = useAgent('credito', { needs: 'forms' })
  const [escena, setEscena] = useState(1) // escena en pantalla
  const [alcanzada, setAlcanzada] = useState(1) // última escena a la que llegó el agente
  const [chat, setChat] = useState(CHAT.inicial)
  const [typing, setTyping] = useState(null)
  const [datos, setDatos] = useState(0)
  const [doc, setDoc] = useState('cedula')
  const [scan, setScan] = useState(false)
  const [cajas, setCajas] = useState({})
  const [valores, setValores] = useState({})
  const [listos, setListos] = useState({})
  const [hallazgos, setHallazgos] = useState(0)
  const [eleccion, setEleccion] = useState(null) // 'whatsapp' | 'asesor'
  const [resuelto, setResuelto] = useState(false)
  const [analisis, setAnalisis] = useState(ANALISIS_INICIAL)
  const [core, setCore] = useState(CORE_INICIAL)
  const [resumen, setResumen] = useState(0)
  const [auditoria, setAuditoria] = useState([])
  const [duracion, setDuracion] = useState(null)
  const [oficial, setOficial] = useState(null)
  const [inspeccion, setInspeccion] = useState(null) // id del documento abierto en la inspección
  const inicio = useRef(0)

  const anotar = (n, agente, texto) => setAuditoria((l) => [...l, { t: Date.now(), escena: n, agente, texto }])

  const play = () => {
    setEscena(1)
    setAlcanzada(1)
    setChat(CHAT.inicial)
    setTyping(null)
    setDatos(0)
    setDoc('cedula')
    setScan(false)
    setCajas({})
    setValores({})
    setListos({})
    setHallazgos(0)
    setEleccion(null)
    setResuelto(false)
    setAnalisis(ANALISIS_INICIAL)
    setCore(CORE_INICIAL)
    setResumen(0)
    setAuditoria([])
    setDuracion(null)
    setOficial(null)
    setInspeccion(null)
    inicio.current = Date.now()

    agent.start(async (a) => {
      /** Cambia de escena y deja un instante para que la nueva pantalla termine de entrar. */
      const abrir = async (n) => {
        setEscena(n)
        setAlcanzada((m) => Math.max(m, n))
        await a.wait(380)
      }
      const decir = async (mensajes, de) => {
        for (const m of mensajes) {
          setTyping(m.from)
          await a.wait(m.kind ? 420 : Math.min(1500, 500 + m.text.length * 7))
          setTyping(null)
          setChat((c) => [...c, m])
          await a.wait(de ?? 520)
        }
      }

      // ── Escena 1 · La solicitud ──
      await a.stage(1, 'El agente de atención lee la conversación con Carlos…')
      await abrir(1)
      await a.go('telefono', 'leyendo la conversación')
      await decir(CHAT.dialogo)
      for (const [i, d] of DATOS_SOLICITUD.entries()) {
        a.say(`Anotando: ${d.label.toLowerCase()}.`)
        a.transfer('telefono', `dato-${d.id}`)
        await a.go(`dato-${d.id}`, 'anotando')
        setDatos(i + 1)
        await a.wait(420)
      }
      anotar(1, 'atencion', 'Identificó la solicitud: $4,500 a 18 meses para mercadería de la papelería.')
      anotar(1, 'atencion', 'Recibió la cédula y el estado de cuenta de seis meses.')

      // ── Escena 2 · Revisión documental ──
      await a.stage(2, 'El agente documental abre los documentos de Carlos…', 'Carlos pide $4,500 a 18 meses para surtir su papelería. Envió su cédula y su estado de cuenta.')
      await abrir(2)
      for (const d of DOCUMENTOS) {
        const planilla = d.id === 'planilla'
        if (planilla && !CON_PLANILLA) {
          a.say('Planilla no disponible: falta el código dactilar o la autorización de datos.')
          await a.go('doc-planilla', 'sin acceso')
          setDoc(d.id)
          await a.wait(1200)
          continue
        }
        a.say(planilla ? 'Con la autorización de datos vigente, el agente consulta la planilla de luz…' : `Leyendo ${d.origen}…`)
        await a.go(`doc-${d.id}`, planilla ? 'consultando' : 'abriendo')
        await a.click()
        setDoc(d.id)
        setScan(true)
        await a.wait(850)
        // Los primeros datos se muestran con detalle; el resto se completa más rápido y sin ir y venir.
        await a.serie(d.campos, async (id, i, breve) => {
          const c = campo(id)
          a.say(`${c.label}: lo toma de ${d.origen} y lo escribe en el formulario.`)
          if (!breve) await a.go(`det-${id}`, 'leyendo')
          setCajas((s) => ({ ...s, [id]: true }))
          await a.wait(260)
          a.transfer(`det-${id}`, `campo-${id}`)
          await a.go(`campo-${id}`, 'escribiendo')
          await a.click()
          await a.type(c.valor, (v) => setValores((s) => ({ ...s, [id]: v })), 380)
          setListos((s) => ({ ...s, [id]: true }))
        }, d.id === DOCUMENTOS[0].id ? 2 : 1)
        setScan(false)
        anotar(2, 'documental', `Leyó ${d.origen} y copió ${d.campos.length} ${d.campos.length === 1 ? 'dato' : 'datos'} al formulario.`)
      }
      anotar(2, 'cumplimiento', 'Verificó que la autorización de tratamiento de datos está vigente.')

      // ── Escena 3 · Detección de inconsistencias ──
      await a.stage(3, 'El agente de cumplimiento compara los datos entre documentos…', 'Siete datos leídos de tres documentos y copiados al formulario. Cada uno indica de qué documento salió.')
      await abrir(3)
      for (const [i, h] of HALLAZGOS.entries()) {
        a.say(h.buscando)
        await a.go(`ev-${h.id}-a`, 'comparando')
        await a.wait(550)
        await a.go(`ev-${h.id}-b`, 'comparando')
        await a.wait(450)
        setHallazgos(i + 1)
        a.say(`${h.titulo}.`)
        anotar(3, 'cumplimiento', `Detectó una diferencia: ${h.titulo.toLowerCase()}.`)
        await a.wait(900)
      }
      a.hide()
      let opcion
      if (a.perms().auto) {
        // Sin pausas: pedir una aclaración no es una decisión de crédito, así que el agente la pide solo.
        a.say(PREGUNTA)
        await a.wait(1400)
        opcion = 'whatsapp'
      } else {
        opcion = await a.decision(PREGUNTA)
      }
      setEleccion(opcion)
      if (opcion === 'whatsapp') {
        a.say('El agente de atención vuelve a la conversación y pide una aclaración a Carlos…')
        await a.wait(500)
        await a.go('telefono', 'escribiendo a Carlos')
        await decir(CHAT.aclaracion.slice(0, 1), 900)
        anotar(3, 'atencion', 'Pidió a Carlos por WhatsApp que aclare el domicilio y los ingresos.')
        a.say('Carlos responde…')
        await decir(CHAT.aclaracion.slice(1, 2), 900)
        anotar(3, 'atencion', 'Carlos respondió: se mudó hace dos meses y parte de sus ventas son en efectivo.')
        await decir(CHAT.aclaracion.slice(2), 600)
        a.say('La explicación queda registrada. Los respaldos siguen pendientes.')
        await a.go('caso', 'actualizando el caso')
        setResuelto(true)
        await a.wait(1500)
        anotar(3, 'cumplimiento', 'Registró la explicación y mantuvo pendientes los dos respaldos documentales.')
      } else {
        a.say('Las dos diferencias quedan anotadas para que el asesor las verifique.')
        await a.go('caso', 'anotando para el asesor')
        setResuelto(true)
        await a.wait(1500)
        anotar(3, 'cumplimiento', 'Dejó las dos diferencias para verificación del asesor, sin consultar al socio.')
      }

      // ── Escena 4 · Análisis financiero ──
      await a.stage(
        4,
        'El agente financiero revisa seis meses de movimientos de la cuenta…',
        opcion === 'whatsapp' ? 'Carlos explicó las dos diferencias. Su explicación quedó registrada, pero los respaldos siguen pendientes.' : 'Las dos diferencias quedaron anotadas para que el asesor las verifique con el socio.',
      )
      await abrir(4)
      await a.go('grafico', 'leyendo movimientos')
      for (let i = 1; i <= MOVIMIENTOS.length; i++) {
        setAnalisis((s) => ({ ...s, meses: i }))
        await a.wait(300)
      }
      a.say('En la cuenta entran $1,085 al mes en promedio. Carlos declaró $1,200.')
      setAnalisis((s) => ({ ...s, lineas: true }))
      await a.wait(1700)
      a.say('Calcula la cuota con los depósitos que sí se pueden comprobar…')
      await a.go('calculo', 'calculando la cuota')
      for (let i = 1; i <= 4; i++) {
        setAnalisis((s) => ({ ...s, calculo: i }))
        await a.wait(520)
      }
      a.say('Explica el indicador ilustrativo: qué suma y qué resta.')
      await a.go('indicador', 'explicando')
      setAnalisis((s) => ({ ...s, indicador: true }))
      await a.wait(1700)
      anotar(4, 'financiero', 'Analizó seis meses de movimientos: depósitos promedio de $1,085 al mes.')
      anotar(4, 'financiero', `Estimó una cuota de ${fmtUSD(CUOTA, true)}, el 27% de los depósitos. No emitió ninguna decisión.`)

      // ── Escena 5 · Preparación del expediente ──
      await a.stage(5, 'El agente de operaciones abre el sistema de la Cooperativa…', `Cuota estimada de ${fmtUSD(CUOTA, true)}, el 27% de sus depósitos promedio. Es un análisis ilustrativo: la decisión es del asesor.`)
      await abrir(5)
      await a.go('core-buscar', 'buscando al socio')
      await a.click()
      await a.type(campo('cedula').valor, (v) => setCore((s) => ({ ...s, busqueda: v })), 500)
      await a.go('core-btn-buscar', 'buscando')
      await a.click()
      setCore((s) => ({ ...s, resultados: true }))
      await a.wait(500)
      await a.go('core-fila', 'abriendo el perfil')
      await a.click()
      setCore((s) => ({ ...s, pantalla: 'perfil' }))
      await a.wait(450)
      anotar(5, 'operaciones', 'Buscó a Carlos por su cédula y abrió su perfil de socio.')
      a.say('Revisa lo que la Cooperativa ya sabe de Carlos…')
      await a.go('core-registros', 'revisando registros')
      for (let i = 1; i <= CORE.registros.length; i++) {
        setCore((s) => ({ ...s, registros: i }))
        await a.wait(520)
      }
      anotar(5, 'operaciones', 'Revisó sus registros: cuenta de ahorros, aportaciones y un crédito anterior ya cancelado.')
      await a.go('core-nueva', 'abriendo la solicitud')
      await a.click()
      setCore((s) => ({ ...s, pantalla: 'solicitud' }))
      await a.wait(450)
      a.say('Completa los datos de la solicitud…')
      await a.serie(CORE.campos, async (f) => {
        await a.go(`core-${f.id}`, 'escribiendo')
        await a.click()
        await a.type(f.valor, (v) => setCore((s) => ({ ...s, campos: { ...s.campos, [f.id]: v } })), 380)
      })
      anotar(5, 'operaciones', `Completó ${CORE.campos.length} campos de la solicitud.`)
      a.say('Adjunta los tres documentos…')
      await a.go('core-adjuntos', 'adjuntando')
      for (let i = 1; i <= CORE.adjuntos.length; i++) {
        setCore((s) => ({ ...s, adjuntos: i }))
        await a.wait(420)
      }
      anotar(5, 'operaciones', 'Adjuntó la cédula, la planilla de luz y el estado de cuenta.')
      a.say('Escribe las observaciones para el asesor, con los pendientes…')
      await a.go('core-obs', 'escribiendo')
      await a.click()
      await a.type(CORE.observaciones[opcion], (v) => setCore((s) => ({ ...s, obs: v })), 1900)
      anotar(5, 'operaciones', 'Registró las observaciones y los requisitos pendientes.')
      await a.go('core-enviar', 'enviando a revisión')
      await a.click()
      setCore((s) => ({ ...s, estado: 'revision' }))
      await a.wait(900)
      anotar(5, 'operaciones', 'Dejó el expediente en revisión del asesor, sin decisión de crédito.')

      // ── Escena 6 · Resultado ──
      await a.stage(6, 'El agente de seguimiento resume el caso para el asesor…', 'Expediente completo en el sistema: datos, tres documentos adjuntos y observaciones.')
      await abrir(6)
      await a.go('resumen', 'resumiendo el caso')
      setDuracion(Date.now() - inicio.current)
      for (let i = 1; i <= 7; i++) {
        setResumen(i)
        await a.wait(240)
      }
      anotar(6, 'seguimiento', 'Entregó el resumen del caso y sus pendientes al asesor.')
      a.hide()
      a.awaiting('El caso está listo. La decisión es del asesor de crédito.', 6)
    })
  }

  const decidirAsesor = (id) => {
    setOficial(id)
    const textos = {
      revision: ['Tomó el caso para revisarlo.', 'El asesor tomó el caso para su revisión.'],
      informacion: ['Solicitó más información al socio.', 'El asesor pidió más información. Carlos ya fue avisado por WhatsApp (envío simulado).'],
      correcciones: ['Devolvió el caso para correcciones.', 'El asesor devolvió el caso para correcciones.'],
    }
    if (id === 'informacion') setChat((c) => [...c, CHAT.masInformacion])
    anotar(6, 'persona', textos[id][0])
    agent.finish(textos[id][1])
  }

  const ir = (n) => {
    if (!agent.running && n >= 1 && n <= alcanzada) setEscena(n)
  }
  const ctx = { campo, requisitos: REQUISITOS, shown: (id) => Boolean(cajas[id]) }
  const leidos = CAMPOS.filter((c) => c.doc === doc && cajas[c.id]).length
  const eligiendo = agent.phase === 'awaiting' && agent.state.stage === 3
  const puedeDecidir = agent.phase === 'awaiting' && agent.state.stage === 6
  const cifras = [
    { id: 'documentos', k: 'Documentos procesados', v: DOCUMENTOS.length },
    { id: 'campos', k: 'Campos completados', v: Object.keys(listos).length + Object.keys(core.campos).length },
    { id: 'inconsistencias', k: 'Inconsistencias identificadas', v: hallazgos, alerta: true },
    { id: 'aclaraciones', k: 'Aclaraciones solicitadas al socio', v: eleccion === 'whatsapp' ? 1 : 0 },
    { id: 'pendientes', k: 'Requisitos pendientes', v: pendientes(eleccion).length, alerta: true },
    { id: 'acciones', k: 'Acciones registradas', v: auditoria.length },
    { id: 'duracion', k: 'Duración de esta demostración, con sus pausas', v: duracion == null ? '—' : duracionTexto(duracion), ancho: true },
  ]

  return (
    <div className="space-y-4">
      <AgentHeader
        agent={agent}
        onPlay={play}
        title="Solicitud de microcrédito"
        description={
          <>
            {SOLICITUD.socio} · Socio N.º <span className="num">{SOLICITUD.numeroSocio}</span>{' '}
            {REQUISITOS.autorizacionDatos.vigente && (
              <Pill tone="green" icon={BadgeCheck} className="mx-0.5 align-middle">
                Autorización de datos vigente
              </Pill>
            )}{' '}
            · {SOLICITUD.producto} · <span className="num">{fmtUSD(SOLICITUD.monto)}</span> a <span className="num">{SOLICITUD.plazo}</span> meses
          </>
        }
        stages={ETAPAS}
      />

      <nav className="flex items-center gap-1 rounded-xl border border-line bg-white p-1.5" aria-label="Escenas del caso">
        <button type="button" onClick={() => ir(escena - 1)} disabled={agent.running || escena === 1} aria-label="Escena anterior" className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-muted transition-colors hover:bg-subtle hover:text-ink disabled:opacity-30">
          <ChevronLeft size={17} aria-hidden />
        </button>
        <ol className="no-scrollbar flex min-w-0 flex-1 items-center gap-1 overflow-x-auto">
          {ETAPAS.map((e, i) => {
            const n = i + 1
            const actual = n === escena
            const libre = n <= alcanzada && !agent.running
            return (
              <li key={e} className="min-w-0 flex-auto">
                <button
                  type="button"
                  onClick={() => ir(n)}
                  disabled={!libre}
                  aria-current={actual ? 'step' : undefined}
                  data-escena={n}
                  className={`flex h-9 w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-1 text-[13px] font-medium 2xl:gap-2 2xl:px-2 2xl:text-[14px] transition-colors duration-200 ${
                    actual ? 'bg-brand text-white' : n <= alcanzada ? 'text-ink hover:bg-subtle disabled:hover:bg-transparent' : 'text-zinc-400'
                  }`}
                >
                  <span className={`num grid h-5 w-5 shrink-0 place-items-center rounded-full text-[12px] font-semibold ${actual ? 'bg-white/20' : n < alcanzada ? 'bg-emerald-600 text-white' : 'bg-zinc-100 text-muted'}`}>
                    {n < alcanzada && !actual ? <Check size={12} strokeWidth={3} aria-hidden /> : n}
                  </span>
                  <span className="hidden truncate lg:inline">{e}</span>
                </button>
              </li>
            )
          })}
        </ol>
        <button type="button" onClick={() => ir(escena + 1)} disabled={agent.running || escena >= alcanzada} aria-label="Escena siguiente" className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-muted transition-colors hover:bg-subtle hover:text-ink disabled:opacity-30">
          <ChevronRight size={17} aria-hidden />
        </button>
      </nav>

      <div key={escena} className="escena-entra" data-escena-actual={escena}>
        {escena === 1 && (
          <div className="grid items-start gap-5 md:grid-cols-[minmax(0,320px)_minmax(0,1fr)] xl:grid-cols-[minmax(0,340px)_minmax(0,620px)] xl:justify-center">
            <div data-agent="telefono" className={`rounded-[36px] ${agent.on('telefono') ? 'agent-focus !rounded-[36px]' : ''}`}>
              <Phone name="Carlos Mendoza" initials="CM" status="socio · en línea" messages={chat} typing={typing} className="h-[540px] max-w-[340px]" />
            </div>
            <FichaSolicitud vistos={datos} agent={agent} />
          </div>
        )}

        {escena === 2 && (
          <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,400px)_minmax(0,1fr)] min-[1500px]:grid-cols-[minmax(0,480px)_minmax(0,1fr)]">
            <section data-zona="Documentos del socio" className="min-w-0 overflow-hidden rounded-xl border border-line bg-white">
              <div className="flex items-center justify-between gap-2 border-b border-line px-3 py-2">
                <p className="flex items-center gap-1.5 text-[15px] font-semibold text-ink">
                  <ScanLine size={15} strokeWidth={1.75} aria-hidden /> Documentos del socio
                </p>
                <button type="button" onClick={() => setInspeccion(doc)} disabled={agent.running} className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-line px-2.5 text-[13.5px] font-medium text-ink transition-colors hover:bg-subtle disabled:opacity-40">
                  <FileSearch size={14} aria-hidden /> Inspeccionar
                </button>
              </div>
              <div className="flex gap-1 border-b border-line bg-subtle p-1.5" role="tablist" aria-label="Documentos">
                {DOCUMENTOS.map((d) => (
                  <button
                    key={d.id}
                    role="tab"
                    aria-selected={d.id === doc}
                    data-agent={`doc-${d.id}`}
                    onClick={() => !agent.running && setDoc(d.id)}
                    className={`flex-auto whitespace-nowrap rounded-md px-2 py-1.5 text-[14px] font-medium transition-colors ${d.id === doc ? 'bg-white text-ink shadow-sm' : 'text-muted hover:text-ink'}`}
                  >
                    {d.id === 'planilla' && !CON_PLANILLA && <Lock size={10} className="mr-1 inline align-[-1px]" aria-hidden />}
                    {d.nombre}
                  </button>
                ))}
              </div>
              {doc === 'planilla' && (
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-line px-3 py-1.5 text-[13px] text-zinc-700" aria-label="Requisitos para usar la planilla">
                  <span className="text-[11.5px] uppercase tracking-wider text-muted">Requisitos</span>
                  <Requisito ok={Boolean(REQUISITOS.codigoDactilar)}>Código dactilar</Requisito>
                  <Requisito ok={Boolean(REQUISITOS.autorizacionDatos?.vigente)}>
                    Autorización de datos {REQUISITOS.autorizacionDatos?.vigente && <span className="num text-muted">· {REQUISITOS.autorizacionDatos.fecha}</span>}
                  </Requisito>
                </div>
              )}
              <div className="relative overflow-hidden bg-zinc-100 px-3 pb-4 pt-5">
                <div key={doc} className="animate-rise mx-auto max-w-[460px]">
                  <CreditDoc doc={doc} ctx={ctx} />
                </div>
                {scan && <span className="scan-line" aria-hidden />}
              </div>
              <p className="num border-t border-line px-3 py-2 text-[13.5px] text-muted">{leidos ? `${leidos} ${leidos === 1 ? 'dato leído' : 'datos leídos'} en este documento` : 'Los datos leídos se marcan sobre el documento'}</p>
            </section>

            <CoreWindow url={`core.coacpolitecnica.fin.ec/credito/${SOLICITUD.id}`} tabs={CORE_TABS} active="exp">
              <div className="grid grid-cols-6 gap-x-3 gap-y-3 p-4">
                {FORMULARIO.map((c) => {
                  const activo = agent.on(`campo-${c.id}`)
                  const listo = listos[c.id]
                  return (
                    <div key={c.id} className={c.ancho === 2 ? 'col-span-6' : 'col-span-3 xl:col-span-2'}>
                      <label htmlFor={`in-${c.id}`} className="whitespace-nowrap text-[13.5px] font-medium text-muted">
                        {c.label}
                      </label>
                      <input
                        id={`in-${c.id}`}
                        data-agent={`campo-${c.id}`}
                        value={valores[c.id] ?? ''}
                        onChange={(e) => setValores((s) => ({ ...s, [c.id]: e.target.value }))}
                        placeholder="—"
                        autoComplete="off"
                        className={`mt-1 h-10 w-full rounded-md border px-2.5 text-[15.5px] text-ink transition-colors duration-200 placeholder:text-zinc-300 focus:border-zinc-400 focus:outline-none ${c.mono ? 'num' : ''} ${activo ? 'agent-focus border-brand' : 'border-zinc-200 bg-white'}`}
                      />
                      <p className="mt-1 h-[18px] text-[13px] leading-[18px] text-muted">
                        {listo && (
                          <button type="button" onClick={() => !agent.running && setInspeccion(c.doc)} className="animate-rise inline-flex items-center gap-1.5 hover:text-ink" title="Ver el dato en el documento">
                            <span className="num grid h-4 w-4 place-items-center rounded-sm bg-brand text-[10.5px] font-semibold text-white">{c.n}</span>
                            Tomado de {ORIGEN[c.doc].origen}
                          </button>
                        )}
                      </p>
                    </div>
                  )
                })}
              </div>
              <p className="border-t border-line px-4 py-2.5 text-[13.5px] leading-snug text-muted">Cada dato indica de qué documento salió. La certeza de cada lectura se consulta en «Inspeccionar».</p>
            </CoreWindow>
          </div>
        )}

        {escena === 3 && (
          <div className="space-y-4">
            {hallazgos >= HALLAZGOS.length && (
              <div className="animate-rise flex flex-wrap items-center gap-x-5 gap-y-3 rounded-xl border-2 border-amber-400 bg-amber-50 px-5 py-4" role="alert" data-pregunta>
                <AlertTriangle size={30} className="shrink-0 text-amber-600" aria-hidden />
                <div className="min-w-0 flex-1 basis-[300px]">
                  <p className="text-[24px] font-semibold leading-tight text-ink">{PREGUNTA}</p>
                  <p className="mt-1 text-[15.5px] leading-snug text-amber-900">
                    {eleccion
                      ? eleccion === 'whatsapp'
                        ? 'Se pidió una aclaración a Carlos. Su respuesta no reemplaza los documentos de respaldo.'
                        : 'Se envió al asesor para que lo verifique con el socio.'
                      : 'El agente se detuvo. Elija cómo continuar.'}
                  </p>
                </div>
                {!eleccion && (
                  <div className="flex flex-wrap gap-2" role="group" aria-label="Cómo continuar">
                    <button type="button" disabled={!eligiendo} onClick={() => agent.resolve('whatsapp')} autoFocus className="inline-flex h-11 items-center gap-2 rounded-lg bg-brand px-4 text-[15.5px] font-semibold text-white transition-colors hover:bg-brand-dark disabled:cursor-not-allowed disabled:opacity-45">
                      <MessageCircle size={17} aria-hidden /> Solicitar aclaración por WhatsApp
                    </button>
                    <button type="button" disabled={!eligiendo} onClick={() => agent.resolve('asesor')} className="inline-flex h-11 items-center gap-2 rounded-lg border border-zinc-300 bg-white px-4 text-[15.5px] font-medium text-ink transition-colors hover:bg-subtle disabled:cursor-not-allowed disabled:opacity-45">
                      <UserCheck size={17} aria-hidden /> Enviar a revisión del asesor
                    </button>
                    <button type="button" disabled={agent.running} onClick={() => setInspeccion('cedula')} className="inline-flex h-11 items-center gap-2 rounded-lg border border-zinc-300 bg-white px-4 text-[15.5px] font-medium text-ink transition-colors hover:bg-subtle disabled:cursor-not-allowed disabled:opacity-45">
                      <FileSearch size={17} aria-hidden /> Inspeccionar documentos
                    </button>
                  </div>
                )}
              </div>
            )}
            <div className={`grid items-start gap-4 ${eleccion === 'whatsapp' ? 'lg:grid-cols-[minmax(0,1fr)_300px]' : ''}`}>
              <div data-zona="Evidencia comparada" data-agent="caso" className={`grid min-w-0 items-start gap-4 rounded-xl ${eleccion === 'whatsapp' ? '' : 'xl:grid-cols-2'} ${agent.on('caso') ? 'agent-focus' : ''}`}>
                {HALLAZGOS.map((h, i) => (
                  <Hallazgo key={h.id} h={h} visto={i < hallazgos} eleccion={eleccion} resuelto={resuelto} agent={agent} />
                ))}
              </div>
              {eleccion === 'whatsapp' && (
                <div data-agent="telefono" className={`animate-rise rounded-[36px] ${agent.on('telefono') ? 'agent-focus !rounded-[36px]' : ''}`}>
                  <Phone name="Carlos Mendoza" initials="CM" status="socio · en línea" messages={chat} typing={typing} className="h-[560px] max-w-[300px]" />
                </div>
              )}
            </div>
          </div>
        )}

        {escena === 4 && <Analisis paso={analisis} eleccion={eleccion} animar={!reducido} agent={agent} />}

        {escena === 5 && (
          <div className="mx-auto max-w-[1040px]">
            <SistemaCentral core={core} agent={agent} />
          </div>
        )}

        {escena === 6 && (
          <Resultado cifras={cifras} vistos={resumen} eleccion={eleccion} auditoria={auditoria} inicio={inicio.current} oficial={oficial} puedeDecidir={puedeDecidir} onOficial={decidirAsesor} onEscena={ir} agent={agent} />
        )}
      </div>

      <Inspeccion open={Boolean(inspeccion)} inicial={inspeccion ?? 'cedula'} onClose={() => setInspeccion(null)} />
    </div>
  )
}

function Requisito({ ok, children }) {
  return (
    <span className="flex items-center gap-1 whitespace-nowrap">
      {ok ? <Check size={12} strokeWidth={2.5} className="text-emerald-600" aria-label="Cumple" /> : <X size={12} strokeWidth={2.5} className="text-red-600" aria-label="Falta" />}
      {children}
    </span>
  )
}
