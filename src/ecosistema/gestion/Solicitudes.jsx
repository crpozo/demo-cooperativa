import { useMemo, useState } from 'react'
import { ArrowRight, ChevronRight, ScanLine, Search } from 'lucide-react'
import { usd } from '../../tienda/calc/finanzas.js'
import { useTienda } from '../../tienda/estado/TiendaContext.jsx'
import { Btn, Dato, Etiqueta, Nota, Panel } from '../../tienda/ui/base.jsx'
import { OFICIALES } from '../datos/entidades.js'
import { ESTADOS, SIN_ASIGNAR, bandeja } from '../datos/solicitudes.js'
import { href, ir } from '../rutas.js'

const POR_PAGINA = 20
const TONO = { 'Pendiente de revisión': 'amarillo', 'En análisis documental': 'azul', 'En análisis': 'neutro', 'Documentos incompletos': 'rojo', 'En comité de crédito': 'azul', 'Aprobada por desembolsar': 'verde' }
const PROXIMA = {
  'Pendiente de revisión': 'Revisar la solicitud y contactar al socio.',
  'En análisis documental': 'Validar los documentos extraídos y resolver las inconsistencias.',
  'En análisis': 'Completar el análisis de capacidad de pago.',
  'Documentos incompletos': 'Solicitar al socio los documentos que faltan.',
  'En comité de crédito': 'Esperar la decisión del comité de crédito.',
  'Aprobada por desembolsar': 'Coordinar la firma y el desembolso con el socio.',
}
const sel = 'h-10 rounded-lg border border-[#CBD5DF] bg-white px-3 text-[14.5px] text-ink outline-none focus:border-tn'

/** Oficial de cuenta responsable: el dato que la Cooperativa pidió ver en todo registro de crédito. */
export const Responsable = ({ oficial, nota, compacto }) => (
  <span className="block min-w-0 leading-tight">
    <span className={`block truncate font-semibold ${oficial === SIN_ASIGNAR ? 'text-[#8A5A00]' : 'text-ink'} ${compacto ? 'text-[14px]' : 'text-[14.5px]'}`}>{oficial}</span>
    {nota && <span className="block truncate text-[12.5px] text-muted">{nota}</span>}
  </span>
)

/** Horas sin atención, resaltadas cuando pasan de 48. */
const SinAtencion = ({ h }) => (h > 48 ? <span className="num font-semibold text-[#B42318]" title="Más de 48 horas sin atención">{h} h</span> : <span className="num text-muted">{h} h</span>)

function Ficha({ x, onClose }) {
  return (
    <Panel
      titulo={x.ref}
      subtitulo={`${x.socio} · ${x.producto}`}
      onClose={onClose}
      pie={<Btn variante="linea" tam="sm" icono={ScanLine} onClick={() => ir('/gestion/solicitudes/analisis')}>Ver el análisis documental con el agente</Btn>}
    >
      <div data-ficha-solicitud={x.ref}>
        <Etiqueta tono={TONO[x.estado]}>{x.estado}</Etiqueta>
        <p className="mt-3 rounded-lg bg-[#F1F5F9] px-4 py-3 text-[15px] text-ink"><span className="font-semibold">Próxima acción: </span>{PROXIMA[x.estado]}</p>
        <div className="mt-4 grid grid-cols-2 gap-3">
          <div className="rounded-lg border border-[#DCE3EA] p-3">
            <p className="text-[12.5px] text-muted">Oficial de cuenta responsable</p>
            <p className="mt-0.5 text-[16px] font-bold text-ink" data-oficial>{x.oficial}</p>
          </div>
          <div className="rounded-lg border border-[#DCE3EA] p-3">
            <p className="text-[12.5px] text-muted">Oficina</p>
            <p className="mt-0.5 text-[16px] font-bold text-ink" data-agencia>{x.oficina}</p>
          </div>
        </div>
        <div className="mt-4">
          <Dato k="Socio" v={`${x.socio} · ${x.socioId}`} />
          <Dato k="Producto" v={x.producto} />
          <Dato k="Monto solicitado" v={usd(x.monto)} />
          {x.plazo && <Dato k="Plazo" v={`${x.plazo} meses`} />}
          <Dato k="Origen" v={x.origen} />
          <Dato k="Días en trámite" v={x.dias} />
          <Dato k="Horas sin atención" v={`${x.horasSinAtencion} h`} />
        </div>
        <Nota className="mt-4">Registro ficticio de la cartera de demostración. La decisión de crédito corresponde al comité de la Cooperativa.</Nota>
      </div>
    </Panel>
  )
}

/**
 * Bandeja de solicitudes de crédito. Cada fila muestra el oficial responsable o «Sin asignar».
 * Las solicitudes de la demostración (Andrés y Carlos) abren su propio recorrido.
 */
export default function Solicitudes({ ruta }) {
  const { s } = useTienda()
  const todas = useMemo(() => bandeja(s), [s.demo])
  const [q, setQ] = useState('')
  const [estado, setEstado] = useState('')
  // Gerencia puede abrir la bandeja filtrada por un oficial (`?oficial=Nombre`).
  const [oficial, setOficial] = useState(ruta?.params.oficial ?? '')
  const [pagina, setPagina] = useState(0)
  const [abierta, setAbierta] = useState(null)
  const lista = useMemo(() => {
    const t = q.trim().toLowerCase()
    return todas.filter((x) => (!t || `${x.ref} ${x.socio} ${x.oficial}`.toLowerCase().includes(t)) && (!estado || x.estado === estado) && (!oficial || x.oficial === oficial))
  }, [todas, q, estado, oficial])
  const paginas = Math.max(1, Math.ceil(lista.length / POR_PAGINA))
  const pag = Math.min(pagina, paginas - 1)
  const filtro = (f) => (e) => {
    f(e.target.value)
    setPagina(0)
  }
  const abrir = (x) => (x.ruta ? ir(x.ruta) : setAbierta(x))

  return (
    <div className="tienda mx-auto max-w-[1560px] px-4 py-5 sm:px-6" data-solicitudes>
      <div className="flex flex-wrap items-center gap-3">
        <span className="flex h-10 min-w-[240px] flex-1 items-center gap-2 rounded-lg border border-[#CBD5DF] bg-white px-3 focus-within:border-tn sm:max-w-[360px]">
          <Search size={16} className="text-muted" aria-hidden />
          <input value={q} onChange={filtro(setQ)} placeholder="Referencia, socio u oficial" aria-label="Buscar solicitud" className="min-w-0 flex-1 bg-transparent text-[14.5px] outline-none" />
        </span>
        <select className={sel} aria-label="Estado" value={estado} onChange={filtro(setEstado)}>
          <option value="">Todos los estados</option>
          {ESTADOS.map((e) => <option key={e}>{e}</option>)}
        </select>
        <select className={sel} aria-label="Oficial de cuenta" value={oficial} onChange={filtro(setOficial)} data-filtro-oficial>
          <option value="">Todos los oficiales</option>
          {OFICIALES.map((o) => <option key={o.id}>{o.nombre}</option>)}
          <option>{SIN_ASIGNAR}</option>
        </select>
        <span className="num ml-auto text-[14px] text-muted">{lista.length.toLocaleString('es-EC')} solicitudes · {usd(lista.reduce((t, x) => t + x.monto, 0))}</span>
      </div>

      <div className="mt-4 overflow-x-auto rounded-xl border border-[#DCE3EA] bg-white">
        <table className="w-full min-w-[1080px] text-left text-[14.5px]">
          <thead className="bg-[#F1F5F9] text-[13px] text-muted">
            <tr>{['Referencia', 'Socio', 'Producto', 'Monto', 'Estado', 'Oficial de cuenta', 'Días', 'Sin atención', ''].map((h) => <th key={h} className="px-4 py-2.5 font-semibold">{h}</th>)}</tr>
          </thead>
          <tbody>
            {lista.slice(pag * POR_PAGINA, (pag + 1) * POR_PAGINA).map((x) => (
              <tr key={x.ref} onClick={() => abrir(x)} className={`cursor-pointer border-t border-[#EEF2F5] hover:bg-[#F7F9FB] ${x.ruta ? 'bg-[#FFFBEB]' : ''}`} data-solicitud={x.ref}>
                <td className="px-4 py-2.5"><button type="button" className="num whitespace-nowrap font-semibold text-tn hover:underline">{x.ref}</button><span className="block text-[12.5px] text-muted">{x.origen}</span></td>
                <td className="px-4 py-2.5"><span className="block font-semibold text-ink">{x.socio}</span><span className="num block text-[12.5px] text-muted">{x.socioId}</span></td>
                <td className="px-4 py-2.5">{x.producto}</td>
                <td className="num px-4 py-2.5 font-semibold">{usd(x.monto)}</td>
                <td className="px-4 py-2.5"><Etiqueta tono={TONO[x.estado]}>{x.estado}</Etiqueta></td>
                <td className="max-w-[220px] px-4 py-2.5"><Responsable oficial={x.oficial} nota={x.oficialAsignado || x.oficial === SIN_ASIGNAR ? null : 'Por cartera'} /></td>
                <td className="num px-4 py-2.5">{x.dias}</td>
                <td className="px-4 py-2.5"><SinAtencion h={x.horasSinAtencion} /></td>
                <td className="px-3 py-2.5 text-muted"><ChevronRight size={16} aria-hidden /></td>
              </tr>
            ))}
          </tbody>
        </table>
        {lista.length === 0 && <p className="px-4 py-8 text-center text-[15px] text-muted">No hay solicitudes con esos filtros.</p>}
        <div className="flex items-center justify-between gap-3 border-t border-[#EEF2F5] px-4 py-2.5 text-[14px] text-muted">
          <span className="num">Página {pag + 1} de {paginas}</span>
          <span className="flex gap-2">
            <Btn variante="linea" tam="sm" disabled={pag === 0} onClick={() => setPagina(pag - 1)}>Anterior</Btn>
            <Btn variante="linea" tam="sm" disabled={pag >= paginas - 1} onClick={() => setPagina(pag + 1)}>Siguiente</Btn>
          </span>
        </div>
      </div>
      <p className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-muted">
        <span>Solicitudes y personas ficticias. Las filas resaltadas abren el recorrido completo de la demostración.</span>
        <a href={href('/gestion/solicitudes/analisis')} className="inline-flex items-center gap-1 font-semibold text-tn hover:underline">Análisis documental <ArrowRight size={14} aria-hidden /></a>
      </p>
      {abierta && <Ficha x={abierta} onClose={() => setAbierta(null)} />}
    </div>
  )
}
