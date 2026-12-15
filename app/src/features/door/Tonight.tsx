import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Search as SearchIcon } from 'lucide-react'
import { api } from '@/api'
import type { CheckinLookup, DoorGuest } from '@/api/types'
import { DoorShell } from './DoorShell'
import { useDoorSession } from './doorAuth'
import { ResultSheet } from './ResultSheet'
import { Spinner, FullPageSpinner } from '@/components/ui/Spinner'
import { describeBreakdown } from '@/lib/breakdown'
import { feedbackSuccess, feedbackWarn } from '@/lib/feedback'
import { formatTime } from '@/lib/format'

export function Tonight() {
  const session = useDoorSession()
  const qc = useQueryClient()
  const [raw, setRaw] = useState('')
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState<CheckinLookup | null>(null)

  // debounce the search box
  useEffect(() => {
    const id = setTimeout(() => setQuery(raw), 250)
    return () => clearTimeout(id)
  }, [raw])

  const { data, isLoading } = useQuery({
    queryKey: ['door-tonight'],
    queryFn: () => api.doorTonight(session!.token),
    enabled: !!session,
    refetchInterval: 3000, // live
  })

  const searching = query.trim().length > 0
  const { data: results, isFetching } = useQuery({
    queryKey: ['door-search', query],
    queryFn: () => api.doorSearch(query, session!.token),
    enabled: !!session && searching,
  })

  if (!session) return null

  const pick = (g: DoorGuest) => {
    const remaining = g.group_size - g.checked_in
    if (remaining > 0) feedbackSuccess()
    else feedbackWarn()
    setSelected({
      outcome: remaining > 0 ? 'ok' : 'already_in',
      message: remaining > 0 ? 'Found on the list.' : 'Whole group already checked in.',
      guest: g,
      remaining,
    })
  }

  const dismiss = () => {
    setSelected(null)
    qc.invalidateQueries({ queryKey: ['door-search'] })
    qc.invalidateQueries({ queryKey: ['door-tonight'] })
  }

  return (
    <DoorShell session={session}>
      <div className="mx-auto w-full max-w-5xl px-4 py-6 md:px-8">
        <div className="mb-6 flex items-center justify-between">
          <h1 className="font-display text-2xl font-bold md:text-3xl">Tonight</h1>
          <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <span className="h-2 w-2 animate-pulse rounded-full bg-success" /> Live
          </span>
        </div>

        {isLoading || !data ? (
          <FullPageSpinner label="Loading…" />
        ) : (
          <div className="grid gap-6 lg:grid-cols-[22rem_1fr] lg:items-start">
            {/* Capacity */}
            <div className="rounded-xl border border-border bg-surface/70 p-5">
              <p className="text-sm text-muted-foreground">People inside</p>
              <div className="mt-1 flex items-end gap-2">
                <motion.span
                  key={data.inside}
                  initial={{ scale: 0.9, opacity: 0.5 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className="font-display text-5xl font-bold tabular-nums text-gradient"
                >
                  {data.inside}
                </motion.span>
                <span className="pb-1 text-muted-foreground">/ {data.capacity}</span>
              </div>
              <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-surface-2">
                <motion.div
                  className="h-full rounded-full bg-gradient-to-r from-primary to-accent"
                  animate={{ width: `${Math.min(100, (data.inside / data.capacity) * 100)}%` }}
                  transition={{ type: 'spring', stiffness: 120, damping: 20 }}
                />
              </div>
              <p className="mt-2 text-xs text-muted-foreground">
                {Math.max(0, data.capacity - data.inside)} spots left of {data.capacity} capacity
              </p>
            </div>

            {/* Search + list */}
            <div>
              <div className="relative">
                <SearchIcon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  value={raw}
                  onChange={(e) => setRaw(e.target.value)}
                  placeholder="Search a name or the last 4 phone digits"
                  className="h-12 w-full rounded-lg border border-border bg-input pl-10 pr-10 text-[16px] focus:outline-none focus:ring-2 focus:ring-ring"
                />
                {isFetching && <Spinner className="absolute right-3 top-3.5 h-5 w-5" />}
              </div>

              <h2 className="mb-2 mt-5 text-sm font-medium text-muted-foreground">
                {searching ? 'Matching guests' : 'Last check-ins'}
              </h2>

              {searching ? (
                <div className="space-y-2">
                  {results && results.length === 0 && !isFetching && (
                    <p className="py-8 text-center text-sm text-muted-foreground">
                      No guests match “{query}”.
                    </p>
                  )}
                  {results?.map((g) => {
                    const remaining = g.group_size - g.checked_in
                    return (
                      <button
                        key={g.pass_id}
                        onClick={() => pick(g)}
                        className="flex w-full items-center justify-between rounded-lg border border-border bg-surface/60 p-3.5 text-left transition hover:border-primary/50 active:scale-[0.99]"
                      >
                        <div>
                          <p className="font-medium">{g.name}</p>
                          <p className="text-xs text-muted-foreground">
                            {g.pr_code} · ••••{g.phone_last4} · {describeBreakdown(g.breakdown)}
                          </p>
                        </div>
                        <span
                          className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-medium ${
                            remaining > 0 ? 'bg-primary/15 text-primary' : 'bg-success/15 text-success'
                          }`}
                        >
                          {remaining > 0 ? `${g.checked_in}/${g.group_size} in` : 'All in'}
                        </span>
                      </button>
                    )
                  })}
                </div>
              ) : (
                <div className="space-y-2">
                  {data.recent.length === 0 && (
                    <p className="py-8 text-center text-sm text-muted-foreground">
                      No check-ins yet tonight.
                    </p>
                  )}
                  {data.recent.map((c, i) => (
                    <div
                      key={`${c.pass_id}-${c.time}-${i}`}
                      className="flex items-center justify-between rounded-lg border border-border bg-surface/50 px-3.5 py-2.5"
                    >
                      <div>
                        <p className="text-sm font-medium">{c.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {c.pr_code} · {c.method === 'manual' ? 'manual' : 'scan'}
                          {c.amount ? ` · ₹${c.amount}` : ''}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-medium text-success">+{c.admitted}</p>
                        <p className="text-xs text-muted-foreground">{formatTime(c.time)}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      <AnimatePresence>
        {selected && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 overflow-y-auto"
          >
            <ResultSheet result={selected} session={session} onDone={dismiss} method="manual" />
          </motion.div>
        )}
      </AnimatePresence>
    </DoorShell>
  )
}
