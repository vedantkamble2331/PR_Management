import { useEffect, useId, type ReactNode } from 'react'
import { motion } from 'framer-motion'
import { Card } from './Card'

export function Modal({
  title,
  onClose,
  children,
  footer,
}: {
  title: string
  onClose: () => void
  children: ReactNode
  footer?: ReactNode
}) {
  const titleId = useId()

  // Clicking the backdrop already closes this; Escape is the same intent from
  // the keyboard, and is what anyone expects of a dialog.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-0 sm:items-center sm:p-4"
      onClick={onClose}
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full sm:max-w-lg"
        onClick={(e) => e.stopPropagation()}
      >
        <Card className="max-h-[92dvh] overflow-hidden rounded-b-none sm:rounded-lg">
          <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
            <h2 id={titleId} className="font-display text-lg font-semibold">
              {title}
            </h2>
            <button onClick={onClose} className="text-muted-foreground hover:text-foreground" aria-label="Close">
              ✕
            </button>
          </div>
          <div className="max-h-[70dvh] overflow-y-auto px-5 py-4">{children}</div>
          {footer && <div className="border-t border-border px-5 py-3.5">{footer}</div>}
        </Card>
      </motion.div>
    </div>
  )
}
