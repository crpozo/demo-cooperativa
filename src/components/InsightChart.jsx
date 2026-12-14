import { memo } from 'react'
import { Bar, BarChart, CartesianGrid, LabelList, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

const INK = '#09090B'
const MUTED = '#71717A'
const GRID = '#F1F1F3'
const AXIS = '#E4E4E7'
const BRAND = 'var(--brand-primary)'
const MONO = '"JetBrains Mono", monospace'
const tick = { fill: MUTED, fontSize: 11, fontFamily: MONO }

const formatters = {
  '%': (v) => `${v.toFixed(1)}%`,
  K: (v) => `$${v}K`,
  M: (v) => `$${v.toFixed(2)} M`,
}

function Tip({ active, payload, label, fmt, serie }) {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-lg border border-zinc-200 bg-white px-3 py-2 shadow-sm">
      <p className="text-[11px] text-muted">{label}</p>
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
      y={ref.valor}
      stroke={MUTED}
      strokeWidth={1.5}
      strokeDasharray="6 4"
      label={{ value: ref.etiqueta, position: 'insideTopLeft', fill: MUTED, fontSize: 11, dy: -18 }}
    />
  )

/** Gráfico de una sola serie. `datos` ya llega filtrado por el periodo activo. */
function InsightChart({ chart, datos }) {
  const fmt = formatters[chart.unidad]
  const tip = <Tooltip content={<Tip fmt={fmt} serie={chart.serie} />} cursor={{ stroke: '#D4D4D8', strokeWidth: 1, fill: 'rgba(9,9,11,0.04)' }} />
  const ultimo = datos.length - 1

  return (
    <div className="h-[250px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        {chart.tipo === 'linea' ? (
          <LineChart data={datos} margin={{ top: 24, right: 52, left: 0, bottom: 0 }}>
            <CartesianGrid stroke={GRID} vertical={false} />
            <XAxis dataKey="x" tick={tick} tickLine={false} axisLine={{ stroke: AXIS }} interval="preserveStartEnd" minTickGap={44} tickMargin={8} />
            <YAxis tick={tick} tickLine={false} axisLine={false} domain={[3.5, 5.5]} ticks={[3.5, 4, 4.5, 5, 5.5]} tickFormatter={fmt} width={48} />
            {tip}
            {refLine(chart.ref)}
            <Line
              type="monotone"
              dataKey="y"
              stroke={BRAND}
              strokeWidth={2}
              strokeLinecap="round"
              dot={(p) => (p.index === ultimo ? <circle key={p.index} cx={p.cx} cy={p.cy} r={4.5} fill={BRAND} stroke="#fff" strokeWidth={2} /> : <g key={p.index} />)}
              activeDot={{ r: 5, fill: BRAND, stroke: '#fff', strokeWidth: 2 }}
              animationDuration={700}
            >
              <LabelList
                dataKey="y"
                content={(p) =>
                  p.index === ultimo ? (
                    <text x={p.x + 10} y={p.y + 4} fill={INK} fontSize={12} fontWeight={600} fontFamily={MONO}>
                      {fmt(p.value)}
                    </text>
                  ) : null
                }
              />
            </Line>
          </LineChart>
        ) : chart.tipo === 'columnas' ? (
          <BarChart data={datos} margin={{ top: 24, right: 16, left: 0, bottom: 0 }}>
            <CartesianGrid stroke={GRID} vertical={false} />
            <XAxis dataKey="x" tick={tick} tickLine={false} axisLine={{ stroke: AXIS }} tickMargin={8} />
            <YAxis tick={tick} tickLine={false} axisLine={false} domain={[0, 1000]} ticks={[0, 250, 500, 750, 1000]} tickFormatter={fmt} width={56} />
            {tip}
            <Bar dataKey="y" fill={BRAND} maxBarSize={24} radius={[4, 4, 0, 0]} animationDuration={700} />
            {refLine(chart.ref)}
          </BarChart>
        ) : (
          <BarChart data={datos} layout="vertical" margin={{ top: 8, right: 76, left: 0, bottom: 0 }}>
            <CartesianGrid stroke={GRID} horizontal={false} />
            <XAxis type="number" tick={tick} tickLine={false} axisLine={false} domain={[0, 8]} ticks={[0, 2, 4, 6, 8]} tickFormatter={(v) => `$${v} M`} />
            <YAxis type="category" dataKey="x" tick={{ fill: INK, fontSize: 12 }} tickLine={false} axisLine={{ stroke: AXIS }} width={168} />
            {tip}
            <Bar dataKey="y" fill={BRAND} barSize={22} radius={[0, 4, 4, 0]} animationDuration={700}>
              <LabelList dataKey="y" position="right" formatter={fmt} fill={INK} fontSize={12} fontWeight={600} fontFamily={MONO} />
            </Bar>
          </BarChart>
        )}
      </ResponsiveContainer>
    </div>
  )
}

export default memo(InsightChart)

export function InsightTable({ chart, datos }) {
  const fmt = formatters[chart.unidad]
  return (
    <div className="h-[250px] overflow-y-auto">
      <table className="w-full text-left text-[12.5px]">
        <thead>
          <tr className="border-b border-zinc-200 text-[11.5px] text-muted">
            <th className="py-2 font-medium">Periodo / categoría</th>
            <th className="py-2 text-right font-medium">{chart.serie}</th>
          </tr>
        </thead>
        <tbody>
          {datos.map((d) => (
            <tr key={d.x} className="border-b border-zinc-100 last:border-0">
              <td className="py-1.5 text-ink">{d.x}</td>
              <td className="num py-1.5 text-right text-ink">{fmt(d.y)}</td>
            </tr>
          ))}
          {chart.ref && (
            <tr>
              <td className="py-1.5 text-muted">{chart.ref.etiqueta.replace(/\s[\d$].*$/, '')}</td>
              <td className="num py-1.5 text-right text-muted">{fmt(chart.ref.valor)}</td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  )
}

export function InsightLegend({ chart }) {
  return (
    <span className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11.5px] text-zinc-600">
      <span className="flex items-center gap-1.5">
        <i className="h-2.5 w-2.5 rounded-sm bg-brand" /> {chart.serie}
      </span>
      {chart.ref && (
        <span className="flex items-center gap-1.5">
          <i className="w-4 border-t-[1.5px] border-dashed border-zinc-500" /> {chart.ref.etiqueta}
        </span>
      )}
    </span>
  )
}
