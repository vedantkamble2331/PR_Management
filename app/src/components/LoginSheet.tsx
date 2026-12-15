import { type FormEvent, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { api, API_MODE } from '@/api'
import { ADMIN_PASSWORD } from '@/api/mock-data'
import { Button } from '@/components/ui/Button'
import { Input, Field } from '@/components/ui/Input'
import { savePrSession } from '@/features/pr/prAuth'
import { saveAdminSession } from '@/features/admin/adminAuth'
import { cn } from '@/lib/utils'

export type LoginRole = 'pr' | 'admin'

/**
 * Bottom sheet that slides up for PR and Admin sign-in. Used from the landing
 * hero so promoters and the club can reach their own dashboards.
 */
export function LoginSheet({
  open,
  role,
  onRole,
  onClose,
}: {
  open: boolean
  role: LoginRole
  onRole: (r: LoginRole) => void
  onClose: () => void
}) {
  const navigate = useNavigate()
  const [code, setCode] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const reset = () => {
    setError('')
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      if (role === 'pr') {
        const res = await api.prLogin(code.trim())
        savePrSession(res)
        navigate('/pr/links')
      } else {
        const res = await api.adminLogin(password)
        saveAdminSession(res)
        navigate('/admin/events')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not log in.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-end justify-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          {/* Scrim */}
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="absolute inset-0 bg-black/70"
          />

          {/* Sheet */}
          <motion.div
            role="dialog"
            aria-label="Sign in"
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', stiffness: 260, damping: 30 }}
            className="relative w-full max-w-md rounded-t-3xl border-t border-border bg-surface p-6 pb-10 shadow-card"
          >
            <div className="mx-auto mb-5 h-1.5 w-10 rounded-full bg-border" />

            <h2 className="text-center font-display text-2xl font-bold">Sign in</h2>
            <p className="mt-1 text-center text-sm text-muted-foreground">
              Promoters and club staff only. Guests just book an event, no account needed.
            </p>

            {/* Role toggle */}
            <div className="mt-6 grid grid-cols-2 gap-1 rounded-full border border-border bg-background p-1">
              {(['pr', 'admin'] as LoginRole[]).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => {
                    onRole(r)
                    reset()
                  }}
                  className={cn(
                    'h-10 rounded-full text-sm font-semibold transition',
                    role === r ? 'bg-primary text-primary-foreground shadow-glow' : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  {r === 'pr' ? 'PR' : 'Admin'}
                </button>
              ))}
            </div>

            <form onSubmit={submit} className="mt-6 space-y-4">
              {role === 'pr' ? (
                <Field label="Your PR code" htmlFor="pr-code" error={error}>
                  <Input
                    id="pr-code"
                    value={code}
                    onChange={(e) => setCode(e.target.value.toUpperCase())}
                    invalid={!!error}
                    placeholder="e.g. NAME01"
                    autoCapitalize="characters"
                    autoFocus
                    className="uppercase tracking-wide"
                  />
                </Field>
              ) : (
                <Field label="Admin password" htmlFor="admin-pw" error={error}>
                  <Input
                    id="admin-pw"
                    type="password"
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    invalid={!!error}
                    autoFocus
                  />
                </Field>
              )}

              <Button
                type="submit"
                fullWidth
                size="lg"
                loading={busy}
                disabled={role === 'pr' ? !code.trim() : !password}
              >
                {role === 'pr' ? 'Enter PR portal' : 'Enter admin'}
              </Button>
            </form>

            {API_MODE === 'mock' && (
              <p className="mt-4 text-center text-xs text-muted-foreground/70">
                {role === 'pr' ? 'Demo codes: RAHUL, ANJALI, KABIR, MEHAK, DEV' : `Demo password: ${ADMIN_PASSWORD}`}
              </p>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
