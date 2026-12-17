import { useMemo } from 'react'
import { ArrowRight, CircleAlert, FileStack, MessagesSquare, ScanLine, UserRoundCheck } from 'lucide-react'
import { usd } from '../../tienda/calc/finanzas.js'
import { resultados } from '../../tienda/demo/resultados.js'
import { useTienda } from '../../tienda/estado/TiendaContext.jsx'
import { ESTADOS, bandeja, resumenBandeja, solicitudAndres, solicitudCarlos } from '../datos/solicitudes.js'
import { href } from '../rutas.js'
import { PROCESOS } from './menu.js'
import { Responsable } from './Solicitudes.jsx'

const Indicador = ({ etiqueta, valor, detalle, ruta }) => (
  <a href={href(ruta)} className="group block border-line bg-white px-5 py-4 transition-colors hover:bg-[#F9FAFB]" data-indicador-operativo>
    <p className="text-[13.5px] text-muted">{etiqueta}</p>
    <p className="num mt-1 text-[28px] font-semibold leading-none tracking-tight text-ink">{valor}</p>
    <p className="mt-2 text-[13px] text-muted group-hover:text-brand">{detalle}</p>
  </a>
)

/** Inicio de Gestión interna: actividad del día, tareas y accesos a los procesos automatizados. */
export default function Inicio() {
  const { s } = useTienda()
  const r = useMemo(() => resumenBandeja(s), [s.demo])
  const res = useMemo(() => resultados({ params: s.demo.params, andres: s.demo.solicitud }), [s.demo])
  const andres = solicitudAndres(s)
  const carlos = solicitudCarlos()
  const porEstado = useMemo(() => {
    const xs = bandeja(s)
    return ESTADOS.map((e) => ({ e, n: xs.filter((x) => x.estado === e).length })).filter((x) => x.n)
  }, [s.demo])
  const max = Math.max(...porEstado.map((x) => x.n))

  const tareas = [
    { icono: UserRoundCheck, titulo: `Revisar la solicitud de ${andres.socio}`, detalle: `${andres.ref} · ${andres.producto} · ${usd(andres.monto)}`, oficial: andres.oficial, ruta: andres.ruta, urgente: !andres.oficialAsignado },
    { icono: ScanLine, titulo: `Validar documentos de ${carlos.socio}`, detalle: `${carlos.ref} · dos diferencias por verificar`, oficial: carlos.oficial, ruta: carlos.ruta },
    { icono: CircleAlert, titulo: `${r.atrasadas} solicitudes con más de 48 horas sin atención`, detalle: `${r.incompletas} esperan documentos del socio · ${r.sinAsignar} sin oficial asignado`, ruta: '/gestion/solicitudes' },
    { icono: MessagesSquare, titulo: `${(res.solicitudes - res.derivadas).toLocaleString('es-EC')} solicitudes de campaña sin asesor`, detalle: 'Campaña de crédito vehicular por WhatsApp', ruta: '/gestion/resultados' },
  ]

  return (
    <div className="mx-auto max-w-[1560px] px-4 py-5 sm:px-6" data-gestion-inicio>
      <div className="grid overflow-hidden rounded-xl border border-line bg-line sm:grid-cols-2 xl:grid-cols-4 [&>*]:border-0" style={{ gap: 1 }}>
        <Indicador etiqueta="Solicitudes en trámite" valor={r.total.toLocaleString('es-EC')} detalle={`${usd(r.monto)} solicitados`} ruta="/gestion/solicitudes" />
        <Indicador etiqueta="Pendientes de revisión" valor={r.pendientes} detalle={`${r.sinAsignar} sin oficial asignado`} ruta="/gestion/solicitudes" />
        <Indicador etiqueta="Más de 48 h sin atención" valor={r.atrasadas} detalle={`${r.comite} en comité · ${r.porDesembolsar} por desembolsar`} ruta="/gestion/solicitudes" />
        <Indicador etiqueta="Respuestas de la campaña" valor={res.respuestas.toLocaleString('es-EC')} detalle={`${res.solicitudes} solicitudes · ${res.derivadas} derivadas`} ruta="/gestion/resultados" />
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <section className="rounded-xl border border-line bg-white" aria-label="Tareas pendientes">
          <h2 className="border-b border-line px-5 py-3 text-[16px] font-semibold text-ink">Tareas pendientes</h2>
          <ul className="divide-y divide-line">
            {tareas.map((t) => (
              <li key={t.titulo}>
                <a href={href(t.ruta)} className="group flex items-center gap-4 px-5 py-3.5 transition-colors hover:bg-[#F9FAFB]" data-tarea>
                  <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg ${t.urgente ? 'bg-[#FFF1C2] text-[#6B4E00]' : 'bg-subtle text-brand'}`}><t.icono size={17} strokeWidth={1.8} aria-hidden /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[15px] font-semibold text-ink">{t.titulo}</span>
                    <span className="num block truncate text-[13.5px] text-muted">{t.detalle}</span>
                  </span>
                  {t.oficial && <span className="hidden w-[190px] shrink-0 md:block"><Responsable oficial={t.oficial} compacto /></span>}
                  <ArrowRight size={16} className="shrink-0 text-zinc-400 transition-transform group-hover:translate-x-0.5 group-hover:text-brand" aria-hidden />
                </a>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-xl border border-line bg-white" aria-label="Solicitudes por estado">
          <h2 className="flex items-center gap-2 border-b border-line px-5 py-3 text-[16px] font-semibold text-ink"><FileStack size={16} className="text-muted" aria-hidden /> Solicitudes por estado</h2>
          <ul className="space-y-3 px-5 py-4">
            {porEstado.map(({ e, n }) => (
              <li key={e}>
                <span className="flex justify-between text-[14px]"><span className="text-ink">{e}</span><span className="num font-semibold text-ink">{n}</span></span>
                <span className="mt-1 block h-2 overflow-hidden rounded-full bg-subtle"><span className="block h-full rounded-full bg-brand" style={{ width: `${(n / max) * 100}%` }} /></span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className="mt-5 rounded-xl border border-line bg-white" aria-label="Procesos automatizados">
        <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3">
          <h2 className="text-[16px] font-semibold text-ink">Procesos automatizados</h2>
          <a href={href('/gestion/automatizaciones')} className="inline-flex items-center gap-1 text-[14px] font-semibold text-brand hover:underline">Ver todos <ArrowRight size={14} aria-hidden /></a>
        </div>
        <ul className="grid sm:grid-cols-2 xl:grid-cols-4">
          {PROCESOS.slice(0, 4).map((p) => (
            <li key={p.id} className="border-line px-5 py-4 sm:[&:nth-child(odd)]:border-r xl:border-r xl:last:border-r-0">
              <p className="text-[13px] font-semibold uppercase tracking-[0.05em] text-muted">{p.nombre}</p>
              {p.items.slice(0, 2).map((i) => (
                <a key={i.ruta} href={href(i.ruta)} className="mt-1.5 block text-[15px] font-medium text-brand hover:underline">{i.nombre}</a>
              ))}
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
