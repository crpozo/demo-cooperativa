import { Bar, BarChart, CartesianGrid, LabelList, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

const INK = '#111312'
const GRAPHITE = '#5C615E'
const GRID = '#EEECE6'
const BRAND = 'var(--brand-primary)'
const tick = { fill: GRAPHITE, fontSize: 11, fontFamily: '"JetBrains Mono", monospace' }

const formatters = {
  '%': (v) => `${v.toFixed(1)}%`,
  K: (v) => `$${v}K`,
  M: (v) => `$${v.toFixed(2)} M`,
}

function Tip({ active, payload, label, fmt, serie }) {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-md border border-line bg-surface px-3 py-2 shadow-sm">
      <p className="text-[11px] text-graphite">{label}</p>
      <p className="mt-0.5 flex items-center gap-2 text-[12px] text-ink">
        <span className="h-2 w-2 rounded-sm bg-brand" />
        {serie}
        <span className="num font-semibold">{fmt(payload[0].value)}</span>
      </p>
    </div>
  )
}

const refLine = (ref) =>
  ref && (
    <ReferenceLine
      {...ref.axis}
      stroke={GRAPHITE}
      strokeWidth={1.5}
      strokeDasharray="6 4"
      label={{ value: ref.etiqueta, position: 'insideTopLeft', fill: GRAPHITE, fontSize: 11, dy: -18 }}
    />
  )

export default function InsightChart({ chart }) {
  const fmt = formatters[chart.unidad]
  const tip = <Tooltip content={<Tip fmt={fmt} serie={chart.serie} />} cursor={{ stroke: '#C9C6BC', strokeWidth: 1, fill: 'rgba(17,19,18,0.04)' }} />
  const ref = chart.ref && { ...chart.ref, axis: { y: chart.ref.valor } }
  const ultimo = chart.datos.length - 1

  return (
    <div className="h-[280px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        {chart.tipo === 'linea' ? (
          <LineChart data={chart.datos} margin={{ top: 24, right: 48, left: 0, bottom: 0 }}>
            <CartesianGrid stroke={GRID} vertical={false} />
            <XAxis dataKey="x" tick={tick} tickLine={false} axisLine={{ stroke: '#E6E4DD' }} interval={2} tickMargin={8} />
            <YAxis tick={tick} tickLine={false} axisLine={false} domain={[3.5, 5.5]} ticks={[3.5, 4, 4.5, 5, 5.5]} tickFormatter={fmt} width={48} />
            {tip}
            {refLine(ref)}
            <Line
              type="monotone"
              dataKey="y"
              stroke={BRAND}
              strokeWidth={2}
              strokeLinecap="round"
              dot={(p) =>
                p.index === ultimo ? <circle key={p.index} cx={p.cx} cy={p.cy} r={4.5} fill={BRAND} stroke="#fff" strokeWidth={2} /> : <g key={p.index} />
              }
              activeDot={{ r: 5, fill: BRAND, stroke: '#fff', strokeWidth: 2 }}
              isAnimationActive
              animationDuration={700}
            >
              <LabelList
                dataKey="y"
                content={(p) =>
                  p.index === ultimo ? (
                    <text x={p.x + 10} y={p.y + 4} fill={INK} fontSize={12} fontWeight={600} fontFamily='"JetBrains Mono", monospace'>
                      {fmt(p.value)}
                    </text>
                  ) : null
                }
              />
            </Line>
          </LineChart>
        ) : chart.tipo === 'columnas' ? (
          <BarChart data={chart.datos} margin={{ top: 24, right: 16, left: 0, bottom: 0 }}>
            <CartesianGrid stroke={GRID} vertical={false} />
            <XAxis dataKey="x" tick={tick} tickLine={false} axisLine={{ stroke: '#E6E4DD' }} tickMargin={8} />
            <YAxis tick={tick} tickLine={false} axisLine={false} domain={[0, 1000]} ticks={[0, 250, 500, 750, 1000]} tickFormatter={fmt} width={56} />
            {tip}
            <Bar dataKey="y" fill={BRAND} maxBarSize={24} radius={[4, 4, 0, 0]} animationDuration={700} />
            {refLine(ref)}
          </BarChart>
        ) : (
          <BarChart data={chart.datos} layout="vertical" margin={{ top: 8, right: 72, left: 0, bottom: 0 }}>
            <CartesianGrid stroke={GRID} horizontal={false} />
            <XAxis type="number" tick={tick} tickLine={false} axisLine={false} domain={[0, 8]} ticks={[0, 2, 4, 6, 8]} tickFormatter={(v) => `$${v} M`} />
            <YAxis type="category" dataKey="x" tick={{ fill: INK, fontSize: 12 }} tickLine={false} axisLine={{ stroke: '#E6E4DD' }} width={170} />
            {tip}
            <Bar dataKey="y" fill={BRAND} barSize={22} radius={[0, 4, 4, 0]} animationDuration={700}>
              <LabelList dataKey="y" position="right" formatter={fmt} fill={INK} fontSize={12} fontWeight={600} fontFamily='"JetBrains Mono", monospace' />
            </Bar>
          </BarChart>
        )}
      </ResponsiveContainer>
    </div>
  )
}

export function InsightTable({ chart }) {
  const fmt = formatters[chart.unidad]
  return (
    <div className="max-h-[280px] overflow-y-auto">
      <table className="w-full text-left text-[12.5px]">
        <thead>
          <tr className="border-b border-line">
            <th className="eyebrow py-2 font-semibold">Periodo / categoría</th>
            <th className="eyebrow py-2 text-right font-semibold">{chart.serie}</th>
          </tr>
        </thead>
        <tbody>
          {chart.datos.map((d) => (
            <tr key={d.x} className="border-b border-line last:border-0">
              <td className="py-1.5 text-ink">{d.x}</td>
              <td className="num py-1.5 text-right text-ink">{fmt(d.y)}</td>
            </tr>
          ))}
          {chart.ref && (
            <tr>
              <td className="py-1.5 text-graphite">{chart.ref.etiqueta.replace(/\s[\d$].*$/, '')}</td>
              <td className="num py-1.5 text-right text-graphite">{fmt(chart.ref.valor)}</td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  )
}
