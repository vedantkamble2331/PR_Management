// Watermelon UI's "Dropdown Menu 14" workspace-switcher pattern, generalised:
// a trigger showing the current choice with a sub-label, and a panel of richer
// rows with an accent bar and a check on the active one. Built on this app's
// own stack (framer-motion + lucide + theme tokens) rather than the registry's
// Base UI and react-icons, so it themes with everything else and adds no
// dependencies.

import { useEffect, useId, useRef, useState } from 'react'
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion'
import { Check, ChevronsUpDown } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

export interface DropdownItem {
  value: string
  label: string
  /** Second line on the row and under the trigger label. */
  sub?: string
  /** Right-hand figure on the row, e.g. a count. */
  meta?: string
  metaSub?: string
}

export function Dropdown({
  items,
  value,
  onChange,
  icon: Icon,
  groupLabel,
  placeholder = 'Select',
  className,
}: {
  items: DropdownItem[]
  value: string
  onChange: (value: string) => void
  icon?: LucideIcon
  groupLabel?: string
  placeholder?: string
  className?: string
}) {
  const [open, setOpen] = useState(false)
  const reduce = useReducedMotion()
  const ref = useRef<HTMLDivElement>(null)
  const listId = useId()
  const selected = items.find((i) => i.value === value) ?? items[0]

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
    <div ref={ref} className={cn('relative', className)}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        className={cn(
          'flex w-full items-center gap-3 rounded-xl border bg-surface px-3 py-2.5 text-left transition',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
          open ? 'border-primary/60 shadow-card' : 'border-border hover:border-primary/40',
        )}
      >
        {Icon ? (
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
            <Icon className="h-4 w-4" />
          </span>
        ) : null}
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold">{selected.label || placeholder}</span>
          {selected.sub ? (
            <span className="block truncate text-xs text-muted-foreground">{selected.sub}</span>
          ) : null}
        </span>
        <motion.span
          animate={{ rotate: open ? 180 : 0 }}
          transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 320, damping: 24 }}
          className="shrink-0 text-muted-foreground"
        >
          <ChevronsUpDown className="h-4 w-4" />
        </motion.span>
      </button>

      <AnimatePresence>
        {open && (
          <motion.ul
            id={listId}
            role="listbox"
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.98 }}
            transition={reduce ? { duration: 0.12 } : { type: 'spring', stiffness: 420, damping: 30 }}
            className="absolute left-0 right-0 z-50 mt-2 max-h-80 origin-top overflow-auto rounded-xl border border-border bg-surface p-1.5 shadow-card"
          >
            {groupLabel ? (
              <li className="px-2.5 pb-1.5 pt-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                {groupLabel}
              </li>
            ) : null}
            {items.map((item) => {
              const active = item.value === selected.value
              return (
                <li key={item.value}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={active}
                    onClick={() => {
                      onChange(item.value)
                      setOpen(false)
                    }}
                    className={cn(
                      'relative flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left transition',
                      active ? 'bg-primary/10' : 'hover:bg-surface-2',
                    )}
                  >
                    {active && (
                      <motion.span
                        layoutId={`${listId}-bar`}
                        className="absolute left-0 top-1.5 bottom-1.5 w-0.5 rounded-full bg-primary"
                      />
                    )}
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">{item.label}</span>
                      {item.sub ? (
                        <span className="block truncate text-xs text-muted-foreground">{item.sub}</span>
                      ) : null}
                    </span>
                    {item.meta ? (
                      <span className="shrink-0 text-right">
                        <span className="block text-sm font-semibold">{item.meta}</span>
                        {item.metaSub ? (
                          <span className="block text-[11px] text-muted-foreground">{item.metaSub}</span>
                        ) : null}
                      </span>
                    ) : null}
                    {active ? <Check className="h-4 w-4 shrink-0 text-primary" /> : null}
                  </button>
                </li>
              )
            })}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  )
}
