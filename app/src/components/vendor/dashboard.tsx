import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

/**
 * Dashboard primitives in the Watermelon UI style (ui.watermelon.sh dashboards):
 * bordered KPI tiles with an icon chip and trend delta, and panel-wrapped charts
 * with a titled header. Themed with our crimson tokens.
 */

type DeltaTone = 'up' | 'down' | 'neutral'

export function StatTile({
  icon: Icon,
  label,
  value,
  delta,
  deltaTone = 'neutral',
  hint,
  accent = false,
  className,
}: {
  icon?: LucideIcon
  label: string
  value: ReactNode
  delta?: string
  deltaTone?: DeltaTone
  hint?: string
  accent?: boolean
  /** Lets a bento grid give a tile its span, and stretch its contents. */
  className?: string
}) {
  return (
    <div
      className={cn(
        'glass flex flex-col justify-center rounded-xl p-3.5 transition hover:border-primary/40 sm:p-4',
        className,
      )}
    >
      <div className="flex items-center justify-between gap-1.5">
        {/* The label has to be free to shrink, or a three-tile row on a phone
            pushes the icon off the tile. */}
        <span className="min-w-0 truncate text-[10px] font-medium uppercase tracking-normal text-muted-foreground sm:text-xs sm:tracking-wide">
          {label}
        </span>
        {Icon ? (
          <span className="grid h-6 w-6 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary sm:h-8 sm:w-8">
            <Icon className="h-3 w-3 sm:h-4 sm:w-4" />
          </span>
        ) : null}
      </div>
      <p
        className={cn(
          'mt-1.5 truncate font-display text-2xl font-bold leading-none sm:text-3xl',
          accent && 'text-afterglow',
        )}
      >
        {value}
      </p>
      {(delta || hint) && (
        <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1">
          {delta ? (
            <span
              className={cn(
                'rounded-full px-2 py-0.5 text-xs font-semibold',
                deltaTone === 'up' && 'bg-success/15 text-success',
                deltaTone === 'down' && 'bg-danger/15 text-danger',
                deltaTone === 'neutral' && 'bg-surface-2 text-muted-foreground',
              )}
            >
              {delta}
            </span>
          ) : null}
          {hint ? <span className="truncate text-xs text-muted-foreground">{hint}</span> : null}
        </div>
      )}
    </div>
  )
}

export function Panel({
  title,
  description,
  action,
  children,
  className,
  bodyClassName,
}: {
  title: string
  description?: string
  action?: ReactNode
  children: ReactNode
  className?: string
  bodyClassName?: string
}) {
  return (
    <section className={cn('glass rounded-xl', className)}>
      {/* The header carries its own fill so a titled list reads as a header
          plus rows, not one undifferentiated block. */}
      <header className="flex items-center justify-between gap-3 rounded-t-xl border-b border-border bg-surface-2/70 px-5 py-4">
        <div className="min-w-0">
          <h2 className="truncate text-sm font-semibold">{title}</h2>
          {description ? <p className="mt-0.5 truncate text-xs text-muted-foreground">{description}</p> : null}
        </div>
        {action}
      </header>
      <div className={cn('p-5', bodyClassName)}>{children}</div>
    </section>
  )
}

export function PanelEmpty({ children }: { children: ReactNode }) {
  return <p className="py-10 text-center text-sm text-muted-foreground">{children}</p>
}
