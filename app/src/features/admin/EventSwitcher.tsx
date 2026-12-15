// Event switcher, following Watermelon UI's "Dropdown Menu 14" workspace-switcher
// pattern: a trigger that shows the current choice with a sub-label, and a panel
// of richer rows with a check on the active one. Built on this app's own stack
// (framer-motion + lucide + the theme tokens) rather than the registry's Base UI
// and react-icons, so it themes with everything else and adds no dependencies.

import { useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion'
import { Check, ChevronsUpDown } from 'lucide-react'
import type { AdminEventRow } from '@/api/types'
import { formatDateTime } from '@/lib/format'
import { cn } from '@/lib/utils'

export function EventSwitcher({
  events,
  value,
  onChange,
}: {
  events: AdminEventRow[]
  value: string
  onChange: (eventId: string) => void
}) {
  const [open, setOpen] = useState(false)
  const reduce = useReducedMotion()
  const ref = useRef<HTMLDivElement>(null)
  const selected = events.find((e) => e.event_id === value) ?? events[0]

  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  if (!selected) return null

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
        // Plain text, no pill: the night's name carries the highlight, the date
        // follows in muted type and the chevron closes the control. Only the
        // type colour changes on hover, so nothing draws a box around itself.
        className={cn(
          'group flex max-w-[320px] items-center gap-2 rounded-sm py-1 text-left transition',
          'focus:outline-none focus-visible:ring-2 focus-visible:ring-ring',
        )}
      >
        <span
          className={cn(
            'truncate text-sm font-semibold transition-colors group-hover:text-primary',
            open && 'text-primary',
          )}
        >
          {selected.event_name}
        </span>
        <span className="hidden flex-none text-xs text-muted-foreground sm:inline">
          {formatDateTime(selected.date)}
        </span>
        <motion.span
          animate={{ rotate: open ? 180 : 0 }}
          transition={{ duration: reduce ? 0 : 0.18 }}
          className="flex-none"
        >
          <ChevronsUpDown
            className={cn(
              'h-4 w-4 text-muted-foreground transition-colors group-hover:text-primary',
              open && 'text-primary',
            )}
          />
        </motion.span>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            role="listbox"
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: -4, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 420, damping: 32, mass: 0.6 }}
            className="absolute left-0 z-50 mt-2 w-[340px] max-w-[calc(100vw-2rem)] origin-top rounded-xl border border-border bg-surface p-1.5 shadow-2xl"
          >
            <p className="px-2.5 pb-1.5 pt-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Your nights
            </p>
            {events.map((e, i) => {
              const active = e.event_id === selected.event_id
              return (
                <motion.button
                  key={e.event_id}
                  type="button"
                  role="option"
                  aria-selected={active}
                  onClick={() => {
                    onChange(e.event_id)
                    setOpen(false)
                  }}
                  // Rows arrive top to bottom, the same cascade the rest of the app uses.
                  initial={reduce ? false : { opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: reduce ? 0 : Math.min(i * 0.03, 0.18), duration: 0.18 }}
                  className={cn(
                    'flex w-full items-center gap-2.5 rounded-lg px-2 py-2 text-left transition hover:bg-surface-2/70',
                    active && 'bg-surface-2/50',
                  )}
                >
                  <span className={cn('h-8 w-1 flex-none rounded-full', active ? 'bg-primary' : 'bg-transparent')} />
                  <span className="flex min-w-0 flex-1 flex-col leading-tight">
                    <span className="truncate text-sm font-medium">{e.event_name}</span>
                    <span className="truncate text-xs text-muted-foreground">
                      {formatDateTime(e.date)} · {e.venue}
                    </span>
                  </span>
                  <span className="flex-none text-xs tabular-nums text-muted-foreground">
                    {e.registered}/{e.capacity}
                  </span>
                  {/* Reserved either way, so rows do not shift as the choice moves. */}
                  <span className="flex h-4 w-4 flex-none items-center justify-center">
                    {active && <Check className="h-4 w-4 text-primary" />}
                  </span>
                </motion.button>
              )
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
