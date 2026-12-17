import { useMemo, useState } from 'react'
import { ArrowLeft, BadgeCheck, ChevronRight, MapPin, Search, Users } from 'lucide-react'
import { Button, Card, CardHeader, PageHeader, Pill } from '../components/ui.jsx'
import { AGENCIAS, SOCIOS_AGENCIA } from '../data/agencias.js'
import { fmtInt } from '../lib/format.js'

const norm = (t) => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim()
const soloDigitos = (t) => /^[\d\s.-]+$/.test(t)

/** Coincide por cédula o número de socio (dígitos) o por todas las palabras del nombre. */
function buscar(socios, texto) {
  const q = norm(texto)
  if (q.length < 2) return []
  if (soloDigitos(q)) {
    const d = q.replace(/\D/g, '')
    const exacto = socios.filter((s) => s.cedula === d || s.numero === d || Number(s.numero) === Number(d))
    return exacto.length ? exacto : socios.filter((s) => s.cedula.startsWith(d) || s.numero.includes(d))
  }
  const palabras = q.split(/\s+/)
  return socios.filter((s) => palabras.every((p) => norm(s.nombre).includes(p)))
}

/** Un ejemplo por cada criterio: cédula, apellido y número de socio. */
function ejemplos(socios) {
  if (!socios.length) return []
  const partes = socios[1 % socios.length].nombre.split(' ')
  return [socios[0].cedula, partes[partes.length >= 4 ? 2 : partes.length - 1], socios[socios.length - 1].numero]
}

export default function AgenciasTab() {
  // Con una sola oficina se entra directo a su directorio; la lista de oficinas queda para el futuro.
  const [agenciaId, setAgenciaId] = useState(AGENCIAS.length === 1 ? AGENCIAS[0].id : null)
  const [texto, setTexto] = useState('')
  const [elegido, setElegido] = useState(null)
  const agencia = AGENCIAS.find((a) => a.id === agenciaId)
  const socios = useMemo(() => SOCIOS_AGENCIA.filter((s) => s.agencia === agenciaId), [agenciaId])
  const coincidencias = useMemo(() => buscar(socios, texto), [socios, texto])
  const socio = coincidencias.length === 1 ? coincidencias[0] : coincidencias.find((s) => s.numero === elegido)

  const entrar = (id) => {
    setAgenciaId(id)
    setTexto('')
    setElegido(null)
  }

  if (!agencia) {
    return (
      <div className="space-y-4">
        <PageHeader
          title="Oficinas"
          description={`${AGENCIAS.length} oficinas · Entre a una oficina para buscar a sus socios`}
          right={<Pill tone="amber">Datos simulados</Pill>}
        />
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {AGENCIAS.map((a) => (
            <button
              key={a.id}
              type="button"
              onClick={() => entrar(a.id)}
              className="group flex flex-col rounded-xl border border-line bg-white p-4 text-left transition-colors hover:border-brand hover:bg-brand-tint"
            >
              <span className="flex items-start justify-between gap-2">
                <span className="font-display text-[16px] font-semibold leading-tight text-ink">{a.nombre}</span>
                <ChevronRight size={16} className="mt-0.5 shrink-0 text-zinc-400 transition-colors group-hover:text-brand" aria-hidden />
              </span>
              <span className="mt-1 flex items-center gap-1 text-[13.5px] text-zinc-600">
                <MapPin size={12} className="shrink-0 text-muted" aria-hidden /> {a.ciudad} · {a.provincia}
              </span>
              <span className="mt-1 min-h-[32px] text-[13px] leading-snug text-muted">{a.direccion}</span>
              <span className="mt-3 flex items-center justify-between gap-2 border-t border-line pt-2.5 text-[13px] text-muted">
                <span className="flex items-center gap-1">
                  <Users size={12} aria-hidden /> <span className="num text-zinc-700">{fmtInt(a.socios)}</span> socios
                </span>
              </span>
            </button>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title={`Directorio de socios · ${agencia.nombre}`}
        description={`${agencia.direccion}, ${agencia.ciudad} · ${fmtInt(agencia.socios)} socios`}
        right={
          <div className="flex flex-wrap items-center gap-2">
            <Pill tone="amber">Datos simulados</Pill>
            {AGENCIAS.length > 1 && (
              <Button variant="secondary" icon={ArrowLeft} onClick={() => setAgenciaId(null)}>
                Todas las oficinas
              </Button>
            )}
          </div>
        }
      />

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <Card>
          <CardHeader title="Buscar socio" description="Por cédula, nombre o número de socio" />
          <div className="p-4">
            <label className="flex h-10 items-center gap-2.5 rounded-lg border border-zinc-200 bg-white px-3 focus-within:border-brand">
              <Search size={15} strokeWidth={1.75} className="shrink-0 text-muted" aria-hidden />
              <input
                value={texto}
                onChange={(e) => {
                  setTexto(e.target.value)
                  setElegido(null)
                }}
                placeholder="Ej.: 1718492031, Mendoza o 004817"
                aria-label="Buscar socio por cédula, nombre o número de socio"
                autoComplete="off"
                className="h-full w-full bg-transparent text-[15px] text-ink placeholder:text-zinc-400 focus:outline-none"
              />
            </label>

            <p className="mt-3 text-[11.5px] font-medium uppercase tracking-[0.05em] text-muted">Pruebe con un socio del directorio</p>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {ejemplos(socios).map((ej) => (
                <button
                  key={ej}
                  type="button"
                  onClick={() => {
                    setTexto(ej)
                    setElegido(null)
                  }}
                  className="num rounded-full border border-zinc-200 bg-white px-2.5 py-1 text-[13.5px] text-zinc-700 transition-colors hover:bg-zinc-50"
                >
                  {ej}
                </button>
              ))}
            </div>

            {coincidencias.length > 1 && (
              <div className="mt-4 border-t border-line pt-3">
                <p className="text-[14px] text-zinc-700">
                  <span className="num font-semibold text-ink">{coincidencias.length}</span> coincidencias. Elija una o precise la búsqueda con la cédula o el número de socio.
                </p>
                <ul className="mt-2 space-y-1">
                  {coincidencias.map((s) => (
                    <li key={s.numero}>
                      <button
                        type="button"
                        onClick={() => setElegido(s.numero)}
                        className={`flex w-full items-center justify-between gap-3 rounded-lg border px-3 py-2 text-left text-[14px] transition-colors ${
                          elegido === s.numero ? 'border-brand bg-brand-tint' : 'border-zinc-200 hover:bg-zinc-50'
                        }`}
                      >
                        <span className="truncate font-medium text-ink">{s.nombre}</span>
                        <span className="num shrink-0 text-[13px] text-muted">
                          {s.cedula} · N.º {s.numero}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {norm(texto).length >= 2 && !coincidencias.length && (
              <p className="mt-4 rounded-lg border border-dashed border-zinc-200 px-3 py-2.5 text-[14px] text-muted">Ningún socio de {agencia.nombre} coincide con «{texto.trim()}».</p>
            )}
          </div>
        </Card>

        {socio ? (
          <Card key={socio.numero} className="animate-rise">
            <CardHeader title="Socio identificado" description="Un solo registro coincide con la búsqueda" right={<Pill tone="green" icon={BadgeCheck}>Autorización de datos vigente</Pill>} />
            <div className="p-4">
              <p className="font-display text-[19px] font-semibold leading-tight text-brand">{socio.nombre}</p>
              <p className="mt-0.5 text-[14px] text-muted">{socio.actividad}</p>
              <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3 border-t border-line pt-3">
                {[
                  ['Cédula', socio.cedula, true],
                  ['Número de socio', socio.numero, true],
                  ['Oficina', agencia.nombre],
                  ['Socio desde', String(socio.desde), true],
                  ['Oficial de cuenta', socio.oficial],
                  ['Productos', socio.productos.join(' · ')],
                ].map(([k, v, mono]) => (
                  <div key={k} className="min-w-0">
                    <dt className="text-[11px] uppercase tracking-wider text-muted">{k}</dt>
                    <dd className={`text-[14.5px] font-medium text-ink ${mono ? 'num' : ''}`}>{v}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </Card>
        ) : (
          <div className="grid min-h-[180px] place-items-center rounded-xl border border-dashed border-zinc-200 px-6 text-center text-[14px] text-muted">
            El registro del socio aparece aquí cuando la búsqueda identifica a una sola persona.
          </div>
        )}
      </div>
    </div>
  )
}
