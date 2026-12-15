import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import { Download, Home } from 'lucide-react'
import confetti from 'canvas-confetti'
import { api } from '@/api'
import { GuestShell } from '@/components/GuestShell'
import { Card } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Qr } from '@/components/ui/Qr'
import { Spinner } from '@/components/ui/Spinner'
import { describeBreakdown, peopleLabel } from '@/lib/breakdown'
import { formatDateTime } from '@/lib/format'
import { titleCaseCode } from '@/lib/text'
import { renderPassImage, downloadBlob } from '@/lib/passImage'

/** Anchor, not a button: a real link so it can be opened in a new tab. */
function HomeLink() {
  return (
    <Link
      to="/"
      className="inline-flex h-9 items-center gap-2 rounded-md border border-border px-3 text-sm font-semibold text-foreground transition hover:bg-surface-2/60"
    >
      <Home className="h-4 w-4" />
      Back to homepage
    </Link>
  )
}

function BrokenPass() {
  return (
    <GuestShell>
      <Card className="mt-10 p-6 text-center">
        <p className="text-lg font-semibold">This pass link is broken</p>
        <p className="mt-2 text-sm text-muted-foreground">
          Open the link you received again, or register once more from your PR's link.
        </p>
        <div className="mt-5 flex justify-center">
          <HomeLink />
        </div>
      </Card>
    </GuestShell>
  )
}

export function PassPage() {
  const [params] = useSearchParams()
  const token = params.get('t') ?? ''
  const [saving, setSaving] = useState(false)
  const celebrated = useRef(false)

  // The pass is fetched by its token — works with both the signed mock token and
  // the opaque Supabase token, so the screen is backend-agnostic.
  const { data: pass, isLoading, isError } = useQuery({
    queryKey: ['pass', token],
    queryFn: () => api.getPass(token),
    enabled: !!token,
    retry: false,
  })

  const expired = pass ? Date.now() > new Date(pass.entry_close).getTime() : false

  useEffect(() => {
    if (!pass || celebrated.current || expired) return
    celebrated.current = true
    const colors = ['#E11D48', '#FBBF24', '#ffffff']
    confetti({ particleCount: 90, spread: 70, startVelocity: 42, origin: { y: 0.3 }, colors, disableForReducedMotion: true })
    setTimeout(
      () => confetti({ particleCount: 50, spread: 100, startVelocity: 30, origin: { y: 0.25 }, colors, disableForReducedMotion: true }),
      180,
    )
  }, [pass, expired])

  if (!token || isError) return <BrokenPass />
  if (isLoading || !pass) {
    return (
      <GuestShell>
        <div className="py-20">
          <Spinner className="mx-auto" />
        </div>
      </GuestShell>
    )
  }

  const clubName = pass.club_name
  const eventName = pass.event_name

  const onSave = async () => {
    setSaving(true)
    try {
      const blob = await renderPassImage(pass)
      downloadBlob(blob, `${clubName}-pass-${pass.pass_id}.png`)
    } finally {
      setSaving(false)
    }
  }

  const rows: [string, string][] = [
    ['Group size', peopleLabel(pass.group_size)],
    ['Who', describeBreakdown(pass.breakdown)],
    ['Invited by', titleCaseCode(pass.pr_code)],
    ['Entry closes', formatDateTime(pass.entry_close)],
    ['Pass ID', pass.pass_id],
  ]

  return (
    <GuestShell clubName={clubName}>
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="text-center"
      >
        <Badge tone="accent" className="mb-3">
          {eventName}
        </Badge>
        <h1 className="font-display text-2xl font-bold">
          You're on the list,{' '}
          <span className="text-gradient">{pass.name}</span>
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">Show this QR at the door.</p>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, scale: 0.92 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.15, type: 'spring', stiffness: 220, damping: 20 }}
        className="mt-6"
      >
        <Card className="relative overflow-hidden p-6 pb-16 text-center">
          {!expired && (
            <motion.div
              aria-hidden
              initial={{ x: '-150%' }}
              animate={{ x: '250%' }}
              transition={{ delay: 0.5, duration: 1.1, ease: 'easeInOut' }}
              className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 skew-x-12 bg-gradient-to-r from-transparent via-white/10 to-transparent"
            />
          )}
          <div className="flex justify-center">
            <div className={expired ? 'opacity-40 grayscale' : ''}>
              <Qr value={token} size={224} />
            </div>
          </div>

          {expired && (
            <Badge tone="danger" className="mt-4">
              This pass has expired
            </Badge>
          )}

          <div className="mt-5 text-left">
            {rows.map(([k, v]) => (
              <div
                key={k}
                className="flex items-center justify-between border-t border-border py-2.5 text-sm"
              >
                <span className="text-muted-foreground">{k}</span>
                <span className="font-medium">{v}</span>
              </div>
            ))}
          </div>

          {/* Download the pass as an image, tucked into the card's bottom right. */}
          <button
            type="button"
            onClick={onSave}
            disabled={saving}
            aria-label="Download your pass"
            title="Download your pass"
            className="absolute bottom-5 right-5 flex h-11 w-11 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-glow transition hover:brightness-110 active:scale-95 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Download className={saving ? 'h-5 w-5 animate-pulse' : 'h-5 w-5'} />
          </button>
        </Card>
      </motion.div>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.3 }}
        className="mt-5"
      >
        <p className="text-center text-xs text-muted-foreground">
          Download or take a screenshot and show it at the gate. Turn your brightness up, and have
          fun tonight.
        </p>
      </motion.div>

      <div className="mt-7 flex justify-center">
        <HomeLink />
      </div>
    </GuestShell>
  )
}
