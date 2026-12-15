import type { ComponentPropsWithoutRef } from 'react'
import type { LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

type Tone = 'default' | 'primary' | 'danger'

const tones: Record<Tone, string> = {
  default: 'border-border text-muted-foreground hover:border-primary/50 hover:bg-surface-2 hover:text-foreground',
  primary: 'border-primary/40 text-primary hover:border-primary hover:bg-primary/10',
  danger: 'border-danger/35 text-danger hover:border-danger hover:bg-danger/10',
}

/**
 * A square action button for row-level CRUD. The label is never drawn, so it is
 * required: it becomes both the accessible name and the hover tooltip, which is
 * the only thing that tells a sighted user what the icon does.
 */
export function IconButton({
  icon: Icon,
  label,
  tone = 'default',
  className,
  ...rest
}: {
  icon: LucideIcon
  label: string
  tone?: Tone
} & Omit<ComponentPropsWithoutRef<'button'>, 'children'>) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      className={cn(
        'inline-grid h-9 w-9 shrink-0 place-items-center rounded-lg border bg-surface transition',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1',
        'disabled:pointer-events-none disabled:opacity-50',
        tones[tone],
        className,
      )}
      {...rest}
    >
      <Icon className="h-4 w-4" />
    </button>
  )
}
