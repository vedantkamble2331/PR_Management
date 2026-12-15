import { useState } from 'react'
import { api } from '@/api'
import { useAdminCtx } from './AdminShell'
import { Button } from '@/components/ui/Button'
import { Input, Field } from '@/components/ui/Input'
import { Panel } from '@/components/vendor/dashboard'
import { STAFF_PASSWORD_RULES, isValidStaffPassword } from '@/lib/password'

type Msg = { tone: 'ok' | 'err'; text: string } | null

/**
 * One password form, used for both the door password and the admin's own.
 *
 * `requireCurrent` is what separates them. The admin password is the key to the
 * whole portal, so changing it asks for the current one first: a valid session
 * on an unattended screen is then not enough to lock the real owner out. The
 * server enforces the same thing; this field only lets the form say so politely.
 */
function PasswordCard({
  title,
  description,
  idPrefix,
  requireCurrent = false,
  currentLabel = 'Current password',
  submitLabel = 'Save password',
  onSave,
  className,
}: {
  title: string
  description: string
  idPrefix: string
  requireCurrent?: boolean
  currentLabel?: string
  submitLabel?: string
  onSave: (next: string, current: string) => Promise<string>
  className?: string
}) {
  const [current, setCurrent] = useState('')
  const [pw, setPw] = useState('')
  const [confirm, setConfirm] = useState('')
  const [show, setShow] = useState(false)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<Msg>(null)

  const valid = isValidStaffPassword(pw)
  const matches = pw.length > 0 && pw === confirm
  const hasCurrent = !requireCurrent || current.length > 0
  const canSave = valid && matches && hasCurrent && !busy

  const save = async () => {
    setMsg(null)
    if (!canSave) return
    setBusy(true)
    try {
      const ok = await onSave(pw, current)
      setMsg({ tone: 'ok', text: ok })
      setCurrent('')
      setPw('')
      setConfirm('')
    } catch (e) {
      setMsg({ tone: 'err', text: e instanceof Error ? e.message : 'Could not update the password.' })
    } finally {
      setBusy(false)
    }
  }

  return (
    <Panel title={title} description={description} className={className}>
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault()
          void save()
        }}
      >
        {/* Tells a password manager which account this form belongs to, and keeps
            the two cards on this page from being treated as the same login. */}
        <input type="hidden" name="username" autoComplete="username" value={idPrefix} readOnly />

        {requireCurrent && (
          <Field label={currentLabel} htmlFor={`${idPrefix}-cur`}>
            <Input
              id={`${idPrefix}-cur`}
              type="password"
              value={current}
              onChange={(e) => setCurrent(e.target.value)}
              autoComplete="current-password"
            />
          </Field>
        )}

        <Field label="New password" htmlFor={`${idPrefix}-pw`}>
          <div className="relative">
            <Input
              id={`${idPrefix}-pw`}
              type={show ? 'text' : 'password'}
              value={pw}
              onChange={(e) => setPw(e.target.value)}
              autoComplete="new-password"
              className="pr-16"
            />
            <button
              type="button"
              onClick={() => setShow((s) => !s)}
              className="absolute inset-y-0 right-3 my-auto text-xs font-medium text-muted-foreground hover:text-foreground"
            >
              {show ? 'Hide' : 'Show'}
            </button>
          </div>
        </Field>

        <Field label="Confirm password" htmlFor={`${idPrefix}-pw2`}>
          <Input
            id={`${idPrefix}-pw2`}
            type={show ? 'text' : 'password'}
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            autoComplete="new-password"
          />
        </Field>

        <ul className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
          {STAFF_PASSWORD_RULES.map((r) => {
            const ok = r.test(pw)
            return (
              <li key={r.label} className={ok ? 'text-success' : 'text-muted-foreground'}>
                {ok ? '✓' : '○'} {r.label}
              </li>
            )
          })}
          <li className={matches ? 'text-success' : 'text-muted-foreground'}>
            {matches ? '✓' : '○'} Passwords match
          </li>
        </ul>

        {msg && (
          <p className={`text-sm ${msg.tone === 'ok' ? 'text-success' : 'text-danger'}`} role="status">
            {msg.text}
          </p>
        )}

        <Button type="submit" loading={busy} disabled={!canSave}>
          {submitLabel}
        </Button>
      </form>
    </Panel>
  )
}

export function Settings() {
  const { session } = useAdminCtx()
  const [copied, setCopied] = useState(false)
  const doorUrl = `${window.location.origin}/door`

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(doorUrl)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch {
      /* clipboard blocked */
    }
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="font-display text-2xl font-bold">Settings</h1>
        <p className="text-sm text-muted-foreground">Club configuration.</p>
      </div>

      {/* The two password cards are the same shape doing the same job, so they
          pair on a wide screen instead of running down the page. */}
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <PasswordCard
          title="Admin password"
          description="Your own password for this portal. Changing it signs out every other admin device."
          idPrefix="admin"
          requireCurrent
          submitLabel="Change admin password"
          onSave={async (next, current) => {
            const signedOut = await api.adminSetAdminPassword(current, next, session.token)
            return signedOut > 0
              ? `Admin password updated. ${signedOut} other admin ${signedOut === 1 ? 'device was' : 'devices were'} signed out.`
              : 'Admin password updated.'
          }}
        />

        <PasswordCard
          title="Door access"
          description="The staff password opens the door scanner. Share it only with door staff."
          idPrefix="door"
          onSave={async (next) => {
            await api.adminSetDoorPassword(next, session.token)
            return 'Door password updated.'
          }}
        />
      </div>

      <Panel
        title="Door link"
        description="Open this on a staff phone, then sign in with the door password. Keep it to door staff."
        className="mt-6 max-w-lg"
      >
        <p className="mb-3 break-all rounded-lg border border-border bg-input px-3 py-2 font-mono text-sm text-muted-foreground">
          {doorUrl}
        </p>
        <Button variant="outline" size="sm" onClick={copyLink}>
          {copied ? 'Copied' : 'Copy link'}
        </Button>
      </Panel>
    </div>
  )
}
