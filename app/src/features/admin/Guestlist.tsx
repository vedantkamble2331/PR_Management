import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { api } from '@/api'
import { useAdminCtx } from './AdminShell'
import { Ticket, Users, UserCheck, Coins } from 'lucide-react'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { SearchFilter } from '@/components/ui/SearchFilter'
import { PageSkeleton } from '@/components/ui/Skeleton'
import { StatTile, Panel } from '@/components/vendor/dashboard'
import { describeBreakdown } from '@/lib/breakdown'
import { downloadCSV } from '@/lib/csv'
import { formatDateTime } from '@/lib/format'

type StatusFilter = 'all' | 'registered' | 'arrived'

export function Guestlist() {
  const { session, selectedEventId, selectedEvent } = useAdminCtx()
  const { data: guests, isLoading } = useQuery({
    queryKey: ['admin-guests', selectedEventId],
    queryFn: () => api.adminGuests(selectedEventId, session.token),
    enabled: !!selectedEventId,
    refetchInterval: 4000,
  })
  const [q, setQ] = useState('')
  const [pr, setPr] = useState('all')
  const [status, setStatus] = useState<StatusFilter>('all')

  const prCodes = useMemo(() => [...new Set((guests ?? []).map((g) => g.pr_code))].sort(), [guests])

  const filtered = useMemo(() => {
    const digits = q.replace(/\D/g, '')
    return (guests ?? []).filter((g) => {
      if (pr !== 'all' && g.pr_code !== pr) return false
      if (status === 'arrived' && g.checked_in === 0) return false
      if (status === 'registered' && g.checked_in > 0) return false
      if (q.trim()) {
        const byName = g.name.toLowerCase().includes(q.toLowerCase())
        const byPhone = digits.length >= 3 && g.phone.replace(/\D/g, '').includes(digits)
        if (!byName && !byPhone) return false
      }
      return true
    })
  }, [guests, q, pr, status])

  const totals = useMemo(() => {
    const people = filtered.reduce((s, g) => s + g.group_size, 0)
    const inside = filtered.reduce((s, g) => s + g.checked_in, 0)
    const cover = filtered.reduce((s, g) => s + (g.cover_paid ?? 0), 0)
    return { passes: filtered.length, people, inside, cover }
  }, [filtered])

  const exportCsv = () => {
    const rows: (string | number)[][] = [
      ['Name', 'Phone', 'PR', 'Couples', 'Stags', 'Ladies', 'Group size', 'Checked in', 'Status', 'Cover paid (₹)', 'Registered'],
      ...filtered.map((g) => [
        g.name,
        g.phone,
        g.pr_code,
        g.breakdown.couples,
        g.breakdown.stags,
        g.breakdown.ladies,
        g.group_size,
        g.checked_in,
        g.checked_in >= g.group_size ? 'all in' : g.checked_in > 0 ? 'partial' : 'registered',
        g.cover_paid ?? 0,
        formatDateTime(g.created_at),
      ]),
    ]
    const name = (selectedEvent?.event_name ?? 'guestlist').replace(/[^a-z0-9]+/gi, '-').toLowerCase()
    downloadCSV(`${name}-guestlist`, rows)
  }

  if (isLoading || !guests) return <PageSkeleton tiles={0} rows={6} />

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold">Guestlist</h1>
          <p className="text-sm text-muted-foreground">Everyone on the list for this night.</p>
        </div>
        <Button onClick={exportCsv} variant="secondary" disabled={filtered.length === 0}>
          Export to Excel (CSV)
        </Button>
      </div>

      <div className="mb-4 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatTile icon={Ticket} label="Passes" value={totals.passes} />
        <StatTile icon={Users} label="People" value={totals.people} accent />
        <StatTile
          icon={UserCheck}
          label="Inside"
          value={totals.inside}
          hint={`${totals.people ? Math.round((totals.inside / totals.people) * 100) : 0}% in`}
        />
        <StatTile icon={Coins} label="Cover" value={`₹${totals.cover.toLocaleString('en-IN')}`} />
      </div>

      {/* PR and status live behind the filter icon rather than as two selects
          that wrap onto their own line on a phone. */}
      <SearchFilter
        className="mb-3"
        value={q}
        onChange={setQ}
        placeholder="Search name or phone…"
        groups={[
          {
            id: 'pr',
            label: 'PR',
            value: pr,
            neutral: 'all',
            onChange: setPr,
            options: [{ value: 'all', label: 'All PRs' }, ...prCodes.map((c) => ({ value: c, label: c }))],
          },
          {
            id: 'status',
            label: 'Status',
            value: status,
            neutral: 'all',
            onChange: (v) => setStatus(v as StatusFilter),
            options: [
              { value: 'all', label: 'All statuses' },
              { value: 'registered', label: 'Not arrived' },
              { value: 'arrived', label: 'Arrived' },
            ],
          },
        ]}
      />

      <Panel title="Guests" description={`${filtered.length} of ${guests.length} shown`} bodyClassName="p-0">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
                <th className="px-4 py-2.5 font-medium">Name</th>
                <th className="px-4 py-2.5 font-medium">Phone</th>
                <th className="px-4 py-2.5 font-medium">PR</th>
                <th className="px-4 py-2.5 font-medium">Composition</th>
                <th className="px-4 py-2.5 text-right font-medium">In / size</th>
                <th className="px-4 py-2.5 text-right font-medium">Cover</th>
                <th className="px-4 py-2.5 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((g) => {
                const allIn = g.checked_in >= g.group_size
                const partial = g.checked_in > 0 && !allIn
                return (
                  <tr key={g.pass_id} className="border-b border-border/50 last:border-0 hover:bg-surface-2/40">
                    <td className="px-4 py-2.5 font-medium">{g.name}</td>
                    <td className="px-4 py-2.5 text-muted-foreground">{g.phone}</td>
                    <td className="px-4 py-2.5">
                      <Badge tone="primary">{g.pr_code}</Badge>
                    </td>
                    <td className="px-4 py-2.5 text-muted-foreground">{describeBreakdown(g.breakdown)}</td>
                    <td className="px-4 py-2.5 text-right tabular-nums">
                      {g.checked_in} / {g.group_size}
                    </td>
                    <td className="px-4 py-2.5 text-right tabular-nums text-muted-foreground">
                      {g.cover_paid ? `₹${g.cover_paid.toLocaleString('en-IN')}` : '—'}
                    </td>
                    <td className="px-4 py-2.5">
                      {allIn ? (
                        <Badge tone="success">All in</Badge>
                      ) : partial ? (
                        <Badge tone="warning">Partial</Badge>
                      ) : (
                        <Badge tone="neutral">Registered</Badge>
                      )}
                    </td>
                  </tr>
                )
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-sm text-muted-foreground">
                    No guests match.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  )
}
