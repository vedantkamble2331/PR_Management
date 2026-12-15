import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

export function AddToHome() {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null)
  const [showHelp, setShowHelp] = useState(false)

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault()
      setDeferred(e as BeforeInstallPromptEvent)
    }
    window.addEventListener('beforeinstallprompt', handler)
    return () => window.removeEventListener('beforeinstallprompt', handler)
  }, [])

  const onClick = async () => {
    if (deferred) {
      await deferred.prompt()
      await deferred.userChoice
      setDeferred(null)
    } else {
      setShowHelp(true)
    }
  }

  return (
    <>
      <Button variant="primary" onClick={onClick}>
        Add to Home Screen
      </Button>

      {showHelp && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-4 sm:items-center"
          onClick={() => setShowHelp(false)}
        >
          <Card
            className="w-full max-w-sm animate-fade-up p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="font-display text-lg font-bold">Add to your home screen</h2>
            <p className="mt-1 text-sm text-muted-foreground">So your pass is one tap away at the door.</p>
            <ol className="mt-4 space-y-3 text-sm">
              <li className="flex gap-3">
                <span className="flex h-6 w-6 flex-none items-center justify-center rounded-full bg-primary/15 text-xs font-semibold text-primary">
                  1
                </span>
                <span>
                  <strong>iPhone (Safari):</strong> tap the Share icon, then “Add to Home Screen”.
                </span>
              </li>
              <li className="flex gap-3">
                <span className="flex h-6 w-6 flex-none items-center justify-center rounded-full bg-primary/15 text-xs font-semibold text-primary">
                  2
                </span>
                <span>
                  <strong>Android (Chrome):</strong> tap the ⋮ menu, then “Add to Home screen”.
                </span>
              </li>
            </ol>
            <Button fullWidth className="mt-5" onClick={() => setShowHelp(false)}>
              Got it
            </Button>
          </Card>
        </div>
      )}
    </>
  )
}
