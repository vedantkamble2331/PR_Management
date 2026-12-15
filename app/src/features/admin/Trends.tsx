import { useQuery } from '@tanstack/react-query'
import { ArrivalsChart, CapacityGauge, PrPerformanceChart } from '@/components/charts/Charts'
import { Gauge, Clock, Crown, Repeat } from 'lucide-react'
import { api } from '@/api'
import { useAdminCtx } from './AdminShell'
import { Badge } from '@/components/ui/Badge'
import { PageSkeleton } from '@/components/ui/Skeleton'
import { StatTile, Panel, PanelEmpty } from '@/components/vendor/dashboard'

export function Trends() {
  const { session } = useAdminCtx()
  const { data, isLoading } = useQuery({
    queryKey: ['admin-trends'],
    queryFn: () => api.adminTrends(session.token),
  })

  if (isLoading || !data) return <PageSkeleton tiles={3} rows={3} />

  const topPr = data.per_pr[0]
  const peak = data.by_hour.reduce((a, b) => (b.count > a.count ? b : a), { label: '—', count: 0 })
  const capPct = Math.round(data.capacity_used * 100)

  return (
    <div>
      <div className="mb-6">
        <h1 className="font-display text-2xl font-bold">Trends</h1>
        <p className="text-sm text-muted-foreground">What is working across your nights.</p>
      </div>

      {/* Bento: five columns, and the double cell goes to the tile whose value
          is a person's name. The percentages and times beside it are a few
          characters each and read fine in a narrow cell. */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <StatTile
          icon={Gauge}
          label="Capacity used"
          value={`${capPct}%`}
          accent
          delta={capPct >= 85 ? 'Packed' : capPct >= 60 ? 'Healthy' : 'Room to grow'}
          deltaTone={capPct >= 85 ? 'up' : capPct >= 60 ? 'neutral' : 'down'}
        />
        <StatTile icon={Clock} label="Door peak" value={peak.label} hint="busiest hour" />
        <StatTile
          className="col-span-2"
          icon={Crown}
          label="Top PR"
          value={topPr?.pr_name ?? '—'}
          hint={topPr ? `${topPr.arrived} in` : undefined}
        />
        <StatTile icon={Repeat} label="Repeat guests" value={data.repeat_guests} hint="came back" />
      </div>

      <div className="mt-3 grid gap-3 lg:grid-cols-3">
        <Panel
          title="When the door peaks"
          description="Bars are arrivals each hour; the shaded area is the running total"
          className="lg:col-span-2"
        >
          {data.by_hour.length === 0 ? (
            <PanelEmpty>No arrivals recorded yet.</PanelEmpty>
          ) : (
            <>
              <ArrivalsChart points={data.by_hour} height={240} />
              <p className="mt-3 text-xs text-muted-foreground">{data.fill_label}.</p>
            </>
          )}
        </Panel>

        <Panel title="Capacity" description="How full the room got">
          {/* Trends reports a share, not raw head counts, so the gauge is given
              the percentage and its "N of M" line is suppressed. */}
          <CapacityGauge
            inside={Math.round(data.capacity_used * 100)}
            capacity={100}
            caption={null}
            height={200}
          />
          <p className="mt-2 text-center text-xs text-muted-foreground">
            {capPct >= 85 ? 'Packed' : capPct >= 60 ? 'Healthy' : 'Room to grow'}
          </p>
        </Panel>
      </div>

      <Panel
        title="Promised against delivered"
        description="Bars are registered and arrived; the line is the show-up rate the club pays on"
        className="mt-3"
      >
        {data.per_pr.length === 0 ? (
          <PanelEmpty>No PR activity yet.</PanelEmpty>
        ) : (
          <PrPerformanceChart
            rows={data.per_pr.map((r) => ({
              pr_code: r.pr_code,
              pr_name: r.pr_name,
              passes: 0,
              registered: r.registered,
              arrived: r.arrived,
              show_up_rate: r.show_up_rate,
              payout_per_head: 0,
              payout: 0,
              cover_collected: 0,
            }))}
          />
        )}
      </Panel>

      <Panel
        title="PR quality"
        description="Which PR brings guests who actually show up"
        className="mt-3"
        bodyClassName="p-0"
      >
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
                <th className="px-5 py-3 font-medium">PR</th>
                <th className="px-5 py-3 text-right font-medium">Registered</th>
                <th className="px-5 py-3 text-right font-medium">Arrived</th>
                <th className="px-5 py-3 text-right font-medium">Show-up rate</th>
              </tr>
            </thead>
            <tbody>
              {data.per_pr.map((r) => {
                const pct = Math.round(r.show_up_rate * 100)
                return (
                  <tr key={r.pr_code} className="border-b border-border/50 last:border-0">
                    <td className="px-5 py-3">
                      <span className="font-medium">{r.pr_name}</span> <Badge tone="primary">{r.pr_code}</Badge>
                    </td>
                    <td className="px-5 py-3 text-right tabular-nums">{r.registered}</td>
                    <td className="px-5 py-3 text-right tabular-nums">{r.arrived}</td>
                    <td className="px-5 py-3">
                      <div className="flex items-center justify-end gap-2">
                        <div className="h-1.5 w-20 overflow-hidden rounded-full bg-surface-2">
                          <div
                            className="h-full rounded-full"
                            style={{ width: `${pct}%`, background: 'linear-gradient(90deg,hsl(var(--primary)),hsl(var(--accent)))' }}
                          />
                        </div>
                        <span className="w-11 text-right tabular-nums">{pct}%</span>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  )
}
