import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowRight, Columns3, Download, FolderOpen, MessageSquareText, Rows3, Search } from 'lucide-react'
import { usd } from '../calc/finanzas.js'
import { producto } from '../datos/catalogo.js'
import { personalizar } from '../motor/campana.js'
import { OFICIALES_COMERCIALES, agenciaDeOficial, cedulaSimulada, responsable } from '../../ecosistema/datos/entidades.js'
import { ETAPAS, nombreEtapa, oportunidades } from '../motor/oportunidades.js'
import * as E from '../estado/estado.js'
import { useTienda } from '../estado/TiendaContext.jsx'
import { descargarOportunidad, filasSimulacion } from '../pdfs.js'
import { Btn, Dato, Dialogo, Etiqueta, Nota, Panel, Segmento } from './base.jsx'
import Telefono from './Telefono.jsx'

const VISTAS = [{ id: 'embudo', nombre: 'Embudo', icono: Columns3 }, { id: 'tabla', nombre: 'Tabla', icono: Rows3 }]
const TONO = { autorizado: 'verde', asesor: 'verde', seguimiento: 'amarillo', cerrado: 'azul', 'sin-interes': 'rojo' }
const POR_PAGINA = 25
const HITO = { enviado: 'Recibió la campaña', entregado: 'Mensaje entregado', leido: 'Leyó el mensaje', respondio: 'Respondió', simulo: 'Simuló', autorizo: 'Autorizó contacto', asesor: 'Derivado a oficial', baja: 'Pidió la baja' }
const sel = 'h-10 rounded-lg border border-[#CBD5DF] bg-white px-3 text-[14.5px] text-ink outline-none focus:border-tn'
const valor = (o) => (o.tipo === 'ahorro' ? (o.sim?.aporte ? `${usd(o.sim.aporte)} al mes` : '—') : o.monto ? usd(o.monto) : '—')

function Ficha({ o, onClose }) {
  const { s, set, hacer, avisar, onSalir } = useTienda()
  const p = producto(o.productoId)
  const [nota, setNota] = useState('')
  const [fecha, setFecha] = useState('')
  const [chat, setChat] = useState(false)
  const [expediente, setExpediente] = useState(false)
  const foco = useRef(null)
  const c = E.campana(s, o.campanaId)
  useEffect(() => {
    if (s.ui.oppFoco === 'asesor') foco.current?.scrollIntoView({ block: 'center', behavior: 'smooth' })
  }, [s.ui.oppFoco])
  const asignar = (nombre) => {
    hacer(E.editarOportunidad, o.id, { asesor: nombre || null, ...(nombre && ['autorizado', 'simulacion'].includes(o.etapa) ? { etapa: 'asesor' } : {}) })
    if (nombre) avisar(`${nombre} recibió el caso con la conversación y la simulación.`)
  }
  const revisar = () => (o.convId ? set((x) => E.ir(x, 'conversaciones', { convId: o.convId, oppId: null })) : setChat(true))
  const guion = chat && !o.convId ? o.guion() : []
  const of = responsable({ asesor: o.asesor, n: o.socio.n })

  return (
    <Panel
      titulo={o.nombre}
      subtitulo={`${p?.nombre ?? 'Consulta general'}${o.ref ? ` · ${o.ref}` : ''}`}
      onClose={onClose}
      pie={
        <>
          <Btn variante="linea" tam="sm" icono={MessageSquareText} onClick={revisar} data-revisar>Revisar la conversación</Btn>
          <Btn variante="linea" tam="sm" icono={Download} onClick={() => descargarOportunidad(o)} data-exportar>Exportar resumen</Btn>
          {o.tipo === 'credito' && o.autorizado && <Btn tam="sm" icono={FolderOpen} onClick={() => setExpediente(true)} data-expediente>Continuar con el expediente</Btn>}
        </>
      }
    >
      <div data-ficha-oportunidad={o.id}>
        <div className="flex flex-wrap items-center gap-2">
          <Etiqueta tono={TONO[o.etapa] ?? 'neutro'}>{nombreEtapa(o.etapa)}</Etiqueta>
          <Etiqueta tono={o.autorizado ? 'verde' : 'neutro'}>{o.autorizado ? 'Contacto autorizado por el socio' : 'Sin autorización de contacto'}</Etiqueta>
        </div>
        <p className="mt-3 rounded-lg bg-[#F1F5F9] px-4 py-3 text-[15px] text-ink"><span className="font-semibold">Próxima acción: </span>{o.proxima}</p>

        <div className="mt-4 grid grid-cols-2 gap-3" data-responsable>
          <div className="rounded-lg border border-[#DCE3EA] p-3">
            <p className="text-[12.5px] text-muted">Oficial de cuenta</p>
            <p className="mt-0.5 text-[16px] font-bold text-ink" data-oficial>{of.nombre}</p>
            {!of.asignado && <p className="text-[12px] text-muted">Asignado por agencia</p>}
          </div>
          <div className="rounded-lg border border-[#DCE3EA] p-3">
            <p className="text-[12.5px] text-muted">Agencia</p>
            <p className="mt-0.5 text-[16px] font-bold text-ink" data-agencia>{of.agenciaNombre}</p>
          </div>
        </div>

        <div className="mt-4">
          {o.socio.id && <Dato k="Identificación" v={`${o.socio.id} · C.I. ${cedulaSimulada(o.socio.n)}`} />}
          <Dato k="Producto de interés" v={p?.nombre ?? '—'} />
          <Dato k="Origen" v={o.campana} />
          {o.cotizaciones?.length > 0 && <Dato k="Cotizaciones solicitadas" v={o.cotizaciones.map((x) => producto(x.productoId).nombre).join(', ')} />}
        </div>

        {o.eventos?.length > 0 && (
          <>
            <h3 className="mt-6 text-[16px] font-bold text-ink">Historial de interacciones</h3>
            <ol className="mt-2 flex flex-wrap gap-1.5" data-historial>
              {o.eventos.map((e) => <li key={e}><Etiqueta>{HITO[e] ?? e}</Etiqueta></li>)}
            </ol>
          </>
        )}

        <h3 className="mt-6 text-[16px] font-bold text-ink">Simulación</h3>
        {o.sim ? (
          <div className="mt-1" data-sim-oportunidad>
            {filasSimulacion(o.sim).map(([k, v]) => <Dato key={k} k={k} v={v} fuerte={/Cuota|Saldo final|Interés bruto/.test(k)} />)}
            <Nota className="mt-2">Simulación ilustrativa con tasa referencial. No es una aprobación ni una oferta.</Nota>
          </div>
        ) : (
          <Nota className="mt-1">El socio todavía no ha realizado una simulación.</Nota>
        )}

        <div ref={foco} className={`mt-6 rounded-xl p-4 transition-colors ${s.ui.oppFoco === 'asesor' ? 'bg-[#FFF8E1] ring-2 ring-ty' : 'bg-[#F1F5F9]'}`} data-asesor>
          <h3 className="text-[16px] font-bold text-ink">Derivación a un oficial</h3>
          {o.autorizado ? (
            <label className="mt-2 block">
              <span className="text-[14px] text-muted">Oficial que toma el caso</span>
              <select className={`${sel} mt-1 w-full`} value={o.asesor ?? ''} onChange={(e) => asignar(e.target.value)}>
                <option value="">Sin derivar</option>
                {OFICIALES_COMERCIALES.map((a) => <option key={a.id} value={a.nombre}>{a.nombre} · {agenciaDeOficial(a.id)}</option>)}
              </select>
            </label>
          ) : (
            <Nota className="mt-1">No se puede derivar: el socio no ha autorizado que le contacten.</Nota>
          )}
          <Nota className="mt-2">El oficial revisa el caso; la decisión de crédito corresponde siempre a la Cooperativa.</Nota>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="text-[14px] font-semibold text-ink">Etapa</span>
            <select className={`${sel} mt-1 w-full`} value={o.etapa} onChange={(e) => hacer(E.editarOportunidad, o.id, { etapa: e.target.value })} data-etapa>
              {ETAPAS.map((e) => <option key={e.id} value={e.id}>{e.nombre}</option>)}
            </select>
          </label>
          <form className="block" onSubmit={(e) => { e.preventDefault(); if (fecha) { hacer(E.editarOportunidad, o.id, { seguimiento: fecha, etapa: o.autorizado ? 'seguimiento' : o.etapa }); avisar('Seguimiento programado.') } }}>
            <label htmlFor="seg-fecha" className="text-[14px] font-semibold text-ink">Programar seguimiento</label>
            <span className="mt-1 flex gap-2">
              <input id="seg-fecha" type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} disabled={!o.autorizado} className={`${sel} min-w-0 flex-1`} />
              <Btn type="submit" variante="suave" disabled={!fecha || !o.autorizado}>Guardar</Btn>
            </span>
          </form>
        </div>

        <h3 className="mt-6 text-[16px] font-bold text-ink">Notas internas</h3>
        {o.notas.length > 0 && <ul className="mt-2 space-y-1.5">{o.notas.map((n, i) => <li key={i} className="rounded-lg bg-[#FFF8E1] px-3 py-2 text-[14.5px] text-ink">{n}</li>)}</ul>}
        <form className="mt-2 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (nota.trim()) { hacer(E.anotar, o.id, nota.trim()); setNota('') } }}>
          <input value={nota} onChange={(e) => setNota(e.target.value)} placeholder="Agregar una nota" aria-label="Nota interna" className={`${sel} min-w-0 flex-1`} data-nota />
          <Btn type="submit" variante="suave" disabled={!nota.trim()}>Agregar</Btn>
        </form>
      </div>

      {chat && (
        <Dialogo titulo={`Conversación de ${o.nombre}`} onClose={() => setChat(false)} ancho="max-w-[420px]">
          <Telefono compacto inactivo className="mx-auto h-[540px] w-full max-w-[340px]" mensajes={[...(c ? [{ de: 'agente', tipo: 'campana', img: c.img, titular: c.titular, texto: personalizar(c.mensaje, o.socio), hora: '10:14' }] : []), ...guion.map((m, i) => ({ de: m.de, tipo: 'texto', texto: m.texto, hora: `10:${20 + i}` })), ...(o.etapa === 'sin-interes' && !guion.length ? [{ de: 'socio', tipo: 'texto', texto: 'No recibir promociones', hora: '10:21' }, { de: 'agente', tipo: 'texto', texto: 'Listo. No volverás a recibir promociones por este medio.', hora: '10:21' }] : [])]} />
        </Dialogo>
      )}
      {expediente && (
        <Dialogo titulo="Expediente de crédito · vista previa" onClose={() => setExpediente(false)} ancho="max-w-[600px]" pie={<><Btn variante="linea" onClick={() => setExpediente(false)}>Cerrar</Btn><Btn icono={ArrowRight} onClick={() => onSalir()}>Abrir análisis documental</Btn></>}>
          <div data-expediente-previa>
            <p className="text-[15.5px] leading-relaxed text-ink">Así continuaría el caso de <strong>{o.nombre}</strong> en Solicitudes › Análisis documental, con los datos que ya entregó por WhatsApp.</p>
            <div className="mt-3">
              <Dato k="Socio" v={o.nombre} />
              <Dato k="Producto" v={p.nombre} />
              <Dato k="Monto a financiar" v={usd(o.monto)} />
              <Dato k="Plazo" v={o.plazo ?? '—'} />
              <Dato k="Cuota estimada" v={o.cuota ? usd(o.cuota, 2) : '—'} />
              <Dato k="Oficial de cuenta" v={of.nombre} />
              <Dato k="Agencia" v={of.agenciaNombre} />
            </div>
            <ol className="mt-4 space-y-2">
              {['Recepción y lectura de documentos', 'Validación de identidad y de ingresos', 'Análisis de capacidad de pago', 'Revisión de cumplimiento', 'Decisión del comité de crédito de la Cooperativa'].map((t, i) => (
                <li key={t} className="flex items-center gap-3 text-[15px] text-ink"><span className="num grid h-6 w-6 shrink-0 place-items-center rounded-full bg-[#E9EEF4] text-[13px] font-bold text-tn">{i + 1}</span>{t}</li>
              ))}
            </ol>
            <p className="mt-4 rounded-lg border-l-4 border-ty bg-[#FFF8E1] px-4 py-3 text-[14.5px] text-[#5C4300]">Vista previa: el expediente aún no existe y nada está aprobado. El caso que se muestra en el análisis documental pertenece a otro socio ficticio de la demostración, no a {o.nombre.split(' ')[0]}.</p>
          </div>
        </Dialogo>
      )}
    </Panel>
  )
}

const Tarjeta = ({ o, onAbrir }) => (
  <button type="button" onClick={() => onAbrir(o.id)} data-oportunidad={o.id} className={`block w-full rounded-lg border bg-white px-3 py-2.5 text-left transition-colors hover:border-tn/60 ${o.enVivo ? 'border-ty' : 'border-[#DCE3EA]'}`}>
    <span className="block truncate text-[14.5px] font-semibold text-ink">{o.nombre}</span>
    <span className="block truncate text-[13px] text-muted">{producto(o.productoId)?.nombre ?? 'Consulta general'}</span>
    {(o.monto || o.sim?.aporte) && <span className="num mt-1 block text-[14px] font-bold text-tn">{valor(o)}{o.cuota ? <span className="font-medium text-muted"> · {usd(o.cuota, 2)}/mes</span> : null}</span>}
    {o.asesor && <span className="mt-0.5 block truncate text-[12.5px] text-muted">Oficial: {o.asesor} · {agenciaDeOficial(o.asesor)}</span>}
  </button>
)

export default function Oportunidades({ titulo = 'Oportunidades' }) {
  const { s, set } = useTienda()
  const todas = useMemo(() => oportunidades(s), [s.campanas, s.convs, s.crm])
  const [q, setQ] = useState('')
  const [campana, setCampana] = useState('')
  const [etapa, setEtapa] = useState('')
  const [pagina, setPagina] = useState(0)
  const vista = s.ui.crmVista
  const ui = (c) => set((x) => ({ ...x, ui: { ...x.ui, ...c } }))
  const abrir = (id) => ui({ oppId: id, oppFoco: null })
  const lista = useMemo(() => {
    const t = q.trim().toLowerCase()
    // Primero las conversaciones atendidas en vivo y, después, la campaña más reciente.
    const orden = (o) => (o.enVivo ? -1 : s.campanas.length - s.campanas.findIndex((c) => c.id === o.campanaId))
    return todas
      .filter((o) => (!t || o.nombre.toLowerCase().includes(t) || o.ref?.toLowerCase().includes(t)) && (!campana || (campana === 'directa' ? !o.campanaId : o.campanaId === campana)))
      .sort((x, y) => orden(x) - orden(y))
  }, [todas, q, campana, s.campanas])
  const enTabla = etapa ? lista.filter((o) => o.etapa === etapa) : lista
  const paginas = Math.max(1, Math.ceil(enTabla.length / POR_PAGINA))
  const pag = Math.min(pagina, paginas - 1)
  const abierta = s.ui.oppId && todas.find((o) => o.id === s.ui.oppId)

  return (
    <div className="mx-auto max-w-[1720px] px-5 py-6 sm:px-8" data-oportunidades>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          {titulo && <h1 className="text-[30px] font-extrabold text-tn-deep">{titulo}</h1>}
          <p className={`${titulo ? 'mt-1' : ''} text-[16px] text-muted`}><span className="num font-semibold text-ink">{todas.length.toLocaleString('es-EC')}</span> socios con actividad comercial (respuestas y bajas); <span className="num font-semibold text-ink">{todas.filter((o) => o.autorizado).length.toLocaleString('es-EC')}</span> autorizaron que un asesor les contacte.</p>
        </div>
        <Segmento opciones={VISTAS} valor={vista} onChange={(v) => ui({ crmVista: v })} />
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <span className="flex h-10 min-w-[240px] items-center gap-2 rounded-lg border border-[#CBD5DF] bg-white px-3 focus-within:border-tn">
          <Search size={16} className="text-muted" aria-hidden />
          <input value={q} onChange={(e) => { setQ(e.target.value); setPagina(0) }} placeholder="Buscar por socio o referencia" aria-label="Buscar oportunidad" className="min-w-0 flex-1 bg-transparent text-[14.5px] outline-none" />
        </span>
        <select className={sel} aria-label="Campaña" value={campana} onChange={(e) => { setCampana(e.target.value); setPagina(0) }}>
          <option value="">Todas las campañas</option>
          {s.campanas.filter((c) => c.reloj > 0).map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
          <option value="directa">Consultas directas del catálogo</option>
        </select>
        {vista === 'tabla' && (
          <select className={sel} aria-label="Etapa" value={etapa} onChange={(e) => { setEtapa(e.target.value); setPagina(0) }}>
            <option value="">Todas las etapas</option>
            {ETAPAS.map((e) => <option key={e.id} value={e.id}>{e.nombre}</option>)}
          </select>
        )}
      </div>

      {lista.length === 0 && (
        <div className="mt-8 rounded-xl border border-dashed border-[#CBD5DF] bg-white p-10 text-center">
          <p className="titulo text-[20px] font-bold text-ink">Aún no hay oportunidades con ese criterio</p>
          <p className="mt-1 text-[15.5px] text-muted">Las oportunidades aparecen cuando los socios responden a una campaña o consultan un producto.</p>
        </div>
      )}

      {vista === 'embudo' && lista.length > 0 && (
        <div className="mt-5 overflow-x-auto pb-3" data-embudo>
          <div className="grid min-w-[1500px] grid-cols-8 gap-3">
            {ETAPAS.map((e) => {
              const xs = lista.filter((o) => o.etapa === e.id)
              return (
                <section key={e.id} className="min-w-0 rounded-xl bg-[#E9EEF4] p-2.5" data-etapa-col={e.id}>
                  <h2 className="flex min-h-[44px] items-start justify-between gap-2 px-1 pb-2 text-[14px] font-bold leading-tight text-ink">
                    <span>{e.nombre}</span>
                    <span className="num text-[15px] text-tn">{xs.length.toLocaleString('es-EC')}</span>
                  </h2>
                  <div className="space-y-2">
                    {xs.slice(0, 5).map((o) => <Tarjeta key={o.id} o={o} onAbrir={abrir} />)}
                    {xs.length > 5 && (
                      <button type="button" onClick={() => { setEtapa(e.id); setPagina(0); ui({ crmVista: 'tabla' }) }} className="w-full rounded-lg px-2 py-1.5 text-[13.5px] font-semibold text-tn hover:bg-white">
                        Ver los {xs.length.toLocaleString('es-EC')}
                      </button>
                    )}
                    {xs.length === 0 && <p className="px-1 pb-1 text-[13px] text-muted">Sin registros.</p>}
                  </div>
                </section>
              )
            })}
          </div>
        </div>
      )}

      {vista === 'tabla' && lista.length > 0 && (
        <div className="mt-5 overflow-x-auto rounded-xl border border-[#DCE3EA] bg-white" data-tabla>
          <table className="w-full min-w-[1120px] text-left text-[14.5px]">
            <thead className="bg-[#F1F5F9] text-[13px] text-muted">
              <tr>{['Socio', 'Producto', 'Origen', 'Etapa', 'Monto de interés', 'Cuota estimada', 'Oficial de cuenta · Agencia'].map((h) => <th key={h} className="px-4 py-2.5 font-semibold">{h}</th>)}</tr>
            </thead>
            <tbody>
              {enTabla.slice(pag * POR_PAGINA, (pag + 1) * POR_PAGINA).map((o) => (
                <tr key={o.id} onClick={() => abrir(o.id)} className="cursor-pointer border-t border-[#EEF2F5] hover:bg-[#F7F9FB]" data-oportunidad={o.id}>
                  <td className="px-4 py-2.5"><button type="button" className="font-semibold text-ink hover:text-tn">{o.nombre}</button>{o.ref && <span className="num block text-[12.5px] text-muted">{o.ref}</span>}</td>
                  <td className="px-4 py-2.5">{producto(o.productoId)?.nombre ?? '—'}</td>
                  <td className="max-w-[220px] truncate px-4 py-2.5 text-muted">{o.campana}</td>
                  <td className="px-4 py-2.5"><Etiqueta tono={TONO[o.etapa] ?? 'neutro'}>{nombreEtapa(o.etapa)}</Etiqueta></td>
                  <td className="num px-4 py-2.5 font-semibold">{valor(o)}</td>
                  <td className="num px-4 py-2.5">{o.cuota ? usd(o.cuota, 2) : '—'}</td>
                  <td className="px-4 py-2.5">{(() => { const r = responsable({ asesor: o.asesor, n: o.socio.n }); return <span className="block leading-tight"><span className={`block font-semibold ${r.asignado ? 'text-ink' : 'text-muted'}`}>{r.nombre}</span><span className="block text-[12.5px] text-muted">{r.agenciaNombre}</span></span> })()}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="flex items-center justify-between gap-3 border-t border-[#EEF2F5] px-4 py-2.5 text-[14px] text-muted">
            <span className="num">{enTabla.length.toLocaleString('es-EC')} registros · página {pag + 1} de {paginas}</span>
            <span className="flex gap-2">
              <Btn variante="linea" tam="sm" disabled={pag === 0} onClick={() => setPagina(pag - 1)}>Anterior</Btn>
              <Btn variante="linea" tam="sm" disabled={pag >= paginas - 1} onClick={() => setPagina(pag + 1)}>Siguiente</Btn>
            </span>
          </div>
        </div>
      )}
      <Nota className="mt-5">Socios, montos y oficiales son ficticios. Si nadie ha tomado el caso, se muestra el oficial asignado por agencia. Los montos son interés declarado en simulaciones: no son créditos aprobados ni desembolsos.</Nota>

      {abierta && <Ficha key={abierta.id} o={abierta} onClose={() => ui({ oppId: null, oppFoco: null })} />}
    </div>
  )
}
