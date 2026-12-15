import { UserCheck } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { api } from '@/api'
import { usePrCtx } from './PrShell'
import { Spinner } from '@/components/ui/Spinner'
import { Panel, StatTile } from '@/components/vendor/dashboard'
import { formatDay } from '@/lib/format'

const inr = (n: number) => '₹' + n.toLocaleString('en-IN')

export function PrEarnings() {
  const { session } = usePrCtx()
  const { data: rows, isLoading } = useQuery({
    queryKey: ['pr-earnings'],
    queryFn: () => api.prEarnings(session.token),
    refetchInterval: 6000,
  })

  if (isLoading || !rows)
    return (
      <div className="py-16">
        <Spinner className="mx-auto" />
      </div>
    )

  const total = rows.reduce((s, r) => s + r.payout, 0)
  const arrived = rows.reduce((s, r) => s + r.arrived, 0)

  return (
    <div>
      <h1 className="mb-4 font-display text-2xl font-bold">Earnings</h1>

      <div className="grid grid-cols-5 gap-3">
        <div className="glass col-span-3 flex flex-col justify-center rounded-xl p-5 shadow-glow">
          <p className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
            Total owed to you
          </p>
          <p className="mt-1.5 font-display text-4xl font-bold leading-none text-afterglow">{inr(total)}</p>
        </div>
        <StatTile className="col-span-2" icon={UserCheck} label="Guests in" value={arrived} hint="you are paid on" />
      </div>

      <Panel title="By event" description="Paid per guest who walked in" className="mt-4" bodyClassName="p-0">
        <ul className="divide-y divide-border">
          {rows.map((r) => (
            <li key={r.event_id} className="flex items-center justify-between gap-2 px-4 py-3.5">
              <div className="min-w-0">
                <p className="truncate font-medium">{r.event_name}</p>
                <p className="truncate text-xs text-muted-foreground">
                  {formatDay(r.date)} · {r.arrived}/{r.registered} arrived · {inr(r.payout_per_head)}/head
                </p>
              </div>
              <p className="font-display text-lg font-bold">{inr(r.payout)}</p>
            </li>
          ))}
          {rows.length === 0 && (
            <li className="p-8 text-center text-sm text-muted-foreground">No earnings yet.</li>
          )}
        </ul>
      </Panel>

      <p className="mt-4 text-center text-xs text-muted-foreground">
        You are paid per guest who actually walks in, not just who registers. Pay out is settled by the club.
      </p>
    </div>
  )
}
