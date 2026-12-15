import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { Check, Search, SlidersHorizontal, X } from 'lucide-react'
import { cn } from '@/lib/utils'

export interface FilterGroup {
  /** Stable key, used for the dropdown's own bookkeeping. */
  id: string
  label: string
  value: string
  options: { value: string; label: string }[]
  onChange: (value: string) => void
  /** The value that counts as "no filter", for the active count. */
  neutral: string
}

/**
 * A search field with the filters folded into it: a single control instead of a
 * search box and a row of selects that wrap onto their own line on a phone.
 * The filter button carries a dot with the number of filters actually narrowing
 * the list, so a filtered view is never silently filtered.
 */
export function SearchFilter({
  value,
  onChange,
  placeholder = 'Search…',
  groups = [],
  className,
  children,
}: {
  value: string
  onChange: (v: string) => void
  placeholder?: string
  groups?: FilterGroup[]
  className?: string
  /** Extra controls shown at the end of the bar, such as an export button. */
  children?: ReactNode
}) {
  const [open, setOpen] = useState(false)
  const wrap = useRef<HTMLDivElement>(null)
  const panelId = useId()
  const reduce = useReducedMotion()

  const active = groups.filter((g) => g.value !== g.neutral).length

  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', onDown)
    window.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      window.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div className={cn('flex items-center gap-2', className)}>
      <div ref={wrap} className="relative min-w-0 flex-1">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <input
          type="search"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          aria-label={placeholder}
          className={cn(
            'h-11 w-full rounded-xl border border-border bg-input pl-10 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring',
            groups.length ? 'pr-24' : value ? 'pr-10' : 'pr-3',
          )}
        />

        <div className="absolute right-2 top-1/2 flex -translate-y-1/2 items-center gap-1">
          {value && (
            <button
              type="button"
              onClick={() => onChange('')}
              aria-label="Clear search"
              className="grid h-7 w-7 place-items-center rounded-lg text-muted-foreground transition hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          )}
          {groups.length > 0 && (
            <>
              <span aria-hidden className="h-5 w-px bg-border" />
              <button
                type="button"
                onClick={() => setOpen((o) => !o)}
                aria-label={active ? `Filters, ${active} active` : 'Filters'}
                aria-expanded={open}
                aria-controls={panelId}
                className={cn(
                  'relative grid h-8 w-8 place-items-center rounded-lg transition active:scale-95',
                  open || active ? 'bg-primary/15 text-primary' : 'text-muted-foreground hover:text-foreground',
                )}
              >
                <SlidersHorizontal className="h-4 w-4" />
                {active > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-primary px-1 text-[10px] font-bold leading-none text-primary-foreground">
                    {active}
                  </span>
                )}
              </button>
            </>
          )}
        </div>

        <AnimatePresence>
          {open && (
            <motion.div
              id={panelId}
              initial={reduce ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={reduce ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.98 }}
              transition={{ type: 'spring', stiffness: 460, damping: 34 }}
              className="absolute right-0 top-[calc(100%+6px)] z-40 w-64 origin-top-right overflow-hidden rounded-xl border border-border bg-surface shadow-2xl"
            >
              {groups.map((g, gi) => (
                <div key={g.id} className={cn(gi > 0 && 'border-t border-border')}>
                  <p className="px-3 pb-1 pt-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    {g.label}
                  </p>
                  <ul className="pb-1.5">
                    {g.options.map((o) => {
                      const on = o.value === g.value
                      return (
                        <li key={o.value}>
                          <button
                            type="button"
                            onClick={() => g.onChange(o.value)}
                            className={cn(
                              'flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-sm transition',
                              on ? 'text-primary' : 'text-foreground/85 hover:bg-surface-2/70',
                            )}
                          >
                            <span className="truncate">{o.label}</span>
                            {on && <Check className="h-4 w-4 shrink-0" />}
                          </button>
                        </li>
                      )
                    })}
                  </ul>
                </div>
              ))}
              {active > 0 && (
                <div className="border-t border-border p-2">
                  <button
                    type="button"
                    onClick={() => groups.forEach((g) => g.onChange(g.neutral))}
                    className="w-full rounded-lg px-3 py-2 text-left text-sm text-muted-foreground transition hover:bg-surface-2/70 hover:text-foreground"
                  >
                    Clear filters
                  </button>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      {children}
    </div>
  )
}
