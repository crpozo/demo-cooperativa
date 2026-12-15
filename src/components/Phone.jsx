import { useEffect, useRef } from 'react'
import { CheckCheck, FileText, Image as ImageIcon, Mic, Paperclip, Phone as PhoneIcon, Play, Video } from 'lucide-react'

/**
 * Teléfono con una conversación de WhatsApp.
 * `messages`: [{ id, from: 'in' | 'out', kind?: 'text' | 'image' | 'file' | 'offer' | 'note', ... }]
 * `typing`: 'in' | 'out' | null · `composer`: texto que se está escribiendo.
 */
export default function Phone({ name, status = 'en línea', initials, messages, typing, composer = '', composerAgentId, scrollKey, dark = false, zona = 'WhatsApp', className = '', children }) {
  const end = useRef(null)
  useEffect(() => {
    const box = end.current?.parentElement
    if (box) box.scrollTo({ top: box.scrollHeight, behavior: 'smooth' })
  }, [messages.length, typing, composer, scrollKey])

  return (
    <div data-zona={zona} className={`mx-auto w-full rounded-[34px] border-[7px] border-zinc-900 bg-zinc-900 shadow-[0_18px_40px_-20px_rgba(9,9,11,0.5)] ${className}`}>
      <div className="relative flex h-full flex-col overflow-hidden rounded-[26px] bg-[#EFEAE2]">
        <span className="absolute left-1/2 top-1.5 z-10 h-3.5 w-16 -translate-x-1/2 rounded-full bg-zinc-900" aria-hidden />
        <div className={`flex items-center gap-2 px-3 pb-2 pt-6 text-white ${dark ? 'bg-zinc-900' : 'bg-[#0B5D51]'}`}>
          <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-white/20 text-[11px] font-semibold">{initials}</span>
          <span className="min-w-0 flex-1 leading-tight">
            <span className="block truncate text-[13px] font-semibold">{name}</span>
            <span className="block truncate text-[11px] text-white/75">{typing === 'in' ? 'escribiendo…' : status}</span>
          </span>
          <Video size={13} aria-hidden />
          <PhoneIcon size={12} aria-hidden />
        </div>

        <div className="no-scrollbar flex-1 space-y-1.5 overflow-y-auto scroll-smooth px-2 py-2">
          <p className="mx-auto w-fit rounded-md bg-white/80 px-2 py-0.5 text-[10.5px] text-zinc-500">Hoy</p>
          {messages.map((m) => (
            <Bubble key={m.id} m={m} />
          ))}
          {typing && (
            <div className={`flex ${typing === 'out' ? 'justify-end' : ''}`}>
              <span className={`flex items-center gap-1 rounded-lg px-2.5 py-2 ${typing === 'out' ? 'bg-[#D9FDD3]' : 'bg-white'}`} aria-label="escribiendo">
                <i className="typing-dot" />
                <i className="typing-dot [animation-delay:150ms]" />
                <i className="typing-dot [animation-delay:300ms]" />
              </span>
            </div>
          )}
          {children}
          <div ref={end} />
        </div>

        <div className="flex items-end gap-1.5 bg-[#EFEAE2] px-2 pb-2.5 pt-1">
          <div data-agent={composerAgentId} className="flex min-h-[30px] min-w-0 flex-1 items-end gap-1.5 rounded-2xl bg-white px-2.5 py-1.5">
            <p className={`min-w-0 flex-1 whitespace-pre-wrap break-words text-[12px] leading-snug ${composer ? 'caret text-ink' : 'text-zinc-400'}`}>{composer || 'Mensaje'}</p>
            <Paperclip size={12} className="shrink-0 text-zinc-400" aria-hidden />
          </div>
          <span className="grid h-[30px] w-[30px] shrink-0 place-items-center rounded-full bg-[#0B5D51] text-white">
            <Mic size={13} aria-hidden />
          </span>
        </div>
      </div>
    </div>
  )
}

function Bubble({ m }) {
  if (m.kind === 'note') {
    return <p className="animate-rise mx-auto w-fit max-w-[90%] rounded-md bg-amber-50 px-2 py-1 text-center text-[10.5px] leading-snug text-amber-800">{m.text}</p>
  }
  const out = m.from === 'out'
  return (
    <div className={`animate-rise flex ${out ? 'justify-end' : ''}`}>
      <div className={`max-w-[86%] rounded-lg px-2 py-1.5 text-[12px] leading-snug text-zinc-900 shadow-sm ${out ? 'rounded-tr-sm bg-[#D9FDD3]' : 'rounded-tl-sm bg-white'} ${m.draft ? 'outline-dashed outline-1 outline-amber-500' : ''}`}>
        {m.kind === 'image' && (
          <span className="mb-1 flex h-14 w-32 items-center justify-center gap-1.5 rounded-md bg-zinc-200/80 text-[11px] font-medium text-zinc-600">
            <ImageIcon size={13} aria-hidden /> {m.label}
          </span>
        )}
        {m.kind === 'file' && (
          <span className="mb-1 flex items-center gap-1.5 rounded-md bg-black/5 px-2 py-1.5 text-[10.5px] text-zinc-700">
            <FileText size={13} className="shrink-0 text-red-600" aria-hidden /> {m.label}
          </span>
        )}
        {m.kind === 'voice' && <Voice m={m} out={out} />}
        {m.kind === 'doc' && (
          <span className="mb-1 block overflow-hidden rounded-md border border-black/10 bg-white">
            <span className="flex h-12 items-center justify-center border-b border-black/5 bg-zinc-50 text-[9px] uppercase tracking-wider text-zinc-400">{m.preview}</span>
            <span className="flex items-center gap-1.5 px-2 py-1.5 text-[10.5px] text-zinc-700">
              <FileText size={13} className="shrink-0 text-red-600" aria-hidden /> {m.label}
            </span>
          </span>
        )}
        {m.kind === 'offer' && (
          <span className="mb-1 block overflow-hidden rounded-md border border-black/10 bg-white">
            <span className="block bg-brand px-2 py-1 text-[10.5px] font-semibold uppercase tracking-wider text-white">{m.offer.tag}</span>
            <span className="block px-2 py-1.5">
              <span className="block text-[12.5px] font-semibold text-ink">{m.offer.titulo}</span>
              <span className="num mt-0.5 block text-[16px] font-semibold leading-none text-brand">{m.offer.tasa}</span>
              <span className="mt-1 block text-[11px] leading-snug text-zinc-600">{m.offer.detalle}</span>
            </span>
          </span>
        )}
        {m.text && <span className="whitespace-pre-wrap">{m.text}</span>}
        <span className="mt-0.5 flex items-center justify-end gap-1 text-[9.5px] text-zinc-500">
          {m.draft ? <span className="font-medium text-amber-700">Borrador · sin enviar</span> : m.time}
          {out && !m.draft && <CheckCheck size={10} className="text-sky-600" aria-hidden />}
        </span>
      </div>
    </div>
  )
}

const ONDA = [5, 9, 14, 8, 12, 16, 7, 11, 15, 9, 6, 13, 16, 10, 7, 12, 15, 8, 11, 6]

/** Nota de voz: onda animada mientras "suena" y transcripción que aparece en vivo. */
function Voice({ m, out }) {
  return (
    <span className="block w-[150px]">
      <span className="flex items-center gap-2">
        <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full text-white ${out ? 'bg-emerald-600' : 'bg-zinc-500'}`}>
          <Play size={10} className="translate-x-px" fill="currentColor" aria-hidden />
        </span>
        <span className="flex h-5 flex-1 items-center gap-[2px]" aria-label={`Nota de voz de ${m.dur}`}>
          {ONDA.map((h, i) => (
            <i key={i} className={`w-[2.5px] rounded-full ${m.playing ? 'wave bg-emerald-600' : 'bg-zinc-400'}`} style={{ height: h, animationDelay: `${(i % 7) * 90}ms` }} />
          ))}
        </span>
        <span className="num text-[10px] text-zinc-500">{m.dur}</span>
      </span>
      {m.transcript !== undefined && (
        <span className="mt-1.5 block border-t border-black/10 pt-1 text-[11.5px] italic leading-snug text-zinc-700">
          <span className="not-italic text-[9px] uppercase tracking-wider text-zinc-500">Transcripción · </span>
          <span className={m.playing ? 'caret' : ''}>{m.transcript}</span>
        </span>
      )}
    </span>
  )
}
