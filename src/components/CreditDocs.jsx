import { Lock } from 'lucide-react'
import { planillaDisponible } from '../data/credit.js'
import { CARLOS } from '../data/socios.js'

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

/** Dato leído dentro de un documento en papel: el recuadro rodea el propio texto. */
function Leido({ id, ctx, children, className = '' }) {
  return (
    <span className={`relative inline-block ${className}`}>
      {children}
      <Det campo={ctx.campo(id)} caja={{ inset: '-3px -6px' }} ctx={ctx} />
    </span>
  )
}

/** Hoja de un documento escaneado (RUC, contrato, proforma), con datos ficticios. */
function Papel({ emisor, titulo, numero, children }) {
  return (
    <div className="rounded-lg bg-white px-5 py-4 text-[13px] leading-snug text-zinc-800 shadow-[0_6px_18px_-8px_rgba(9,9,11,0.45)]">
      <div className="flex items-start justify-between gap-3 border-b-2 border-zinc-800 pb-2">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-zinc-500">{emisor}</p>
          <p className="text-[16px] font-bold uppercase leading-tight text-zinc-900">{titulo}</p>
        </div>
        {numero && <p className="num shrink-0 text-[12px] text-zinc-600">{numero}</p>}
      </div>
      <dl className="mt-3 space-y-2.5">{children}</dl>
      <p className="mt-4 border-t border-zinc-200 pt-2 text-[11px] italic text-zinc-400">Documento ficticio para demostración</p>
    </div>
  )
}
const Fila = ({ k, children }) => (
  <div>
    <dt className="text-[10.5px] font-semibold uppercase tracking-[0.06em] text-zinc-500">{k}</dt>
    <dd className="mt-0.5 font-medium text-zinc-900">{children}</dd>
  </div>
)

const T = CARLOS.trabajo
const V = CARLOS.solicitud.vehiculo
const usd = (v) => `$${v.toLocaleString('en-US', { minimumFractionDigits: 2 })}`
const NOMBRE_DOC = 'MENDOZA CHILUISA CARLOS ANDRÉS'

const Ruc = ({ ctx }) => (
  <Papel emisor="Registro Único de Contribuyentes" titulo="Certificado de RUC" numero={`RUC ${T.ruc}`}>
    <Fila k="Razón social">{NOMBRE_DOC}</Fila>
    <Fila k="Actividad económica principal">
      <Leido id="actividad" ctx={ctx}>{T.actividad}</Leido>
    </Fila>
    <div className="grid grid-cols-2 gap-3">
      <Fila k="Inicio de actividades">
        <Leido id="inicio" ctx={ctx} className="num">{T.inicio}</Leido>
      </Fila>
      <Fila k="Estado">ACTIVO</Fila>
    </div>
    <Fila k="Establecimiento">Papelería · La Floresta, Quito</Fila>
  </Papel>
)

const Contrato = ({ ctx }) => (
  <Papel emisor="Contrato privado" titulo="Contrato de provisión" numero="N.º 014-2026">
    <div className="grid grid-cols-2 gap-3">
      <Fila k="Contratante">
        <Leido id="contratante" ctx={ctx}>{T.contrato.contratante}</Leido>
      </Fila>
      <Fila k="Proveedor">{CARLOS.nombreCorto}</Fila>
    </div>
    <Fila k="Objeto">{T.contrato.objeto}</Fila>
    <div className="grid grid-cols-2 gap-3">
      <Fila k="Valor mensual">
        <Leido id="mensual" ctx={ctx} className="num">{usd(T.contrato.mensual)}</Leido>
      </Fila>
      <Fila k="Vigente hasta">
        <Leido id="vigencia" ctx={ctx} className="num">{T.contrato.vigencia}</Leido>
      </Fila>
    </div>
    <p className="pt-1 text-[12px] text-zinc-500">Firmado por las dos partes · Pagos por transferencia a la cuenta {CARLOS.cuenta}</p>
  </Papel>
)

const Proforma = ({ ctx }) => (
  <Papel emisor={V.vendedor} titulo="Proforma de vehículo" numero={V.proforma}>
    <Fila k="Cliente">{NOMBRE_DOC}</Fila>
    <Fila k="Vehículo">
      <Leido id="vehiculo" ctx={ctx}>{V.descripcion}</Leido>
    </Fila>
    <div className="grid grid-cols-3 gap-3">
      <Fila k="Precio">
        <Leido id="precio" ctx={ctx} className="num">{usd(V.precio)}</Leido>
      </Fila>
      <Fila k="Entrada">
        <Leido id="entrada" ctx={ctx} className="num">{usd(V.entrada)}</Leido>
      </Fila>
      <Fila k="Saldo a financiar">
        <span className="num">{usd(V.precio - V.entrada)}</span>
      </Fila>
    </div>
    <p className="pt-1 text-[12px] text-zinc-500">Proforma válida por 15 días · No incluye matrícula ni seguro</p>
  </Papel>
)

const Cedula = ({ ctx }) => <Foto doc="cedula" ctx={ctx} />
const Planilla = ({ ctx }) => (planillaDisponible(ctx.requisitos) ? <Foto doc="planilla" ctx={ctx} /> : <PlanillaBloqueada requisitos={ctx.requisitos} />)
const Estado = ({ ctx }) => <Foto doc="estado" ctx={ctx} />

const VISTAS = { cedula: Cedula, planilla: Planilla, estado: Estado, ruc: Ruc, contrato: Contrato, proforma: Proforma }

/** Documento activo del visor con sus cajas OCR. `ctx`: { shown(id), campo(id) }. */
export default function CreditDoc({ doc, ctx }) {
  const Vista = VISTAS[doc]
  return <Vista ctx={ctx} />
}
