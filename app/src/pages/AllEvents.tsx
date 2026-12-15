import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useQuery } from '@tanstack/react-query'
import { ArrowLeft, CalendarDays, MapPin } from 'lucide-react'
import { api } from '@/api'
import type { PublicEventSummary } from '@/api/types'
import { Logo } from '@/components/ui/Logo'
import { Skeleton } from '@/components/ui/Skeleton'
import { formatDateTime } from '@/lib/format'
import { cn } from '@/lib/utils'

type Range = 'all' | 'week' | 'month'

/** Midnight today, so "from" includes everything happening later today. */
function startOfToday(): Date {
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  return d
}

function rangeEnd(range: Range): Date | null {
  if (range === 'all') return null
  const d = startOfToday()
  // End of the last day, not its midnight: a night seven days out starts in the
  // evening, and "next 7 days" has to include it.
  d.setDate(d.getDate() + (range === 'week' ? 7 : 31))
  d.setHours(23, 59, 59, 999)
  return d
}

export function AllEvents() {
  const { data, isLoading } = useQuery({ queryKey: ['public-events'], queryFn: () => api.publicEvents() })
  const [range, setRange] = useState<Range>('all')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')

  const events = useMemo(() => {
    const all = data ?? []
    // An explicit from/to wins over the quick ranges, so the two controls never
    // silently fight each other.
    const custom = from || to
    const lower = custom ? (from ? new Date(from + 'T00:00:00') : null) : null
    const upper = custom ? (to ? new Date(to + 'T23:59:59') : null) : rangeEnd(range)
    return all.filter((e) => {
      const d = new Date(e.date)
      if (lower && d < lower) return false
      if (upper && d > upper) return false
      return true
    })
  }, [data, range, from, to])

  const filtered = Boolean(from || to || range !== 'all')

  return (
    <div className="min-h-[100dvh]">
      <header className="border-b border-border">
        <div className="flex h-20 w-full items-center justify-between px-5 sm:px-10 lg:px-16">
          <Logo className="text-xl" />
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-sm font-semibold text-foreground/70 transition hover:text-primary"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to home
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl px-5 py-14 sm:px-8">
        <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-accent">All nights</p>
        <h1 className="mt-3 font-display text-4xl font-bold sm:text-5xl">Every night on sale</h1>
        <p className="mt-3 max-w-xl text-muted-foreground">
          Filter by date to find the one you want, then open it to join the guestlist.
        </p>

        {/* Date filter */}
        <div className="mt-9 flex flex-wrap items-end gap-x-6 gap-y-4 rounded-2xl border border-border bg-surface p-4">
          <div className="flex flex-wrap gap-2">
            {(
              [
                ['all', 'All dates'],
                ['week', 'Next 7 days'],
                ['month', 'Next 31 days'],
              ] as [Range, string][]
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setRange(key)
                  setFrom('')
                  setTo('')
                }}
                className={cn(
                  'h-9 rounded-full border px-4 text-sm font-semibold transition',
                  range === key && !from && !to
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'border-border text-muted-foreground hover:border-primary/40 hover:text-foreground',
                )}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-end gap-3">
            <label className="flex flex-col gap-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              From
              <input
                type="date"
                value={from}
                onChange={(e) => setFrom(e.target.value)}
                className="h-9 rounded-lg border border-border bg-input px-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </label>
            <label className="flex flex-col gap-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              To
              <input
                type="date"
                value={to}
                onChange={(e) => setTo(e.target.value)}
                className="h-9 rounded-lg border border-border bg-input px-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </label>
            {filtered && (
              <button
                type="button"
                onClick={() => {
                  setRange('all')
                  setFrom('')
                  setTo('')
                }}
                className="h-9 text-sm font-semibold text-tertiary underline-offset-4 hover:underline"
              >
                Clear
              </button>
            )}
          </div>
        </div>

        <p className="mt-5 text-sm text-muted-foreground" aria-live="polite">
          {isLoading ? 'Loading nights…' : `${events.length} night${events.length === 1 ? '' : 's'}`}
        </p>

        <div className="mt-4 space-y-3">
          {isLoading &&
            [0, 1, 2, 3].map((i) => (
              <div key={i} className="flex gap-4 rounded-2xl border border-border bg-surface p-4">
                <Skeleton className="h-20 w-28 flex-none rounded-lg" />
                <div className="flex-1 space-y-2 py-1">
                  <Skeleton className="h-5 w-1/3" />
                  <Skeleton className="h-3.5 w-1/2" />
                </div>
              </div>
            ))}

          {!isLoading && events.map((e, i) => <EventRow key={e.event_id} e={e} index={i} />)}

          {!isLoading && events.length === 0 && (
            <div className="rounded-2xl border border-border bg-surface p-10 text-center">
              <p className="font-display text-xl font-bold">Nothing in that range</p>
              <p className="mt-2 text-sm text-muted-foreground">
                {filtered ? 'Try widening the dates.' : 'New nights are added every week.'}
              </p>
            </div>
          )}
        </div>
      </main>
    </div>
  )
}

function EventRow({ e, index }: { e: PublicEventSummary; index: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: Math.min(index * 0.04, 0.3), duration: 0.3 }}
    >
      <Link
        to={`/e/${e.event_id}`}
        className="group flex flex-wrap items-center gap-4 rounded-2xl border border-border bg-surface p-4 transition hover:border-primary/50 hover:shadow-card"
      >
        {e.poster_url ? (
          <div
            className="h-20 w-28 flex-none rounded-lg bg-surface-2 bg-cover bg-center"
            style={{ backgroundImage: `url(${e.poster_url})` }}
          />
        ) : (
          <div className="h-20 w-28 flex-none rounded-lg bg-gradient-to-br from-primary via-tertiary to-accent opacity-80" />
        )}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-display text-lg font-bold">{e.event_name}</h2>
            <span
              className={cn(
                'rounded-full px-2 py-0.5 text-[11px] font-semibold',
                e.reg_open ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground',
              )}
            >
              {e.reg_open ? 'Registration open' : 'Closed'}
            </span>
          </div>
          <p className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <CalendarDays className="h-3.5 w-3.5" />
              {formatDateTime(e.date)}
            </span>
            {e.venue && (
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5" />
                {e.venue}
              </span>
            )}
          </p>
        </div>
        <span className="text-sm font-semibold text-primary transition group-hover:translate-x-0.5">
          View →
        </span>
      </Link>
    </motion.div>
  )
}
