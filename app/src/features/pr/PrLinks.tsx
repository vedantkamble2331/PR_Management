import { useState } from 'react'
import { motion } from 'framer-motion'
import { ClipboardList, UserCheck, Share2 } from 'lucide-react'
import type { PrLinkRow } from '@/api/types'
import { usePrCtx } from './PrShell'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { IconButton } from '@/components/ui/IconButton'
import { Modal } from '@/components/ui/Modal'
import { StatTile, Panel } from '@/components/vendor/dashboard'
import { formatDateTime } from '@/lib/format'

export function PrLinks() {
  const { session, dashboard } = usePrCtx()
  const [sharing, setSharing] = useState<PrLinkRow | null>(null)

  return (
    <div>
      {/* Hero totals */}
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="font-display text-3xl font-bold text-afterglow">Welcome back</h1>
        {/* Three-to-two, not two-to-one: at 375px a third of the row is too
            narrow for the word "Registered" and the label truncates. */}
        <div className="mt-5 grid grid-cols-5 gap-3">
          <div className="glass col-span-3 flex flex-col justify-center rounded-xl p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                Arrived
              </span>
              <span className="grid h-7 w-7 place-items-center rounded-lg bg-primary/10 text-primary">
                <UserCheck className="h-3.5 w-3.5" />
              </span>
            </div>
            <p className="mt-1.5 font-display text-4xl font-bold leading-none text-afterglow">
              {dashboard.total_arrived}
            </p>
            {dashboard.total_registered > 0 ? (
              <p className="mt-1.5 text-xs text-muted-foreground">
                {Math.round((dashboard.total_arrived / dashboard.total_registered) * 100)}% of your list
                showed up
              </p>
            ) : null}
          </div>
          <StatTile className="col-span-2" icon={ClipboardList} label="Registered" value={dashboard.total_registered} />
        </div>
      </motion.div>

      <Panel title="Your event links" description="Share these to fill your list" className="mt-6" bodyClassName="p-0">
        <ul className="divide-y divide-border">
          {dashboard.links.map((l) => {
            const closed = l.status === 'closed'
            return (
              <li key={l.event_id} className="flex items-start gap-3 p-4">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <h3 className="truncate font-semibold">{l.event_name}</h3>
                    <Badge tone={closed ? 'neutral' : 'success'}>{closed ? 'Closed' : 'Open'}</Badge>
                  </div>
                  <p className="mt-0.5 text-xs text-muted-foreground">{formatDateTime(l.date)}</p>
                  <p className="mt-2 text-sm">
                    <span className="font-semibold">{l.registered}</span>{' '}
                    <span className="text-muted-foreground">registered ·</span>{' '}
                    <span className="font-semibold">{l.arrived}</span>{' '}
                    <span className="text-muted-foreground">arrived</span>
                  </p>
                </div>
                <IconButton
                  icon={Share2}
                  label={closed ? `View link for ${l.event_name}` : `Share my link for ${l.event_name}`}
                  tone={closed ? 'default' : 'primary'}
                  onClick={() => setSharing(l)}
                />
              </li>
            )
          })}
          {dashboard.links.length === 0 && (
            <li className="p-8 text-center text-sm text-muted-foreground">No events assigned to you yet.</li>
          )}
        </ul>
      </Panel>

      {sharing && <ShareSheet link={sharing} prCode={session.pr_code} onClose={() => setSharing(null)} />}
    </div>
  )
}

function ShareSheet({ link, prCode, onClose }: { link: PrLinkRow; prCode: string; onClose: () => void }) {
  const url = `${location.origin}/e/${link.event_id}?pr=${prCode}`
  const message = `You're on my guestlist for ${link.event_name}! Register here → ${url}`
  const [copied, setCopied] = useState(false)

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch {
      /* clipboard blocked */
    }
  }
  const share = async () => {
    try {
      await navigator.share?.({ title: link.event_name, text: message, url })
    } catch {
      /* cancelled */
    }
  }

  return (
    <Modal title="Share your link" onClose={onClose}>
      <div className="flex flex-col items-center text-center">
        <p className="text-sm text-muted-foreground">{link.event_name}</p>
        <code className="w-full break-all rounded-lg border border-border bg-surface-2 px-3 py-2 text-xs text-muted-foreground">
          {url}
        </code>
        <div className="mt-4 grid w-full grid-cols-2 gap-2">
          <Button variant="secondary" onClick={copy}>
            {copied ? 'Copied ✓' : 'Copy link'}
          </Button>
          <a
            href={`https://wa.me/?text=${encodeURIComponent(message)}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-11 items-center justify-center rounded-lg bg-[#25D366] px-4 text-sm font-semibold text-black"
          >
            WhatsApp
          </a>
        </div>
        <Button variant="ghost" className="mt-2" fullWidth onClick={share}>
          More share options…
        </Button>
        <p className="mt-3 text-xs text-muted-foreground">Everyone who registers from this link counts as yours.</p>
      </div>
    </Modal>
  )
}
