import { useId } from 'react'
import {
  Area,
  Bar,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  PolarAngleAxis,
  RadialBar,
  RadialBarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { LivePoint, PrReportRow } from '@/api/types'

export const tooltipStyle = {
  background: 'hsl(var(--surface-2))',
  border: '1px solid hsl(var(--border))',
  borderRadius: 8,
  fontSize: 12,
  color: 'hsl(var(--foreground))',
}

const tick = { fontSize: 10, fill: 'hsl(var(--muted-foreground))' }
const legend = { fontSize: 11, color: 'hsl(var(--muted-foreground))' }
const grid = { stroke: 'hsl(var(--border))', strokeDasharray: '3 3' }

/**
 * A vertical fade for a bar or an area: full strength at the top, nearly gone
 * at the baseline. Ids must be unique per chart instance, so every component
 * builds its own from useId rather than hardcoding one.
 */
function FadeGradient({ id, color, from = 0.95, to = 0.08 }: { id: string; color: string; from?: number; to?: number }) {
  return (
    <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor={color} stopOpacity={from} />
      <stop offset="100%" stopColor={color} stopOpacity={to} />
    </linearGradient>
  )
}

/**
 * Arrivals over the night. Three readings of one series: gradient bars for the
 * count in each interval, a gradient area for the running total, and the line
 * on top of that area so the trend stays legible where the fill is pale.
 */
export function ArrivalsChart({ points, height = 240 }: { points: LivePoint[]; height?: number }) {
  const uid = useId().replace(/:/g, '')
  const barFill = `${uid}-bar`
  const areaFill = `${uid}-area`

  let running = 0
  const data = points.map((p) => {
    running += p.count
    return { ...p, cumulative: running }
  })

  return (
    <ResponsiveContainer width="100%" height={height}>
      <ComposedChart data={data} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
        <defs>
          <FadeGradient id={barFill} color="hsl(var(--accent))" />
          <FadeGradient id={areaFill} color="hsl(var(--primary))" from={0.38} to={0} />
        </defs>
        <CartesianGrid {...grid} vertical={false} />
        <XAxis dataKey="label" tick={tick} interval="preserveStartEnd" />
        <YAxis yAxisId="left" tick={tick} allowDecimals={false} />
        <YAxis yAxisId="right" orientation="right" tick={tick} allowDecimals={false} />
        <Tooltip cursor={{ fill: 'hsl(var(--surface-2))' }} contentStyle={tooltipStyle} />
        <Legend wrapperStyle={legend} iconType="circle" iconSize={8} />
        <Bar yAxisId="left" dataKey="count" name="Arrivals" radius={[4, 4, 0, 0]} fill={`url(#${barFill})`} />
        <Area
          yAxisId="right"
          type="monotone"
          dataKey="cumulative"
          name="Running total"
          stroke="hsl(var(--primary))"
          strokeWidth={2}
          fill={`url(#${areaFill})`}
          activeDot={{ r: 4 }}
        />
      </ComposedChart>
    </ResponsiveContainer>
  )
}

/**
 * Per-PR performance: gradient bars compare promised against delivered, and
 * the line is the show-up rate the payout is calculated on.
 */
export function PrPerformanceChart({ rows, height = 260 }: { rows: PrReportRow[]; height?: number }) {
  const uid = useId().replace(/:/g, '')
  const regFill = `${uid}-reg`
  const arrFill = `${uid}-arr`

  const data = rows.map((r) => ({
    pr: r.pr_name,
    registered: r.registered,
    arrived: r.arrived,
    rate: Math.round(r.show_up_rate * 100),
  }))

  return (
    <ResponsiveContainer width="100%" height={height}>
      <ComposedChart data={data} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
        <defs>
          <FadeGradient id={regFill} color="hsl(var(--tertiary))" from={0.85} to={0.12} />
          <FadeGradient id={arrFill} color="hsl(var(--accent))" />
        </defs>
        <CartesianGrid {...grid} vertical={false} />
        <XAxis dataKey="pr" tick={tick} interval={0} angle={-18} textAnchor="end" height={48} />
        <YAxis yAxisId="left" tick={tick} allowDecimals={false} />
        <YAxis yAxisId="right" orientation="right" tick={tick} unit="%" domain={[0, 100]} />
        <Tooltip cursor={{ fill: 'hsl(var(--surface-2))' }} contentStyle={tooltipStyle} />
        <Legend wrapperStyle={legend} iconType="circle" iconSize={8} />
        <Bar yAxisId="left" dataKey="registered" name="Registered" radius={[4, 4, 0, 0]} fill={`url(#${regFill})`} />
        <Bar yAxisId="left" dataKey="arrived" name="Arrived" radius={[4, 4, 0, 0]} fill={`url(#${arrFill})`} />
        <Line
          yAxisId="right"
          type="monotone"
          dataKey="rate"
          name="Show-up %"
          stroke="hsl(var(--primary))"
          strokeWidth={2}
          dot={{ r: 3 }}
        />
      </ComposedChart>
    </ResponsiveContainer>
  )
}

/**
 * Payout split by promoter, as horizontal gradient bars. A ranked bar beats a
 * pie here: the question is who is owed most, and by how much over the next.
 */
export function PayoutSplitChart({ rows, height = 240 }: { rows: PrReportRow[]; height?: number }) {
  const uid = useId().replace(/:/g, '')
  const data = [...rows]
    .filter((r) => r.payout > 0)
    .sort((a, b) => b.payout - a.payout)
    .map((r) => ({ pr: r.pr_name, payout: r.payout }))

  return (
    <ResponsiveContainer width="100%" height={height}>
      <ComposedChart data={data} layout="vertical" margin={{ top: 4, right: 16, left: 8, bottom: 0 }}>
        <defs>
          {/* Horizontal here: the fade has to run along the bar, not down it. */}
          <linearGradient id={`${uid}-h`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="hsl(var(--tertiary))" stopOpacity={0.95} />
            <stop offset="100%" stopColor="hsl(var(--accent))" stopOpacity={0.95} />
          </linearGradient>
        </defs>
        <CartesianGrid {...grid} horizontal={false} />
        <XAxis type="number" tick={tick} allowDecimals={false} />
        <YAxis type="category" dataKey="pr" width={92} tick={tick} />
        <Tooltip
          cursor={{ fill: 'hsl(var(--surface-2))' }}
          contentStyle={tooltipStyle}
          formatter={(v) => ['₹' + Number(v ?? 0).toLocaleString('en-IN'), 'Payout']}
        />
        <Bar dataKey="payout" radius={[0, 6, 6, 0]} fill={`url(#${uid}-h)`}>
          {data.map((_, i) => (
            <Cell key={i} />
          ))}
        </Bar>
      </ComposedChart>
    </ResponsiveContainer>
  )
}

/**
 * Capacity as a radial gauge: one number against its ceiling, which a bar
 * chart of a single value cannot show. Turns red once the room is over.
 */
export function CapacityGauge({
  inside,
  capacity,
  height = 200,
  /** Overrides the "N of M" line. Pass null where raw counts are not known. */
  caption,
}: {
  inside: number
  capacity: number
  height?: number
  caption?: string | null
}) {
  const uid = useId().replace(/:/g, '')
  const pct = capacity ? Math.round((inside / capacity) * 100) : 0
  const over = inside > capacity
  const data = [{ name: 'Capacity', value: Math.min(pct, 100) }]

  return (
    <div className="relative" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <RadialBarChart
          data={data}
          innerRadius="72%"
          outerRadius="100%"
          startAngle={210}
          endAngle={-30}
          barSize={16}
        >
          <defs>
            <linearGradient id={`${uid}-g`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor={over ? 'hsl(var(--danger))' : 'hsl(var(--tertiary))'} />
              <stop offset="100%" stopColor={over ? 'hsl(var(--danger))' : 'hsl(var(--accent))'} />
            </linearGradient>
          </defs>
          <PolarAngleAxis type="number" domain={[0, 100]} angleAxisId={0} tick={false} />
          <RadialBar
            background={{ fill: 'hsl(var(--surface-2))' }}
            dataKey="value"
            cornerRadius={8}
            fill={`url(#${uid}-g)`}
          />
        </RadialBarChart>
      </ResponsiveContainer>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
        <p className="font-display text-3xl font-bold leading-none">{pct}%</p>
        {caption !== null && (
          <p className="mt-1 text-xs text-muted-foreground">
            {caption ?? `${inside} of ${capacity}`}
          </p>
        )}
      </div>
    </div>
  )
}
