import { useState } from 'react'
import { motion } from 'framer-motion'
import { Check, CheckCheck, Clock, Ban, DoorOpen } from 'lucide-react'
import type { CheckinLookup, DoorLoginResult } from '@/api/types'
import { api } from '@/api'
import { Button } from '@/components/ui/Button'
import { Stepper } from '@/components/ui/Stepper'
import { describeBreakdown, peopleLabel } from '@/lib/breakdown'
import { feedbackSuccess } from '@/lib/feedback'
import { cn } from '@/lib/utils'

export function ResultSheet({
  result,
  session,
  onDone,
  method = 'scan',
}: {
  result: CheckinLookup
  session: DoorLoginResult
  onDone: () => void
  method?: 'scan' | 'manual'
}) {
  const remaining = result.remaining ?? 0
  const stags = result.guest?.breakdown.stags ?? 0
  const coverDue = result.guest?.cover_due ?? 0
  const coverPaid = result.guest?.cover_paid ?? 0
  const remainingDue = Math.max(0, coverDue - coverPaid)
  const stagRate = stags > 0 ? Math.round(coverDue / stags) : 0

  const [count, setCount] = useState(Math.max(1, remaining))
  const [amount, setAmount] = useState(remainingDue > 0 ? String(remainingDue) : '')
  const [busy, setBusy] = useState(false)
  const [doneMsg, setDoneMsg] = useState<string | null>(null)
  const [checkedInAfter, setCheckedInAfter] = useState<number | null>(null)

  const isAlreadyIn = result.outcome === 'already_in'
  const isOk = result.outcome === 'ok'

  const tone = doneMsg || isOk ? 'ok' : isAlreadyIn ? 'warn' : 'bad'
  const StatusIcon = doneMsg ? CheckCheck : isOk ? Check : isAlreadyIn ? Clock : Ban
  const bg = {
    ok: 'from-success/30 via-background to-background',
    warn: 'from-warning/25 via-background to-background',
    bad: 'from-danger/30 via-background to-background',
  }[tone]

  const admit = async () => {
    setBusy(true)
    try {
      const res = await api.admit({
        pass_id: result.guest!.pass_id,
        session: session.token,
        count,
        method,
        paid: amount ? stags : undefined,
        amount: amount ? Number(amount) : undefined,
      })
      feedbackSuccess()
      setCheckedInAfter(result.guest!.group_size - res.remaining)
      setDoneMsg(
        res.remaining > 0
          ? `Admitted ${res.admitted}. ${res.remaining} still to come on this pass.`
          : `Admitted ${res.admitted}. Whole group is in.`,
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <div
      style={{ backgroundColor: 'hsl(var(--background))' }}
      className={cn('flex min-h-[100dvh] flex-col bg-gradient-to-b px-5 py-8', bg)}
    >
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col">
        {/* Big status icon */}
        <motion.div
          initial={{ scale: 0.6, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 300, damping: 18 }}
          className="mt-4 flex flex-col items-center text-center"
        >
          <div
            className={cn(
              'flex h-24 w-24 items-center justify-center rounded-full',
              tone === 'ok' && 'bg-success/20 text-success',
              tone === 'warn' && 'bg-warning/20 text-warning',
              tone === 'bad' && 'bg-danger/20 text-danger',
            )}
          >
            <StatusIcon className="h-12 w-12" strokeWidth={2.5} />
          </div>
          <h1
            className={cn(
              'mt-4 font-display text-3xl font-bold',
              tone === 'ok' && 'text-success',
              tone === 'warn' && 'text-warning',
              tone === 'bad' && 'text-danger',
            )}
          >
            {doneMsg ? 'Welcome in' : isOk ? 'On the list' : isAlreadyIn ? 'Already inside' : 'Do not admit'}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">{doneMsg ?? result.message}</p>
        </motion.div>

        {/* Guest card */}
        {result.guest && (
          <div className="mt-6 rounded-xl border border-border bg-surface/70 p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-lg font-semibold">{result.guest.name}</p>
                <p className="text-sm text-muted-foreground">
                  Invited by {result.guest.pr_code} · ••••{result.guest.phone_last4}
                </p>
              </div>
              <span className="text-right text-sm text-muted-foreground">
                {checkedInAfter ?? result.guest.checked_in}/{result.guest.group_size} in
              </span>
            </div>
            <p className="mt-3 text-sm">
              <span className="text-muted-foreground">Group: </span>
              {describeBreakdown(result.guest.breakdown)} ({peopleLabel(result.guest.group_size)})
            </p>
          </div>
        )}

        {/* Admit controls */}
        {isOk && !doneMsg && (
          <div className="mt-5 space-y-4">
            <Stepper
              label="Admit now"
              sublabel={`${remaining} allowed on this pass`}
              icon={<DoorOpen className="h-5 w-5" />}
              value={count}
              onChange={setCount}
              min={1}
              max={remaining}
            />

            {stags > 0 ? (
              <div className="rounded-lg border border-border bg-surface/50 p-3">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium">Stag cover</p>
                  <p className="text-sm text-muted-foreground">
                    {stags} stag{stags > 1 ? 's' : ''} × ₹{stagRate}
                  </p>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">Couples &amp; ladies enter free.</p>
                {coverPaid > 0 && (
                  <p className="mt-1 text-xs text-warning">
                    ₹{coverPaid} already collected · ₹{remainingDue} still due
                  </p>
                )}
                <div className="mt-2 flex items-center gap-2">
                  <span className="text-sm text-muted-foreground">₹</span>
                  <input
                    value={amount}
                    onChange={(e) => setAmount(e.target.value.replace(/\D/g, ''))}
                    inputMode="numeric"
                    placeholder="Cover collected now"
                    className="h-10 flex-1 rounded-lg border border-border bg-input px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                  />
                </div>
              </div>
            ) : (
              <div className="rounded-lg border border-border bg-surface/50 p-3 text-sm text-muted-foreground">
                Free entry. No stags on this pass, no cover due.
              </div>
            )}
          </div>
        )}
      </div>

      {/* Footer action */}
      <div className="mx-auto w-full max-w-md pt-6">
        {isOk && !doneMsg ? (
          <Button fullWidth size="lg" loading={busy} onClick={admit}>
            Admit {count} {count === 1 ? 'person' : 'people'}
          </Button>
        ) : (
          <Button fullWidth size="lg" variant={tone === 'bad' ? 'danger' : 'secondary'} onClick={onDone}>
            {doneMsg ? (method === 'manual' ? 'Done' : 'Scan next') : 'Done'}
          </Button>
        )}
      </div>
    </div>
  )
}
