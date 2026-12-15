import { useQuery } from '@tanstack/react-query'
import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { ArrivalsChart, CapacityGauge } from '@/components/charts/Charts'
import { Users, Gauge, ClipboardList, TrendingUp } from 'lucide-react'
import { api } from '@/api'
import { useAdminCtx } from './AdminShell'
import { Badge } from '@/components/ui/Badge'
import { PageSkeleton } from '@/components/ui/Skeleton'
import { StatTile, Panel, PanelEmpty } from '@/components/vendor/dashboard'
import { formatTime } from '@/lib/format'

export function Live() {
  const { session, selectedEventId, selectedEvent } = useAdminCtx()
  const { data, isLoading } = useQuery({
    queryKey: ['admin-live', selectedEventId],
    queryFn: () => api.adminLive(selectedEventId, session.token),
    enabled: !!selectedEventId,
    refetchInterval: 2500,
  })

  if (isLoading || !data) return <PageSkeleton tiles={4} rows={5} />

  const pct = data.capacity ? Math.min(100, Math.round((data.inside / data.capacity) * 100)) : 0
  const over = data.inside > data.capacity
  const showRate = data.registered ? Math.round((data.inside / data.registered) * 100) : 0
  const showBand = showRate >= 70 ? 'Strong' : showRate >= 45 ? 'Steady' : 'Low'

  return (
    <div>
      <div className="mb-6 flex items-center gap-2">
        <span className="relative flex h-2.5 w-2.5">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-75" />
          <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-primary" />
        </span>
        {/* The event switcher sits directly above this heading, so naming
            the night again here is the same word twice on one screen. */}
        <h1 className="font-display text-2xl font-bold">Live night</h1>
      </div>

      {/* Bento: the number that matters tonight gets the big cell, with the
          gauge inside it, and the supporting figures sit around it. The old
          layout gave four equal tiles and then a whole panel to one bar, which
          is where most of the empty space came from. */}
      <div className="grid auto-rows-[minmax(0,auto)] grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="glass col-span-2 row-span-2 flex flex-col rounded-xl p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-medium uppercase text-muted-foreground sm:text-xs sm:tracking-wide">
              Inside now
            </span>
            <span className="grid h-6 w-6 place-items-center rounded-lg bg-primary/10 text-primary sm:h-8 sm:w-8">
              <Users className="h-3 w-3 sm:h-4 sm:w-4" />
            </span>
          </div>
          <div className="flex flex-1 items-center gap-4">
            <div>
              <p className="font-display text-5xl font-bold leading-none text-afterglow sm:text-6xl">
                {data.inside}
              </p>
              <p className="mt-2">
                {over ? (
                  <Badge tone="danger">Over capacity</Badge>
                ) : (
                  <span className="rounded-full bg-success/15 px-2 py-0.5 text-xs font-semibold text-success">
                    {pct}% full
                  </span>
                )}
              </p>
            </div>
            <div className="ml-auto w-[42%] min-w-[110px]">
              <CapacityGauge inside={data.inside} capacity={data.capacity} height={132} caption={null} />
            </div>
          </div>
        </div>

        <StatTile icon={ClipboardList} label="Registered" value={data.registered} hint="on the list" />
        <StatTile
          icon={TrendingUp}
          label="Show-up"
          value={`${showRate}%`}
          delta={showBand}
          deltaTone={showRate >= 70 ? 'up' : showRate >= 45 ? 'neutral' : 'down'}
        />

        {/* The capacity bar, folded in as a wide cell rather than its own panel. */}
        <div className="glass col-span-2 flex flex-col justify-center rounded-xl p-4">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="flex items-center gap-1.5 font-medium uppercase text-muted-foreground sm:tracking-wide">
              <Gauge className="h-3.5 w-3.5" />
              Capacity
            </span>
            <span className="tabular-nums text-muted-foreground">
              {data.inside} / {data.capacity}
            </span>
          </div>
          <div className="mt-2.5 h-2.5 overflow-hidden rounded-full bg-surface-2">
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{
                width: `${pct}%`,
                background: over
                  ? 'hsl(var(--danger))'
                  : 'linear-gradient(90deg,hsl(var(--primary)),hsl(var(--accent)))',
              }}
            />
          </div>
        </div>
      </div>

      <div className="mt-3 grid gap-3 lg:grid-cols-2">
        <Panel title="Arrivals" description="Per 15 minutes, with the running total">
          {data.arrivals.length === 0 ? (
            <PanelEmpty>No arrivals yet.</PanelEmpty>
          ) : (
            <ArrivalsChart points={data.arrivals} height={220} />
          )}
        </Panel>

        <Panel title="Arrivals by PR" description="Who is pulling the room tonight">
          {data.per_pr.length === 0 ? (
            <PanelEmpty>No PRs yet.</PanelEmpty>
          ) : (
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={data.per_pr} layout="vertical" margin={{ top: 0, right: 8, left: 8, bottom: 0 }}>
                <XAxis type="number" hide allowDecimals={false} />
                <YAxis type="category" dataKey="pr_name" width={80} tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} />
                <Tooltip cursor={{ fill: 'hsl(var(--surface-2))' }} contentStyle={tooltipStyle} />
                <Bar dataKey="arrived" radius={[0, 4, 4, 0]}>
                  {data.per_pr.map((_, i) => (
                    <Cell key={i} fill="hsl(var(--primary))" />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </Panel>
      </div>

      {/* Recent check-ins */}
      <Panel title="Latest check-ins" className="mt-3" bodyClassName="px-5 py-2">
        {data.recent.length === 0 ? (
          <PanelEmpty>Nobody in yet.</PanelEmpty>
        ) : (
          <ul className="divide-y divide-border">
            {data.recent.map((c, i) => (
              <li key={i} className="flex items-center justify-between py-3 text-sm">
                <span>
                  <span className="font-medium">{c.name}</span>{' '}
                  <span className="text-muted-foreground">· {c.pr_code}</span>
                </span>
                <span className="flex items-center gap-2 text-xs text-muted-foreground">
                  +{c.admitted} · {formatTime(c.time)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      {selectedEvent && selectedEvent.status === 'closed' && (
        <p className="mt-4 text-center text-xs text-muted-foreground">Registration for this event is closed.</p>
      )}
    </div>
  )
}

const tooltipStyle = {
  background: 'hsl(var(--surface-2))',
  border: '1px solid hsl(var(--border))',
  borderRadius: 8,
  fontSize: 12,
  color: 'hsl(var(--foreground))',
}
