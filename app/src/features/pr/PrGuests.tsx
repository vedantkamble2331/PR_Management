import { useQuery } from '@tanstack/react-query'
import { Ticket, Users, UserCheck, CalendarDays } from 'lucide-react'
import { api } from '@/api'
import { usePrCtx } from './PrShell'
import { Badge } from '@/components/ui/Badge'
import { Dropdown } from '@/components/ui/Dropdown'
import { Spinner } from '@/components/ui/Spinner'
import { StatTile, Panel } from '@/components/vendor/dashboard'
import { describeBreakdown } from '@/lib/breakdown'
import { formatDateTime } from '@/lib/format'

export function PrGuests() {
  const { session, dashboard, selectedEventId, setSelectedEventId } = usePrCtx()
  const { data: guests, isLoading } = useQuery({
    queryKey: ['pr-guests', selectedEventId],
    queryFn: () => api.prGuests(selectedEventId, session.token),
    enabled: !!selectedEventId,
    refetchInterval: 5000,
  })

  const people = (guests ?? []).reduce((s, g) => s + g.group_size, 0)
  const inside = (guests ?? []).reduce((s, g) => s + g.checked_in, 0)

  return (
    <div>
      <h1 className="mb-4 font-display text-2xl font-bold">My guests</h1>

      <Dropdown
        className="mb-4"
        icon={CalendarDays}
        groupLabel="Your nights"
        value={selectedEventId}
        onChange={setSelectedEventId}
        items={dashboard.links.map((l) => ({
          value: l.event_id,
          label: l.event_name,
          sub: formatDateTime(l.date),
          meta: String(l.registered),
          metaSub: 'registered',
        }))}
      />

      {isLoading ? (
        <div className="py-16">
          <Spinner className="mx-auto" />
        </div>
      ) : (
        <>
          <div className="mb-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <StatTile className="col-span-2" icon={Users} label="People" value={people} accent />
            <StatTile icon={Ticket} label="Passes" value={guests?.length ?? 0} />
            <StatTile icon={UserCheck} label="Arrived" value={inside} />
          </div>

          <Panel title="Guests" description="Registered through your link" bodyClassName="p-0">
            <ul className="divide-y divide-border">
              {guests?.map((g, i) => {
                const allIn = g.checked_in >= g.group_size
                const partial = g.checked_in > 0 && !allIn
                return (
                  <li key={i} className="flex items-center justify-between gap-2 px-4 py-3.5">
                    <div className="min-w-0">
                      <p className="truncate font-medium">{g.name}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        ••••{g.phone_last4} · {describeBreakdown(g.breakdown)}
                      </p>
                    </div>
                    {allIn ? (
                      <Badge tone="success">All in</Badge>
                    ) : partial ? (
                      <Badge tone="warning">
                        {g.checked_in}/{g.group_size}
                      </Badge>
                    ) : (
                      <Badge tone="neutral">Not in</Badge>
                    )}
                  </li>
                )
              })}
              {guests?.length === 0 && (
                <li className="p-8 text-center text-sm text-muted-foreground">
                  No guests yet. Share your link to start filling the list.
                </li>
              )}
            </ul>
          </Panel>

          <p className="mt-4 text-center text-xs text-muted-foreground/70">
            You only ever see guests registered through your own link.
          </p>
        </>
      )}
    </div>
  )
}
