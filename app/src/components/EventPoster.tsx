import { motion } from 'framer-motion'
import { cn } from '@/lib/utils'

/** Event poster. Shows the uploaded image when present, otherwise a branded
 *  gradient placeholder with the event name (poster upload comes in Phase 3). */
export function EventPoster({
  name,
  posterUrl,
  className,
}: {
  name: string
  posterUrl?: string
  className?: string
}) {
  if (posterUrl) {
    return (
      <div className={cn('overflow-hidden rounded-lg border border-border', className)}>
        <img src={posterUrl} alt={name} className="aspect-[4/5] w-full object-cover" />
      </div>
    )
  }

  return (
    <div
      className={cn(
        'relative flex aspect-[4/5] w-full items-center justify-center overflow-hidden rounded-lg border border-border',
        className,
      )}
    >
      <div className="absolute inset-0 bg-gradient-to-br from-primary via-[hsl(300_70%_28%)] to-background" />
      <div className="absolute inset-0 bg-grid opacity-30" />
      <motion.div
        className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-accent/40 blur-3xl"
        animate={{ x: [0, 18, 0], y: [0, 14, 0] }}
        transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }}
      />
      <motion.div
        className="absolute -bottom-10 -left-10 h-40 w-40 rounded-full bg-primary/50 blur-3xl"
        animate={{ x: [0, -16, 0], y: [0, -12, 0] }}
        transition={{ duration: 11, repeat: Infinity, ease: 'easeInOut' }}
      />
      <motion.div
        className="relative px-6 text-center"
        initial={{ opacity: 0, scale: 0.94, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.5, ease: 'easeOut' }}
      >
        <p className="font-display text-4xl font-bold leading-[0.95] tracking-tight text-white drop-shadow">
          {name}
        </p>
      </motion.div>
    </div>
  )
}
