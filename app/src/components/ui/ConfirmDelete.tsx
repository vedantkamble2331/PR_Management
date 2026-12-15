import { useState } from 'react'
import { Button } from './Button'
import { Card } from './Card'
import { Modal } from './Modal'

/**
 * A delete that names what goes and says it cannot be undone before it runs.
 *
 * The server is the one that decides whether a delete is allowed (it refuses
 * while guests or registrations exist), so its refusal is shown here in place
 * rather than as a toast that vanishes: the message explains what to do
 * instead, and the person needs time to read it.
 */
export function ConfirmDelete({
  title,
  what,
  detail,
  confirmLabel = 'Delete',
  onConfirm,
  onClose,
  onDeleted,
}: {
  title: string
  /** The thing being deleted, named the way the person sees it elsewhere. */
  what: string
  /** What else goes with it, or the safer option, in one line. */
  detail?: string
  confirmLabel?: string
  onConfirm: () => Promise<void>
  onClose: () => void
  onDeleted: () => void
}) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const go = async () => {
    setError('')
    setBusy(true)
    try {
      await onConfirm()
      onDeleted()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not delete.')
      setBusy(false)
    }
  }

  return (
    <Modal
      title={title}
      onClose={onClose}
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="danger" onClick={go} loading={busy}>
            {confirmLabel}
          </Button>
        </div>
      }
    >
      <div className="space-y-3">
        {error && <Card className="border-danger/40 bg-danger/10 p-2.5 text-sm text-danger">{error}</Card>}
        <p className="text-sm">
          Delete <span className="font-semibold text-foreground">{what}</span>? This cannot be undone.
        </p>
        {detail && <p className="text-xs text-muted-foreground">{detail}</p>}
      </div>
    </Modal>
  )
}
