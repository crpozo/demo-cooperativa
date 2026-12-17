import { ArrowRight, Clock, Play } from 'lucide-react'
import { EXPERIENCIAS } from '../../data/experiencias.js'
import { href } from '../rutas.js'
import { PROCESOS } from './menu.js'

/**
 * Automatizaciones organizadas por proceso. Reúne todas las demostraciones de agentes, también
 * las que ya viven dentro de otra sección, y abre la presentación guiada de seis experiencias.
 */
export default function Automatizaciones({ onGuiada }) {
  return (
    <div className="mx-auto max-w-[1560px] px-4 py-5 sm:px-6" data-automatizaciones>
      <section className="grid items-center gap-5 rounded-xl bg-brand-dark p-5 text-white sm:p-6 xl:grid-cols-[minmax(0,1fr)_auto]" aria-label="Presentación guiada">
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-[13.5px] text-white/65"><Clock size={14} aria-hidden /> Seis experiencias · unos 10 minutos</p>
          <h2 className="mt-1 text-[22px] font-semibold leading-tight">Presentación guiada de procesos automatizados</h2>
          <ol className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-[14.5px] text-white/80">
            {EXPERIENCIAS.map((e, i) => (
              <li key={e.id}><span className="num mr-1.5 font-semibold text-accent">{String(i + 1).padStart(2, '0')}</span>{e.titulo}</li>
            ))}
          </ol>
        </div>
        <button type="button" onClick={onGuiada} className="inline-flex h-11 w-fit items-center gap-2 rounded-lg bg-accent px-5 text-[16px] font-semibold text-brand-dark transition-colors hover:bg-[#f0bb33]" data-guiada>
          <Play size={16} aria-hidden /> Iniciar presentación
        </button>
      </section>

      <div className="mt-6 space-y-7">
        {PROCESOS.map((p) => (
          <section key={p.id} aria-labelledby={`proc-${p.id}`}>
            <h2 id={`proc-${p.id}`} className="text-[13px] font-semibold uppercase tracking-[0.06em] text-muted">{p.nombre}</h2>
            <ul className="mt-2.5 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
              {p.items.map((i) => (
                <li key={i.ruta}>
                  <a href={href(i.ruta)} className="group flex h-full overflow-hidden rounded-xl border border-line bg-white transition-colors hover:border-brand/50" data-automatizacion={i.ruta}>
                    <span className="flex min-w-0 flex-1 flex-col p-4">
                      <span className="text-[16px] font-semibold leading-snug text-ink">{i.nombre}</span>
                      <span className="mt-1 flex-1 text-[14px] leading-snug text-muted">{i.texto}</span>
                      <span className="mt-3 flex items-center justify-between gap-3 text-[13.5px]">
                        <span className="text-muted">{i.donde ? `En ${i.donde}` : 'Automatización'}</span>
                        <span className="inline-flex items-center gap-1 font-semibold text-brand">Abrir <ArrowRight size={14} className="transition-transform group-hover:translate-x-0.5" aria-hidden /></span>
                      </span>
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      <p className="mt-8 text-[13px] text-muted">Demostraciones con datos ficticios. Las acciones finales de los agentes requieren aprobación humana según los ajustes de la demostración.</p>
    </div>
  )
}
