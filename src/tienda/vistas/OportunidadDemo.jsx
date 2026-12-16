import { useState } from 'react'
import { ArrowRight, Check, Download, FileText, MessageCircle, UserRoundCheck } from 'lucide-react'
import Logo from '../../components/Logo.jsx'
import { usd } from '../calc/finanzas.js'
import { ASESORES, registroSolicitud } from '../demo/escenario.js'
import { descargarComprobante, filasSolicitud } from '../demo/comprobante.js'
import { useTienda } from '../estado/TiendaContext.jsx'
import { AvatarAndres } from '../ui/Avatar.jsx'
import { Btn, Dialogo } from '../ui/base.jsx'
import { Avanzado } from '../ui/Controles.jsx'
import Oportunidades from '../ui/Oportunidades.jsx'

function Documento({ r, grande = false }) {
  return (
    <div className={`rounded-lg border border-[#DCE3EA] bg-white shadow-[0_10px_30px_-22px_rgba(8,43,73,0.6)] ${grande ? 'p-7' : 'p-5'}`} data-documento-solicitud>
      <div className="flex items-start justify-between gap-3 border-b border-[#E6EBF0] pb-3">
        <span className="rounded-md bg-tn-deep px-2.5 py-1.5"><Logo compact /></span>
        <span className="text-right">
          <span className="block text-[12.5px] text-muted">Solicitud de crédito vehicular</span>
          <span className="num block text-[15px] font-bold text-ink">{r.ref}</span>
        </span>
      </div>
      <dl className={`mt-2 ${grande ? 'text-[15px]' : 'text-[13.5px]'}`}>
        {filasSolicitud(r).slice(1).map(([k, v]) => (
          <div key={k} className="flex justify-between gap-3 border-b border-[#F0F3F6] py-1.5 last:border-0">
            <dt className="text-muted">{k}</dt>
            <dd className="num text-right font-semibold text-ink">{v}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-3 rounded-md bg-[#E7F6EC] px-3 py-2 text-[13px] font-semibold text-[#0B6B3A]">Confirmada por el socio por WhatsApp a las {r.hora}.</p>
      <p className="mt-2 text-[12px] text-muted">Documento de demostración con datos ficticios. No es una aprobación de crédito.</p>
    </div>
  )
}

/**
 * Oportunidades: el resultado de la conversación de Andrés, en un solo registro.
 * Si la conversación aún no termina, se muestra el escenario preparado con los mismos valores.
 */
export default function OportunidadDemo({ onIr }) {
  const { s, set, avisar, onSalir } = useTienda()
  const d = s.demo
  const preparado = !d.solicitud
  const r = d.solicitud ?? registroSolicitud(d.params)
  const [ver, setVer] = useState(false)
  const [menu, setMenu] = useState(false)
  const [todas, setTodas] = useState(false)

  const asignar = (asesor) => {
    setMenu(false)
    set((x) => ({ ...x, demo: { ...x.demo, solicitud: { ...(x.demo.solicitud ?? registroSolicitud(x.demo.params)), asesor, estado: `Asignada a ${asesor}` } } }))
    avisar(`${asesor} recibió la solicitud con la conversación y la simulación.`)
  }
  const hitos = [
    ['Recibió la campaña', '10:14', 'Tu próximo vehículo con Cooperativa Politécnica'],
    ['Respondió por WhatsApp', '10:15', '«Me interesa. ¿Me pueden ayudar a calcular la cuota?»'],
    ['Realizó una simulación', '10:18', `${usd(r.monto)} a ${r.plazo} meses · ${usd(r.cuota, 2)} al mes`],
    ['Confirmó su solicitud', r.hora, 'Confirmación expresa por WhatsApp'],
    ['Solicitud registrada', r.hora, r.ref],
    ...(r.asesor ? [[`Asignada a ${r.asesor}`, 'Ahora', 'El asesor continúa con el socio']] : []),
  ]
  const datos = [
    ['Monto solicitado', usd(r.monto)],
    ['Entrada', usd(r.entrada)],
    ['Plazo', `${r.plazo} meses`],
    ['Cuota estimada', usd(r.cuota, 2)],
    ['Valor del vehículo', usd(r.precio)],
    ['Origen', r.origen],
  ]

  return (
    <div className="flex flex-col px-4 pb-5 pt-4 lg:h-[calc(100dvh-56px)] lg:px-8" data-vista="oportunidades">
      <div className="flex flex-wrap items-end gap-x-6 gap-y-2">
        <div className="min-w-0">
          <h1 className="text-[28px] font-extrabold leading-tight text-tn-deep 2xl:text-[32px]">De una conversación a una solicitud</h1>
          <p className="mt-1 text-[17px] text-ink">El asesor recibe una solicitud preparada, con toda la información que el socio ya proporcionó.</p>
        </div>
        <button type="button" onClick={() => setTodas(true)} className="ml-auto h-9 rounded-lg px-2 text-[14px] font-semibold text-tn hover:bg-[#E9EEF4]" data-ver-todas>
          Ver todas las oportunidades
        </button>
      </div>
      {preparado && <p className="mt-2 text-[13.5px] text-muted">Escenario preparado con los datos del ejemplo. Al confirmar la conversación, este registro se actualiza; nunca se duplica.</p>}

      <div className="mt-4 grid min-h-0 flex-1 grid-cols-1 gap-5 [&>*]:min-w-0 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.8fr)_minmax(0,1fr)]">
        {/* Registro */}
        <section className="flex min-h-0 flex-col rounded-xl border border-[#DCE3EA] bg-white p-5 2xl:p-6" aria-label="Oportunidad comercial" data-oportunidad>
          <div className="flex items-center gap-3.5">
            <AvatarAndres lado={56} />
            <div className="min-w-0">
              <p className="titulo text-[22px] font-bold leading-tight text-ink">{r.socio}</p>
              <p className="text-[15px] font-semibold text-tn">{r.producto}</p>
            </div>
          </div>
          <p className={`mt-4 inline-flex w-fit items-center gap-1.5 rounded-md px-2.5 py-1 text-[14px] font-semibold ${r.asesor ? 'bg-[#DDF3E6] text-[#0B6B3A]' : 'bg-[#FFF1C2] text-[#6B4E00]'}`} data-estado-oportunidad>
            {r.asesor ? <UserRoundCheck size={15} aria-hidden /> : null}
            {r.estado}
          </p>
          <dl className="mt-4 grid grid-cols-2 gap-x-5 gap-y-3.5">
            {datos.map(([k, v]) => (
              <div key={k}>
                <dt className="text-[13.5px] text-muted">{k}</dt>
                <dd className={`num font-bold text-ink ${k === 'Cuota estimada' || k === 'Monto solicitado' ? 'text-[22px] text-tn-deep' : 'text-[17px]'}`}>{v}</dd>
              </div>
            ))}
          </dl>
          <div className="relative mt-auto flex flex-wrap gap-2 pt-5">
            <Btn icono={FileText} onClick={() => setVer(true)} data-ver-solicitud>Ver solicitud</Btn>
            <Btn variante="linea" icono={MessageCircle} onClick={() => onIr('conversaciones')} data-revisar-conversacion>Revisar conversación</Btn>
            <Btn variante="linea" icono={UserRoundCheck} onClick={() => setMenu((v) => !v)} aria-expanded={menu} data-asignar>{r.asesor ? 'Cambiar asesor' : 'Asignar asesor'}</Btn>
            {menu && (
              <ul className="absolute bottom-14 right-0 z-20 w-[230px] rounded-xl border border-[#DCE3EA] bg-white p-1.5 shadow-xl" role="menu">
                {ASESORES.map((a) => (
                  <li key={a}>
                    <button type="button" role="menuitem" onClick={() => asignar(a)} className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-[14.5px] text-ink hover:bg-[#F1F5F9]" data-asesor={a}>
                      {a} {r.asesor === a && <Check size={15} className="text-tn" aria-hidden />}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        {/* Línea de tiempo */}
        <section className="min-h-0 rounded-xl border border-[#DCE3EA] bg-white p-5 2xl:p-6" aria-label="Recorrido del socio">
          <h2 className="titulo text-[16px] font-bold text-ink">Recorrido de Andrés</h2>
          <ol className="mt-4">
            {hitos.map(([t, h, det], i) => (
              <li key={t} className="relative flex gap-3 pb-4 last:pb-0" data-hito>
                {i < hitos.length - 1 && <span className="absolute left-[11px] top-6 h-[calc(100%-20px)] w-0.5 bg-[#CFE0D5]" aria-hidden />}
                <span className="z-10 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-[#0B6B3A] text-white"><Check size={13} strokeWidth={3} aria-hidden /></span>
                <span className="min-w-0">
                  <span className="flex items-baseline gap-2">
                    <span className="text-[15px] font-semibold text-ink">{t}</span>
                    <span className="num text-[12.5px] text-muted">{h}</span>
                  </span>
                  <span className="block truncate text-[13.5px] text-muted">{det}</span>
                </span>
              </li>
            ))}
          </ol>
        </section>

        {/* Solicitud preparada */}
        <section className="flex min-h-0 flex-col" aria-label="Solicitud preparada">
          <h2 className="titulo mb-2 text-[16px] font-bold text-ink">Solicitud que recibe el asesor</h2>
          <div className="min-h-0 flex-1 overflow-y-auto">
            <Documento r={r} />
          </div>
          <button type="button" onClick={() => onSalir?.({ tab: 'credito' })} className="mt-3 inline-flex w-fit items-center gap-1.5 text-[14px] font-semibold text-tn hover:underline" data-ir-credito>
            Ver cómo continúa el análisis de crédito <ArrowRight size={15} aria-hidden />
          </button>
          <p className="text-[12.5px] text-muted">Abre la demostración de crédito de Agentes inteligentes, con otro socio ficticio.</p>
        </section>
      </div>

      {ver && (
        <Dialogo titulo={`Solicitud ${r.ref}`} onClose={() => setVer(false)} ancho="max-w-[620px]" pie={<><Btn variante="linea" onClick={() => setVer(false)}>Cerrar</Btn><Btn icono={Download} onClick={() => descargarComprobante(r)}>Descargar PDF</Btn></>}>
          <Documento r={r} grande />
        </Dialogo>
      )}
      {todas && (
        <Avanzado titulo="Todas las oportunidades" onClose={() => setTodas(false)}>
          <Oportunidades />
        </Avanzado>
      )}
    </div>
  )
}
