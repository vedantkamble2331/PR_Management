import { useParams, useSearchParams, useNavigate, Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { api } from '@/api'
import { GuestShell } from '@/components/GuestShell'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { Card } from '@/components/ui/Card'
import { CountdownPill } from '@/components/CountdownPill'
import { FullPageSpinner } from '@/components/ui/Spinner'
import { EventPoster } from '@/components/EventPoster'
import { formatDay, formatTime } from '@/lib/format'
import { titleCaseCode } from '@/lib/text'

export function EventPage() {
  const { eventId = '' } = useParams()
  const [params] = useSearchParams()
  const pr = params.get('pr') ?? ''
  const navigate = useNavigate()

  const { data: event, isLoading, isError } = useQuery({
    queryKey: ['event', eventId],
    queryFn: () => api.getEvent(eventId),
  })

  if (isLoading) {
    return (
      <GuestShell>
        <FullPageSpinner label="Loading the event…" />
      </GuestShell>
    )
  }

  if (isError || !event) {
    return (
      <GuestShell>
        <Card className="mt-10 p-6 text-center">
          <p className="text-lg font-semibold">We couldn't find this event</p>
          <p className="mt-2 text-sm text-muted-foreground">
            The link may be old or mistyped. Ask your PR for a fresh invite link.
          </p>
        </Card>
      </GuestShell>
    )
  }

  const linkIncomplete = !pr
  const regClosed = !event.reg_open

  return (
    <GuestShell clubName={event.club_name}>
      <EventPoster name={event.event_name} posterUrl={event.poster_url} className="animate-fade-up" />

      <div className="mt-5 animate-fade-up" style={{ animationDelay: '60ms' }}>
        {pr && (
          <Badge tone="primary" className="mb-3">
            Invited by {titleCaseCode(pr)}
          </Badge>
        )}
        <h1 className="font-display text-3xl font-bold leading-tight text-afterglow">{event.event_name}</h1>
        {event.venue && <p className="mt-1 text-sm text-muted-foreground">{event.venue}</p>}

        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
          <span>{formatDay(event.date)}</span>
          <span className="text-border">•</span>
          <span>Doors {formatTime(event.date)}</span>
        </div>

        {event.description && (
          <p className="mt-4 text-[15px] leading-relaxed text-foreground/90">{event.description}</p>
        )}
      </div>

      <div className="mt-6 flex flex-col items-center gap-3">
        {!regClosed ? (
          <CountdownPill targetIso={event.reg_close} className="w-full" />
        ) : (
          <Card className="w-full border-danger/40 bg-danger/10 p-4 text-center text-danger">
            <p className="font-semibold">Guestlist closed</p>
            <p className="mt-1 text-sm text-danger/80">Registration for this event has ended.</p>
          </Card>
        )}

        {event.at_capacity && !regClosed && (
          <p className="text-center text-xs text-warning">
            Filling fast, close to capacity. Register soon to be sure of entry.
          </p>
        )}

        {linkIncomplete && !regClosed && (
          <p className="text-center text-xs text-muted-foreground">
            This link is missing its PR code. You can still register, but ask your PR for their link
            so your entry is credited to them.
          </p>
        )}

        <Button
          fullWidth
          size="lg"
          disabled={regClosed}
          onClick={() =>
            navigate(`/e/${eventId}/register${pr ? `?pr=${encodeURIComponent(pr)}` : ''}`)
          }
          className="mt-1"
        >
          {regClosed ? 'Registration closed' : 'Join the guestlist'}
        </Button>

        <p className="text-center text-xs text-muted-foreground">
          Free entry before the cutoff. One pass covers your whole group.
        </p>
      </div>

      <p className="mt-8 text-center text-[11px] text-muted-foreground/60">
        <Link to="/" className="underline-offset-2 hover:underline">
          Guestlist demo
        </Link>
      </p>
    </GuestShell>
  )
}
