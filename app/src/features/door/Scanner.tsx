import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ScanLine } from 'lucide-react'
import { Html5Qrcode } from 'html5-qrcode'
import { api } from '@/api'
import type { CheckinLookup } from '@/api/types'
import { DoorShell } from './DoorShell'
import { useDoorSession } from './doorAuth'
import { ResultSheet } from './ResultSheet'
import { feedbackReject, feedbackSuccess, feedbackWarn } from '@/lib/feedback'

const READER_ID = 'door-reader'

export function Scanner() {
  const session = useDoorSession()
  const [result, setResult] = useState<CheckinLookup | null>(null)
  const [cameraState, setCameraState] = useState<'idle' | 'running' | 'error'>('idle')
  const busyRef = useRef(false)
  const scannerRef = useRef<Html5Qrcode | null>(null)

  const handleToken = async (token: string) => {
    if (!session || busyRef.current || !token) return
    busyRef.current = true
    try {
      const r = await api.checkinLookup(token.trim(), session.token)
      if (r.outcome === 'ok') feedbackSuccess()
      else if (r.outcome === 'already_in') feedbackWarn()
      else feedbackReject()
      setResult(r)
    } catch (e) {
      feedbackReject()
      setResult({ outcome: 'invalid', message: e instanceof Error ? e.message : 'Scan failed.' })
    }
  }

  // Start the camera (works on localhost / HTTPS). Best-effort; never throws.
  useEffect(() => {
    if (!session) return
    if (!document.getElementById(READER_ID)) return
    let cancelled = false

    const scanner = new Html5Qrcode(READER_ID, { verbose: false })
    scannerRef.current = scanner
    const config = { fps: 10, qrbox: { width: 240, height: 240 }, aspectRatio: 1 }

    // Pick a real camera device instead of a facingMode hint: on laptops the
    // "environment" (rear) camera doesn't exist and the hint yields a dead grey
    // stream. We enumerate devices and prefer a back camera, else the first one.
    const start = async () => {
      try {
        const cameras = await Html5Qrcode.getCameras()
        if (!cameras || cameras.length === 0) throw new Error('no-camera')
        const rear = cameras.find((c) => /back|rear|environment/i.test(c.label))
        const cameraId = (rear ?? cameras[cameras.length - 1]).id
        await scanner.start(cameraId, config, (decoded) => handleToken(decoded), () => {})
        if (!cancelled) setCameraState('running')
      } catch {
        if (!cancelled) setCameraState('error')
      }
    }
    start()

    return () => {
      cancelled = true
      const s = scannerRef.current
      scannerRef.current = null
      if (!s) return
      // stop() can throw synchronously if the camera never started — wrap it so
      // the rejection is swallowed instead of crashing the component.
      Promise.resolve()
        .then(() => s.stop())
        .then(() => s.clear())
        .catch(() => {})
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session])

  const dismiss = () => {
    setResult(null)
    busyRef.current = false
  }

  if (!session) return null

  return (
    <DoorShell session={session} bare={false}>
      <div className="mx-auto max-w-md px-4 py-4">
        <h1 className="mb-3 font-display text-xl font-bold">Scan passes</h1>

        {/* Camera viewport. html5-qrcode injects a <video> with inline px width/height
            (and sizes the reader element inline too). Inline styles beat plain utility
            classes, so the feed used to render at the camera's native portrait size,
            blowing out the box height and pushing the page chrome off-screen. We pin the
            reader absolutely inside a fixed square and force the video to cover with
            !important utilities, which DO override the library's non-important inline sizes. */}
        <div className="relative mx-auto aspect-square w-full overflow-hidden rounded-2xl border border-border bg-black">
          <div
            id={READER_ID}
            className="absolute inset-0 !h-full !w-full [&_video]:!absolute [&_video]:!inset-0 [&_video]:!h-full [&_video]:!w-full [&_video]:!object-cover"
          />
          {cameraState !== 'running' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black p-6 text-center">
              <ScanLine className="h-10 w-10 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">
                {cameraState === 'error'
                  ? 'Camera unavailable here. The live camera works on localhost, and on a phone over HTTPS. You can still check a guest in from the Search tab.'
                  : 'Starting camera…'}
              </p>
            </div>
          )}
          {cameraState === 'running' && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <div className="h-56 w-56 rounded-2xl border-2 border-primary/80 shadow-glow" />
            </div>
          )}
        </div>
      </div>

      <AnimatePresence>
        {result && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50"
          >
            <ResultSheet result={result} session={session} onDone={dismiss} />
          </motion.div>
        )}
      </AnimatePresence>
    </DoorShell>
  )
}
