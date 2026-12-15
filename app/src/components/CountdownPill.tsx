import { useCountdown } from '@/lib/useCountdown'
import { cn } from '@/lib/utils'

/** Live "closes in …" pill. Turns amber under an hour, red once closed. */
export function CountdownPill({
  targetIso,
  label = 'Registration closes in',
  closedLabel = 'Registration closed',
  className,
}: {
  targetIso: string
  label?: string
  closedLabel?: string
  className?: string
}) {
  const c = useCountdown(targetIso)
  const urgent = !c.done && c.total < 60 * 60 * 1000

  const value = c.done
    ? closedLabel
    : [c.days ? `${c.days}d` : '', c.days || c.hours ? `${c.hours}h` : '', `${c.minutes}m`, `${String(c.seconds).padStart(2, '0')}s`]
        .filter(Boolean)
        .join(' ')

  return (
    <div
      className={cn(
        'inline-flex flex-col items-center rounded-lg border px-4 py-2 text-center',
        c.done
          ? 'border-danger/40 bg-danger/10 text-danger'
          : urgent
            ? 'border-warning/40 bg-warning/10 text-warning'
            : 'border-border bg-surface/70 text-foreground',
        className,
      )}
    >
      {!c.done && <span className="text-[11px] uppercase tracking-wide text-muted-foreground">{label}</span>}
      <span className={cn('font-display font-semibold tabular-nums', c.done ? 'text-base' : 'text-lg')}>
        {value}
      </span>
    </div>
  )
}
