import {
  ResponsiveContainer, AreaChart, Area, LineChart, Line, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip,
} from 'recharts'
import { ChartLegend, ChartTooltip, SERIES_SWATCH, chartColors, quietAxis, seriesColor } from '@windesign-ds/react'
import { monthLabel, compactMoney } from '../lib/format'

// Series colours come from design tokens: Cobalt (accent) leads, costs use the
// danger colour, and anything else takes the categorical chart palette.
const TONES = {
  accent: { color: 'var(--ds-color-accent-600)', swatch: 'bg-accent-600' },
  danger: { color: 'var(--ds-color-status-danger-solid)', swatch: 'bg-status-danger-solid' },
  success: { color: 'var(--ds-color-status-success-solid)', swatch: 'bg-status-success-solid' },
}
const tone = (k, i) => TONES[k.tone] || { color: seriesColor(i + 1), swatch: SERIES_SWATCH[i % SERIES_SWATCH.length] }
const PALETTE = Array.from({ length: 9 }, (_, i) => seriesColor(i + 1))

const tick = { fontSize: 11, fill: 'var(--ds-color-text-tertiary)' }
const tooltip = (labelFormatter) => <Tooltip cursor={{ fill: chartColors.cursor, stroke: chartColors.grid }} content={<ChartTooltip formatValue={(v) => compactMoney(v)} formatLabel={labelFormatter} />} />

function Plot({ height, keys, children }) {
  return (
    <div className="flex min-w-0 flex-col gap-3">
      {keys.length > 1 && <ChartLegend items={keys.map((k, i) => ({ label: k.label, swatch: tone(k, i).swatch }))} />}
      <div style={{ height }} className="min-w-0">
        <ResponsiveContainer width="100%" height="100%">{children}</ResponsiveContainer>
      </div>
    </div>
  )
}

const axes = (xKey, xFmt) => [
  <CartesianGrid key="g" strokeDasharray="3 3" stroke={chartColors.grid} vertical={false} />,
  <XAxis key="x" dataKey={xKey} tickFormatter={xFmt} tick={tick} {...quietAxis} minTickGap={12} />,
  <YAxis key="y" tickFormatter={(v) => compactMoney(v)} tick={tick} {...quietAxis} width={64} />,
]

export function AreaTrend({ data, keys, height = 240 }) {
  return (
    <Plot height={height} keys={keys}>
      <AreaChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
        <defs>
          {keys.map((k, i) => (
            <linearGradient key={k.key} id={`g-${k.key}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={tone(k, i).color} stopOpacity={0.22} />
              <stop offset="100%" stopColor={tone(k, i).color} stopOpacity={0.02} />
            </linearGradient>
          ))}
        </defs>
        {axes('month', monthLabel)}
        {tooltip(monthLabel)}
        {keys.map((k, i) => (
          <Area key={k.key} type="monotone" dataKey={k.key} name={k.label} stroke={tone(k, i).color} strokeWidth={2} fill={`url(#g-${k.key})`} activeDot={{ r: 4, strokeWidth: 0 }} />
        ))}
      </AreaChart>
    </Plot>
  )
}

export function BarTrend({ data, keys, height = 240, xKey = 'month', xFmt = monthLabel }) {
  return (
    <Plot height={height} keys={keys}>
      <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }} barGap={2}>
        {axes(xKey, xFmt)}
        {tooltip(xFmt)}
        {keys.map((k, i) => (
          <Bar key={k.key} dataKey={k.key} name={k.label} fill={tone(k, i).color} radius={[4, 4, 0, 0]} maxBarSize={28} />
        ))}
      </BarChart>
    </Plot>
  )
}

export function LineTrend({ data, keys, height = 240 }) {
  return (
    <Plot height={height} keys={keys}>
      <LineChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
        {axes('month', monthLabel)}
        {tooltip(monthLabel)}
        {keys.map((k, i) => (
          <Line key={k.key} type="monotone" dataKey={k.key} name={k.label} stroke={tone(k, i).color} strokeWidth={2} dot={false} activeDot={{ r: 4, strokeWidth: 0 }} />
        ))}
      </LineChart>
    </Plot>
  )
}

export function Donut({ data, height = 240 }) {
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <div style={{ height }} className="min-w-0">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={data} dataKey="value" nameKey="name" innerRadius="58%" outerRadius="88%" paddingAngle={2} stroke="none">
              {data.map((d, i) => <Cell key={i} fill={PALETTE[i % PALETTE.length]} />)}
            </Pie>
            <Tooltip content={<ChartTooltip formatValue={(v) => compactMoney(v)} />} />
          </PieChart>
        </ResponsiveContainer>
      </div>
      <ChartLegend className="justify-center" items={data.map((d, i) => ({ label: d.name, swatch: SERIES_SWATCH[i % SERIES_SWATCH.length] }))} />
    </div>
  )
}

export { PALETTE }
