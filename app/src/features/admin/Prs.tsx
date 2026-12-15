import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Share2, Pencil, Trash2 } from 'lucide-react'
import { normalizePrCode, prCodeError, suggestPrCode, PR_CODE_PATTERN } from '@/lib/prCode'
import type { PR, PrInput } from '@/api/types'
import { api } from '@/api'
import { useAdminCtx } from './AdminShell'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Input, Field } from '@/components/ui/Input'
import { Modal } from '@/components/ui/Modal'
import { PageSkeleton } from '@/components/ui/Skeleton'
import { ConfirmDelete } from '@/components/ui/ConfirmDelete'
import { IconButton } from '@/components/ui/IconButton'
import { SearchFilter } from '@/components/ui/SearchFilter'
import { Panel } from '@/components/vendor/dashboard'
import { cn } from '@/lib/utils'

export function Prs() {
  const { session, selectedEvent } = useAdminCtx()
  const { data: prs, isLoading, refetch } = useQuery({
    queryKey: ['admin-prs'],
    queryFn: () => api.adminPrs(session.token),
  })
  const [adding, setAdding] = useState(false)
  const [editing, setEditing] = useState<PR | null>(null)
  const [query, setQuery] = useState('')
  const [activeFilter, setActiveFilter] = useState<'all' | 'active' | 'inactive'>('all')
  const [deleting, setDeleting] = useState<PR | null>(null)
  const [sharing, setSharing] = useState<PR | null>(null)

  if (isLoading || !prs) return <PageSkeleton tiles={0} rows={5} />

  // Name, code, phone and email all match: with a roster this size the code is
  // often what the club remembers, and the phone is what a PR gives over a call.
  const q = query.trim().toLowerCase()
  const shown = prs.filter((pr) => {
    if (activeFilter === 'active' && !pr.active) return false
    if (activeFilter === 'inactive' && pr.active) return false
    if (!q) return true
    return [pr.pr_name, pr.pr_code, pr.phone, pr.email].some((f) => (f ?? '').toLowerCase().includes(q))
  })
  const narrowed = !!q || activeFilter !== 'all'

  return (
    <div>
      <div className="mb-6">
        <h1 className="font-display text-2xl font-bold">PRs</h1>
        <p className="text-sm text-muted-foreground">
          Promoters who bring guests. Share each PR their personal link for the selected night.
        </p>
      </div>

      {/* Search sits above the list, outside the panel, so it filters the whole
          roster rather than looking like part of the header row. */}
      <SearchFilter
        className="mb-4"
        value={query}
        onChange={setQuery}
        placeholder="Search promoters by name, code, phone or email"
        groups={[
          {
            id: 'active',
            label: 'Status',
            value: activeFilter,
            neutral: 'all',
            onChange: (v) => setActiveFilter(v as 'all' | 'active' | 'inactive'),
            options: [
              { value: 'all', label: 'All promoters' },
              { value: 'active', label: 'Active only' },
              { value: 'inactive', label: 'Inactive only' },
            ],
          },
        ]}
      />

      <Panel
        title="Promoters"
        description={narrowed ? `${shown.length} of ${prs.length} shown` : `${prs.length} total`}
        bodyClassName="p-0"
        action={
          <Button size="sm" onClick={() => setAdding(true)}>
            + Add PR
          </Button>
        }
      >
        <ul className="divide-y divide-border">
          {shown.map((pr) => (
            <li key={pr.pr_code} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-semibold">{pr.pr_name}</span>
                  <Badge tone="primary">{pr.pr_code}</Badge>
                  {!pr.active && <Badge tone="neutral">inactive</Badge>}
                </div>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {pr.phone}
                  {pr.email ? ` · ${pr.email}` : ''} · payout ₹{pr.payout_per_head ?? '—'}/head ·{' '}
                  <span title="Visitors sent to this PR by the landing page rotation">
                    {pr.landing_leads ?? 0} from landing
                  </span>
                  {' · '}
                  <span title="Nights this PR is on the roster">
                    {pr.events?.length
                      ? `on ${pr.events.length} night${pr.events.length > 1 ? 's' : ''}`
                      : 'no nights yet'}
                  </span>
                </p>
              </div>
              <div className="flex items-center gap-2">
                <IconButton
                  icon={Share2}
                  label={`Share ${pr.pr_name}'s link`}
                  tone="primary"
                  onClick={() => setSharing(pr)}
                />
                <IconButton icon={Pencil} label={`Edit ${pr.pr_name}`} onClick={() => setEditing(pr)} />
                <IconButton
                  icon={Trash2}
                  label={`Delete ${pr.pr_name}`}
                  tone="danger"
                  onClick={() => setDeleting(pr)}
                />
              </div>
            </li>
          ))}
          {shown.length === 0 && (
            <li className="px-5 py-10 text-center text-sm text-muted-foreground">
              {q ? `No promoter matches “${query.trim()}”.` : 'No promoter matches that filter.'}
            </li>
          )}
          {prs.length === 0 && (
            <li className="px-5 py-10 text-center text-sm text-muted-foreground">No PRs yet.</li>
          )}
        </ul>
      </Panel>

      {(adding || editing) && (
        <PrForm
          pr={editing}
          taken={prs.map((p) => p.pr_code)}
          onClose={() => {
            setAdding(false)
            setEditing(null)
          }}
          onSaved={() => {
            setAdding(false)
            setEditing(null)
            refetch()
          }}
        />
      )}
      {deleting && (
        <ConfirmDelete
          title="Delete PR"
          what={`${deleting.pr_name} (${deleting.pr_code})`}
          detail="Their event links stop working straight away. A PR who already has guests on a list cannot be deleted; set them inactive instead, which keeps the history and the payouts."
          onConfirm={() => api.adminDeletePr(deleting.pr_code, session.token)}
          onClose={() => setDeleting(null)}
          onDeleted={() => {
            setDeleting(null)
            refetch()
          }}
        />
      )}
      {sharing && selectedEvent && (
        <ShareModal pr={sharing} eventId={selectedEvent.event_id} eventName={selectedEvent.event_name} onClose={() => setSharing(null)} />
      )}
    </div>
  )
}

function PrForm({
  pr,
  taken,
  onClose,
  onSaved,
}: {
  pr?: PR | null
  /** Every code in use, so a clash is caught before the save. */
  taken: string[]
  onClose: () => void
  onSaved: () => void
}) {
  const { session } = useAdminCtx()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  // Editing starts from the PR as it stands; adding starts blank.
  const [form, setForm] = useState<PrInput>(
    pr
      ? {
          pr_name: pr.pr_name,
          phone: pr.phone,
          email: pr.email ?? '',
          payout_per_head: pr.payout_per_head,
          active: pr.active,
        }
      : { pr_name: '', phone: '', email: '', payout_per_head: undefined, active: true },
  )
  // While the admin has not touched the code field, it tracks the name they are
  // typing. The moment they edit it, it is theirs and stops moving.
  const [codeTouched, setCodeTouched] = useState(false)
  const [code, setCode] = useState(pr?.pr_code ?? '')

  const others = taken.filter((c) => c !== pr?.pr_code)
  const suggestion = suggestPrCode(form.pr_name, others)
  const shownCode = pr || codeTouched ? code : form.pr_name.trim() ? suggestion : ''
  const codeProblem = shownCode ? prCodeError(shownCode, others, pr?.pr_code) : null
  // A code the database would reject on save, kept from an earlier release.
  const legacyCode = !!pr && !PR_CODE_PATTERN.test(pr.pr_code)

  const set = <K extends keyof PrInput>(k: K, v: PrInput[K]) => setForm((f) => ({ ...f, [k]: v }))

  const save = async () => {
    setError('')
    if (form.pr_name.trim().length < 2) return setError('Enter the PR’s name.')
    if (codeProblem) return setError(codeProblem)
    const payload: PrInput = { ...form, pr_code: normalizePrCode(shownCode) || undefined }
    setBusy(true)
    try {
      if (pr) await api.adminUpdatePr(pr.pr_code, payload, session.token)
      else await api.adminCreatePr(payload, session.token)
      onSaved()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save.')
      setBusy(false)
    }
  }

  return (
    <Modal
      title={pr ? `Edit ${pr.pr_name}` : 'Add PR'}
      onClose={onClose}
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={save} loading={busy}>
            {pr ? 'Save changes' : 'Add PR'}
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        {error && <Card className="border-danger/40 bg-danger/10 p-2.5 text-sm text-danger">{error}</Card>}
        <Field label="Name" htmlFor="pr-name">
          <Input id="pr-name" value={form.pr_name} onChange={(e) => set('pr_name', e.target.value)} />
        </Field>
        <Field
          label="PR code"
          htmlFor="pr-code"
          hint={
            pr
              ? 'Their login and the tag on every link. Changing it is a rename.'
              : 'Letters from the name plus a number. Edit it to set your own.'
          }
        >
          <Input
            id="pr-code"
            value={shownCode}
            spellCheck={false}
            autoComplete="off"
            onChange={(e) => {
              setCodeTouched(true)
              setCode(normalizePrCode(e.target.value))
            }}
            placeholder={suggestion}
            aria-invalid={!!codeProblem}
            className={cn('font-mono tracking-wide', codeProblem && 'border-danger focus:ring-danger')}
          />
          {codeProblem ? (
            <p className="mt-1.5 text-xs text-danger">{codeProblem}</p>
          ) : !pr && !codeTouched && shownCode ? (
            <p className="mt-1.5 text-xs text-muted-foreground">
              Suggested from the name. Type over it to choose your own.
            </p>
          ) : null}
        </Field>

        {pr && normalizePrCode(shownCode) !== pr.pr_code && !codeProblem && (
          <Card className="border-warning/40 bg-warning/10 p-3 text-xs leading-relaxed text-foreground/90">
            <span className="font-semibold">
              Renaming {pr.pr_code} to {normalizePrCode(shownCode)}.
            </span>{' '}
            Their guests, check-ins and payout history move across, so the figures stay right. Links
            already shared carrying <span className="font-mono">?pr={pr.pr_code}</span> stop
            crediting them, and the PR is signed out and must sign in with the new code. Send them a
            fresh link afterwards.
          </Card>
        )}

        {legacyCode && normalizePrCode(shownCode) === pr?.pr_code && (
          <p className="text-xs text-muted-foreground">
            This code predates the name-plus-number rule. It keeps working; give it a number only if
            you want to bring it in line.
          </p>
        )}

        <Field label="Phone" htmlFor="pr-phone">
          <Input id="pr-phone" value={form.phone} onChange={(e) => set('phone', e.target.value)} placeholder="+91…" />
        </Field>
        <Field label="Email (optional)" htmlFor="pr-email">
          <Input id="pr-email" type="email" value={form.email} onChange={(e) => set('email', e.target.value)} />
        </Field>
        <Field label="Payout per head (optional)" htmlFor="pr-pay" hint="Overrides the club default.">
          <Input
            id="pr-pay"
            inputMode="numeric"
            value={form.payout_per_head == null ? '' : String(form.payout_per_head)}
            onChange={(e) => {
              const v = e.target.value.replace(/\D/g, '')
              set('payout_per_head', v ? Number(v) : undefined)
            }}
            placeholder="₹ per arrived guest"
          />
        </Field>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" className="h-4 w-4 accent-primary" checked={form.active} onChange={(e) => set('active', e.target.checked)} />
          Active
        </label>
      </div>
    </Modal>
  )
}

function ShareModal({
  pr,
  eventId,
  eventName,
  onClose,
}: {
  pr: PR
  eventId: string
  eventName: string
  onClose: () => void
}) {
  const link = `${location.origin}/e/${eventId}?pr=${pr.pr_code}`
  const [copied, setCopied] = useState(false)

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch {
      /* clipboard blocked */
    }
  }
  const share = async () => {
    try {
      await navigator.share?.({ title: eventName, text: `Join the guestlist for ${eventName}`, url: link })
    } catch {
      /* cancelled / unsupported */
    }
  }

  return (
    <Modal title={`${pr.pr_name}'s link`} onClose={onClose}>
      <div className="flex flex-col items-center text-center">
        <p className="text-sm text-muted-foreground">{eventName}</p>
        <code className="w-full break-all rounded-lg border border-border bg-surface-2 px-3 py-2 text-xs text-muted-foreground">
          {link}
        </code>
        <div className="mt-4 grid w-full grid-cols-2 gap-2">
          <Button variant="secondary" onClick={copy}>
            {copied ? 'Copied ✓' : 'Copy link'}
          </Button>
          <Button onClick={share}>Share…</Button>
        </div>
        <p className="mt-3 text-xs text-muted-foreground">
          Every guest who registers from this link is credited to {pr.pr_name}.
        </p>
      </div>
    </Modal>
  )
}
