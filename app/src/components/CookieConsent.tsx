import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Button } from '@/components/ui/Button'

const KEY = 'gl_cookie_consent_v1'
type Choice = 'essential' | 'all'

/**
 * Privacy-first cookie/consent banner. We only use strictly necessary storage, so
 * "Essential only" is the primary (recommended) choice; "Accept all" is offered for
 * any future optional analytics. The choice is remembered so we don't ask again.
 */
export function CookieConsent() {
  const [open, setOpen] = useState(false)

  useEffect(() => {
    try {
      if (!localStorage.getItem(KEY)) setOpen(true)
    } catch {
      /* storage blocked — don't nag */
    }
  }, [])

  const choose = (choice: Choice) => {
    try {
      localStorage.setItem(KEY, JSON.stringify({ choice, at: new Date().toISOString() }))
    } catch {
      /* ignore */
    }
    setOpen(false)
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 24 }}
          transition={{ type: 'spring', stiffness: 260, damping: 26 }}
          role="dialog"
          aria-label="Cookie preferences"
          className="fixed inset-x-0 bottom-0 z-50 p-3 sm:p-4"
        >
          <div className="mx-auto flex max-w-2xl flex-col gap-3 rounded-2xl border border-border bg-surface-2 p-4 shadow-card sm:flex-row sm:items-center sm:gap-4">
            <p className="flex-1 text-sm text-foreground/85">
              We use only <strong className="text-foreground">essential</strong> storage to keep you signed
              in and keep live counts in sync. No ads or tracking.{' '}
              <Link to="/legal/cookies" className="text-accent underline">
                Cookie Policy
              </Link>
            </p>
            <div className="flex flex-none gap-2">
              <Button size="sm" variant="ghost" onClick={() => choose('all')}>
                Accept all
              </Button>
              <Button size="sm" onClick={() => choose('essential')}>
                Essential only
              </Button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
