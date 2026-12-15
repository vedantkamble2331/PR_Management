import type { ReactNode } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { cn } from '@/lib/utils'

export interface StepperProps {
  label: string
  sublabel?: string
  icon?: ReactNode
  value: number
  onChange: (value: number) => void
  min?: number
  max?: number
  disabled?: boolean
}

export function Stepper({
  label,
  sublabel,
  icon,
  value,
  onChange,
  min = 0,
  max = 20,
  disabled,
}: StepperProps) {
  const dec = () => onChange(Math.max(min, value - 1))
  const inc = () => onChange(Math.min(max, value + 1))

  const btn =
    'flex h-9 w-9 items-center justify-center rounded-full border border-border bg-surface-2 text-xl leading-none transition hover:border-primary/50 active:scale-90 disabled:opacity-30 disabled:cursor-not-allowed disabled:active:scale-100 motion-reduce:active:scale-100'

  return (
    <motion.div
      animate={{
        borderColor: value > 0 ? 'hsl(337 100% 59% / 0.4)' : 'hsl(250 14% 20%)',
        backgroundColor: value > 0 ? 'hsl(337 100% 59% / 0.05)' : 'hsl(250 22% 9% / 0.6)',
      }}
      transition={{ duration: 0.2 }}
      className={cn(
        'flex items-center justify-between rounded-lg border px-4 py-3',
        disabled && 'opacity-50',
      )}
    >
      <div className="flex items-center gap-3">
        {icon && (
          <motion.span
            animate={{ scale: value > 0 ? 1.08 : 1 }}
            transition={{ type: 'spring', stiffness: 400, damping: 15 }}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-surface-2 text-lg"
          >
            {icon}
          </motion.span>
        )}
        <div>
          <div className="font-medium leading-tight">{label}</div>
          {sublabel && <div className="text-xs text-muted-foreground">{sublabel}</div>}
        </div>
      </div>

      <div className="flex items-center gap-1">
        <button type="button" onClick={dec} disabled={disabled || value <= min} aria-label={`Fewer ${label}`} className={btn}>
          −
        </button>
        <span className="relative flex h-6 w-8 items-center justify-center overflow-hidden" aria-live="polite">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span
              key={value}
              initial={{ y: 12, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: -12, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 500, damping: 30 }}
              className="absolute text-lg font-semibold tabular-nums"
            >
              {value}
            </motion.span>
          </AnimatePresence>
        </span>
        <button type="button" onClick={inc} disabled={disabled || value >= max} aria-label={`More ${label}`} className={btn}>
          +
        </button>
      </div>
    </motion.div>
  )
}
