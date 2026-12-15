import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '@/api'
import type { CheckinLookup, DoorGuest } from '@/api/types'
import { DoorShell } from './DoorShell'
import { useDoorSession } from './doorAuth'
import { ResultSheet } from './ResultSheet'
import { Spinner } from '@/components/ui/Spinner'
import { describeBreakdown } from '@/lib/breakdown'
import { feedbackSuccess, feedbackWarn } from '@/lib/feedback'

export function Search() {
  const session = useDoorSession()
  const qc = useQueryClient()
  const [raw, setRaw] = useState('')
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState<CheckinLookup | null>(null)

  // debounce
  useEffect(() => {
    const id = setTimeout(() => setQuery(raw), 250)
    return () => clearTimeout(id)
  }, [raw])

  const { data: results, isFetching } = useQuery({
    queryKey: ['door-search', query],
    queryFn: () => api.doorSearch(query, session!.token),
    enabled: !!session && query.trim().length > 0,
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
  }

  return (
    <DoorShell session={session}>
      <div className="mx-auto max-w-md px-4 py-4">
        <h1 className="mb-1 font-display text-xl font-bold">Find a guest</h1>
        <p className="mb-4 text-sm text-muted-foreground">
          Search by name or the last 4 digits of their phone, for when a phone is dead.
        </p>

        <div className="relative">
          <input
            autoFocus
            value={raw}
            onChange={(e) => setRaw(e.target.value)}
            placeholder="Name or phone digits"
            className="h-12 w-full rounded-lg border border-border bg-input px-3.5 text-[16px] focus:outline-none focus:ring-2 focus:ring-ring"
          />
          {isFetching && <Spinner className="absolute right-3 top-3.5 h-5 w-5" />}
        </div>

        <div className="mt-4 space-y-2">
          {query.trim() && results && results.length === 0 && !isFetching && (
            <p className="py-8 text-center text-sm text-muted-foreground">No guests match “{query}”.</p>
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
      </div>

      <AnimatePresence>
        {selected && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50">
            <ResultSheet result={selected} session={session} onDone={dismiss} method="manual" />
          </motion.div>
        )}
      </AnimatePresence>
    </DoorShell>
  )
}
