import { ArrowRight, Clock, Play, Settings } from 'lucide-react'
import Logo from './Logo.jsx'
import Preview from './Previews.jsx'
import { EXPERIENCIAS, OTROS } from '../data/experiencias.js'

function Meta({ exp, n }) {
  return (
    <p className="flex items-center gap-2 text-[13px] text-muted">
      <span className="num font-semibold text-brand">{String(n).padStart(2, '0')}</span>
      <span aria-hidden>·</span>
      <Clock size={13} aria-hidden />
      <span>{exp.duracion}</span>
    </p>
  )
}

const Iniciar = ({ exp, onStart, primary }) => (
  <button
    type="button"
    onClick={() => onStart(exp)}
    aria-label={`${exp.accion}: ${exp.titulo}`}
    className={`inline-flex h-10 w-fit items-center gap-2 whitespace-nowrap rounded-lg px-4 text-[15px] font-medium transition-colors ${
      primary ? 'bg-brand text-white hover:bg-brand-dark' : 'border border-line bg-white text-ink hover:border-brand hover:text-brand'
    }`}
  >
    {exp.accion}
    <ArrowRight size={15} aria-hidden />
  </button>
)

const tarjeta = 'group overflow-hidden rounded-xl border border-line bg-white transition-colors hover:border-brand/50'

/** Pantalla de inicio: qué hacen los agentes y las seis experiencias de la demostración. */
export default function Hub({ onGuided, onStart, onModule, onSettings, onTienda }) {
  const [destacada, ...resto] = EXPERIENCIAS
  const laterales = resto.slice(0, 2)
  const inferiores = resto.slice(2)
  return (
    <div className="min-h-screen bg-[var(--page)]">
      <div className="bg-brand-dark text-white">
        <div className="mx-auto max-w-[1400px] px-6 2xl:px-8">
          <header className="flex h-[64px] items-center justify-between gap-4">
            <div className="flex min-w-0 items-center gap-5">
              <Logo />
              <nav aria-label="Áreas de la demostración" className="hidden rounded-lg bg-white/10 p-0.5 md:inline-flex">
                <span aria-current="page" className="inline-flex h-8 items-center rounded-md bg-white px-3 text-[14px] font-semibold text-brand-dark">Agentes inteligentes</span>
                <button type="button" onClick={onTienda} data-area="tienda" className="inline-flex h-8 items-center rounded-md px-3 text-[14px] font-semibold text-white/80 transition-colors hover:text-white">Tienda financiera</button>
              </nav>
            </div>
            <div className="flex items-center gap-4">
              <span className="hidden text-[13.5px] text-white/60 sm:inline">Demostración con datos simulados</span>
              <button type="button" onClick={onSettings} className="inline-flex h-9 items-center gap-2 rounded-lg border border-white/20 px-3 text-[14.5px] font-medium text-white/90 transition-colors hover:bg-white/10">
                <Settings size={16} strokeWidth={1.75} aria-hidden />
                Ajustes
              </button>
            </div>
          </header>
          <div className="grid items-end gap-x-12 gap-y-6 pb-10 pt-8 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] 2xl:pb-14 2xl:pt-12">
            <div>
              <span className="block h-[3px] w-12 bg-accent" aria-hidden />
              <h1 className="mt-5 max-w-[17ch] text-[36px] font-semibold leading-[1.1] tracking-tight text-white 2xl:text-[44px]">Agentes inteligentes para la Cooperativa Politécnica</h1>
            </div>
            <div>
              <p className="max-w-[44ch] text-[18px] leading-relaxed text-white/80">Descubra cómo los agentes pueden colaborar con su equipo y mejorar la experiencia de sus socios.</p>
              <div className="mt-5 flex flex-wrap gap-3">
                <button type="button" onClick={onGuided} autoFocus className="inline-flex h-11 items-center gap-2 rounded-lg bg-accent px-5 text-[16px] font-semibold text-brand-dark transition-colors hover:bg-[#f0bb33]">
                  <Play size={16} aria-hidden />
                  Iniciar demostración guiada
                </button>
                <a href="#experiencias" className="inline-flex h-11 items-center rounded-lg border border-white/30 px-5 text-[16px] font-medium text-white transition-colors hover:bg-white/10">
                  Explorar experiencias
                </a>
                <button type="button" onClick={onTienda} className="inline-flex h-11 items-center rounded-lg border border-white/30 px-5 text-[16px] font-medium text-white transition-colors hover:bg-white/10 md:hidden">
                  Tienda financiera
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <main id="experiencias" className="mx-auto max-w-[1400px] scroll-mt-4 px-6 pb-12 pt-8 2xl:px-8">
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="text-[20px] font-semibold text-ink">Seis experiencias para ver a los agentes trabajar</h2>
          <p className="hidden text-[14px] text-muted md:block">Unos 10 minutos en total</p>
        </div>

        <div className="mt-5 grid gap-5 lg:grid-cols-12">
          <article className={`${tarjeta} flex flex-col lg:col-span-7 lg:row-span-2`}>
            <Preview id={destacada.id} className="min-h-[250px] flex-1 border-b border-line" />
            <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4 p-6">
              <div className="min-w-0 flex-1 basis-[320px]">
                <Meta exp={destacada} n={1} />
                <h3 className="mt-1.5 text-[26px] font-semibold leading-tight tracking-tight text-ink">{destacada.titulo}</h3>
                <p className="mt-1.5 max-w-[52ch] text-[16px] leading-relaxed text-muted">{destacada.problema}</p>
              </div>
              <Iniciar exp={destacada} onStart={onStart} primary />
            </div>
          </article>

          {laterales.map((exp, i) => (
            <article key={exp.id} className={`${tarjeta} grid grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:col-span-5`}>
              <Preview id={exp.id} className="min-h-[170px] border-r border-line" />
              <div className="flex flex-col justify-between gap-3 p-5">
                <div>
                  <Meta exp={exp} n={i + 2} />
                  <h3 className="mt-1.5 text-[19px] font-semibold leading-tight text-ink">{exp.titulo}</h3>
                  <p className="mt-1 text-[14.5px] leading-snug text-muted">{exp.problema}</p>
                </div>
                <Iniciar exp={exp} onStart={onStart} />
              </div>
            </article>
          ))}

          {inferiores.map((exp, i) => (
            <article key={exp.id} className={`${tarjeta} flex flex-col lg:col-span-4`}>
              <Preview id={exp.id} className="h-[160px] border-b border-line" />
              <div className="flex flex-1 flex-col justify-between gap-4 p-5">
                <div>
                  <Meta exp={exp} n={i + 4} />
                  <h3 className="mt-1.5 text-[19px] font-semibold leading-tight text-ink">{exp.titulo}</h3>
                  <p className="mt-1 text-[14.5px] leading-snug text-muted">{exp.problema}</p>
                </div>
                <Iniciar exp={exp} onStart={onStart} />
              </div>
            </article>
          ))}
        </div>

        <nav aria-label="Otros módulos" className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-line pt-5 text-[15px]">
          <span className="text-muted">También disponibles:</span>
          {OTROS.map((m) => (
            <button key={m.label} type="button" onClick={() => onModule(m)} className="font-medium text-brand underline-offset-4 hover:underline">
              {m.label}
            </button>
          ))}
        </nav>
        <p className="mt-6 text-[13px] text-muted">Prototipo conceptual con datos ficticios · Uso exclusivo para demostración</p>
      </main>
    </div>
  )
}
