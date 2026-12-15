import { useQuery } from '@tanstack/react-query'
import { Wallet, UserCheck, ClipboardList, Coins } from 'lucide-react'
import { api } from '@/api'
import { useAdminCtx } from './AdminShell'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { PageSkeleton } from '@/components/ui/Skeleton'
import { StatTile, Panel } from '@/components/vendor/dashboard'
import { downloadCSV } from '@/lib/csv'

const inr = (n: number) => '₹' + n.toLocaleString('en-IN')

export function Payouts() {
  const { session, selectedEventId, selectedEvent } = useAdminCtx()
  const { data: rows, isLoading } = useQuery({
    queryKey: ['admin-prreport', selectedEventId],
    queryFn: () => api.adminPrReport(selectedEventId, session.token),
    enabled: !!selectedEventId,
  })

  if (isLoading || !rows) return <PageSkeleton tiles={4} rows={4} />

  const t = rows.reduce(
    (a, r) => ({
      passes: a.passes + r.passes,
      registered: a.registered + r.registered,
      arrived: a.arrived + r.arrived,
      payout: a.payout + r.payout,
      cover: a.cover + r.cover_collected,
    }),
    { passes: 0, registered: 0, arrived: 0, payout: 0, cover: 0 },
  )

  const exportCsv = () => {
    const data: (string | number)[][] = [
      ['PR', 'Code', 'Passes', 'People registered', 'People arrived', 'Show-up %', '₹/head', 'Payout ₹', 'Cover collected ₹'],
      ...rows.map((r) => [
        r.pr_name,
        r.pr_code,
        r.passes,
        r.registered,
        r.arrived,
        Math.round(r.show_up_rate * 100),
        r.payout_per_head,
        r.payout,
        r.cover_collected,
      ]),
      ['TOTAL', '', t.passes, t.registered, t.arrived, '', '', t.payout, t.cover],
    ]
    const name = (selectedEvent?.event_name ?? 'event').replace(/[^a-z0-9]+/gi, '-').toLowerCase()
    downloadCSV(`${name}-pr-payouts`, data)
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="font-display text-2xl font-bold">PR payouts</h1>
        <p className="text-sm text-muted-foreground">Paid per guest who actually arrived.</p>
      </div>

      <div className="mb-3 grid grid-cols-2 gap-3 lg:grid-cols-5">
        <StatTile className="col-span-2" icon={Wallet} label="Total payout" value={inr(t.payout)} accent />
        <StatTile icon={UserCheck} label="People arrived" value={t.arrived} hint="through the door" />
        <StatTile icon={ClipboardList} label="Registered" value={t.registered} hint="on the list" />
        <StatTile icon={Coins} label="Cover" value={inr(t.cover)} hint="collected at the door" />
      </div>

      <Panel
        title="Per-PR breakdown"
        description="Payout = people who arrived × that PR's rate"
        bodyClassName="p-0"
        action={
          <Button onClick={exportCsv} variant="secondary" size="sm" disabled={rows.length === 0}>
            Export CSV
          </Button>
        }
      >
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
                <th className="px-5 py-3 font-medium">PR</th>
                <th className="px-5 py-3 text-right font-medium">Passes</th>
                <th className="px-5 py-3 text-right font-medium">Reg.</th>
                <th className="px-5 py-3 text-right font-medium">Arrived</th>
                <th className="px-5 py-3 text-right font-medium">Show-up</th>
                <th className="px-5 py-3 text-right font-medium">₹/head</th>
                <th className="px-5 py-3 text-right font-medium">Payout</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.pr_code} className="border-b border-border/50 last:border-0 hover:bg-surface-2/40">
                  <td className="px-5 py-3">
                    <span className="font-medium">{r.pr_name}</span>{' '}
                    <Badge tone="primary">{r.pr_code}</Badge>
                  </td>
                  <td className="px-5 py-3 text-right tabular-nums">{r.passes}</td>
                  <td className="px-5 py-3 text-right tabular-nums">{r.registered}</td>
                  <td className="px-5 py-3 text-right tabular-nums">{r.arrived}</td>
                  <td className="px-5 py-3 text-right tabular-nums">
                    <ShowUp rate={r.show_up_rate} />
                  </td>
                  <td className="px-5 py-3 text-right tabular-nums text-muted-foreground">{inr(r.payout_per_head)}</td>
                  <td className="px-5 py-3 text-right font-semibold tabular-nums">{inr(r.payout)}</td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-muted-foreground">
                    No registrations yet.
                  </td>
                </tr>
              )}
            </tbody>
            {rows.length > 0 && (
              <tfoot>
                <tr className="border-t border-border font-semibold">
                  <td className="px-5 py-3">Total</td>
                  <td className="px-5 py-3 text-right tabular-nums">{t.passes}</td>
                  <td className="px-5 py-3 text-right tabular-nums">{t.registered}</td>
                  <td className="px-5 py-3 text-right tabular-nums">{t.arrived}</td>
                  <td className="px-5 py-3" />
                  <td className="px-5 py-3" />
                  <td className="px-5 py-3 text-right tabular-nums text-afterglow">{inr(t.payout)}</td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </Panel>

      <p className="mt-4 text-xs text-muted-foreground">
        Payout = people who arrived × that PR's rate (falling back to the club default). Cover collected is what the door
        recorded as paid, which we will confirm the exact rules for with you.
      </p>
    </div>
  )
}

function ShowUp({ rate }: { rate: number }) {
  const pct = Math.round(rate * 100)
  const tone = pct >= 70 ? 'text-success' : pct >= 45 ? 'text-warning' : 'text-danger'
  return <span className={tone}>{pct}%</span>
}
