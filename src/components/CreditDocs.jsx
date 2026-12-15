import { Lock } from 'lucide-react'
import { planillaDisponible } from '../data/credit.js'

/**
 * Fotografías de los documentos (generadas para la demo, con datos ficticios) en `public/credito/`.
 * `cajas`: zona de cada dato sobre la foto, en % de la imagen; ajustar si se cambia la fotografía.
 */
const FOTOS = {
  cedula: {
    src: 'credito/cedula.jpg',
    alt: 'Cédula de ciudadanía de muestra de Carlos Andrés Mendoza',
    ratio: '1200 / 806',
    cajas: {
      cedula: { left: '33.2%', top: '28.6%', width: '26.4%', height: '7%' },
      nombre: { left: '33.2%', top: '41%', width: '59.6%', height: '6.6%' },
      nacimiento: { left: '33.2%', top: '53.1%', width: '23.2%', height: '6.6%' },
      dactilar: { left: '33.2%', top: '64.6%', width: '23.6%', height: '6.6%' },
      direccion: { left: '33.2%', top: '76.3%', width: '64.2%', height: '6.4%' },
    },
  },
  planilla: {
    src: 'credito/planilla.jpg',
    alt: 'Planilla de servicio eléctrico de muestra',
    ratio: '1200 / 904',
    cajas: { servicio: { left: '32%', top: '53%', width: '56.4%', height: '6.2%' } },
  },
  estado: {
    src: 'credito/estado.jpg',
    alt: 'Estado de cuenta de muestra con seis meses de depósitos',
    ratio: '1200 / 904',
    cajas: { ingresos: { left: '72.4%', top: '79%', width: '21.8%', height: '6.8%' } },
  },
}

/** Dato detectado por el OCR: recuadro numerado con la confianza, sobre la zona de la foto donde está. */
function Det({ campo, caja, ctx }) {
  const show = ctx.shown(campo.id)
  return (
    <span data-agent={`det-${campo.id}`} className="absolute" style={caja}>
      {show && (
        <>
          <span className={`animate-rise pointer-events-none absolute inset-0 rounded-[3px] border-2 ${campo.alerta ? 'border-amber-500 bg-amber-400/15' : 'border-brand bg-brand/10'}`} />
          <span className={`num animate-rise pointer-events-none absolute -top-[11px] right-0 whitespace-nowrap rounded-sm px-1 text-[11px] font-semibold leading-[13px] text-white ${campo.alerta ? 'bg-amber-600' : 'bg-brand'}`}>
            {campo.n}
            {ctx.confianza && ` · ${campo.conf}%`}
          </span>
        </>
      )}
    </span>
  )
}

function Foto({ doc, ctx }) {
  const f = FOTOS[doc]
  return (
    <div className="relative overflow-hidden rounded-lg shadow-[0_6px_18px_-8px_rgba(9,9,11,0.45)]" style={{ aspectRatio: f.ratio }}>
      <img src={`${import.meta.env.BASE_URL}${f.src}`} alt={f.alt} className="block h-full w-full object-cover" />
      {Object.entries(f.cajas).map(([id, caja]) => (
        <Det key={id} campo={ctx.campo(id)} caja={caja} ctx={ctx} />
      ))}
    </div>
  )
}

/** Sin código dactilar o sin autorización de datos, la planilla no se puede consultar. */
function PlanillaBloqueada({ requisitos }) {
  const faltan = [!requisitos.codigoDactilar && 'el código dactilar', !requisitos.autorizacionDatos?.vigente && 'la autorización de tratamiento de datos personales'].filter(Boolean)
  return (
    <div className="rounded-xl border border-dashed border-zinc-300 bg-white px-4 py-6 text-center">
      <Lock size={18} className="mx-auto text-muted" aria-hidden />
      <p className="mt-2 text-[13.5px] font-semibold text-ink">Planilla no disponible</p>
      <p className="mt-1 text-[12.5px] leading-snug text-muted">Falta {faltan.join(' y ')}. La planilla de servicios básicos solo se consulta para socios que cumplen ambos requisitos.</p>
    </div>
  )
}

const Cedula = ({ ctx }) => <Foto doc="cedula" ctx={ctx} />
const Planilla = ({ ctx }) => (planillaDisponible(ctx.requisitos) ? <Foto doc="planilla" ctx={ctx} /> : <PlanillaBloqueada requisitos={ctx.requisitos} />)
const Estado = ({ ctx }) => <Foto doc="estado" ctx={ctx} />

const VISTAS = { cedula: Cedula, planilla: Planilla, estado: Estado }

/** Documento activo del visor con sus cajas OCR. `ctx`: { shown(id), campo(id) }. */
export default function CreditDoc({ doc, ctx }) {
  const Vista = VISTAS[doc]
  return <Vista ctx={ctx} />
}
