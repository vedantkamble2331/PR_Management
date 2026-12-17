import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { api, API_MODE } from '@/api'
import { store } from '@/api/store'
import { STAFF_PASSWORD_SEED } from '@/api/mock-data'
import { Logo } from '@/components/ui/Logo'
import { Button } from '@/components/ui/Button'
import { Field } from '@/components/ui/Input'
import { getDoorSession, saveDoorSession } from './doorAuth'
import { feedbackReject, feedbackSuccess } from '@/lib/feedback'

export function DoorLogin() {
  const navigate = useNavigate()
  // The full list stays as it is: staff may need to pick any night.
  const demoEvents = useMemo(
    () => (API_MODE === 'mock' ? store.events.map((e) => ({ id: e.event_id, name: e.event_name })) : []),
    [],
  )
  // Only the default changes, to whichever night the landing page shows first:
  // same filter and sort as publicEvents. Defaulting to store order put Neon
  // Fridays here while the landing promoted Open Decks, so a pass registered
  // from the landing failed the payload.e !== eventId check and came back as
  // wrong_event, which the door renders as "Do not admit".
  const defaultEventId = useMemo(() => {
    if (API_MODE !== 'mock') return 'EVT001'
    const now = Date.now()
    const live = store.events
      .filter((e) => e.status === 'open' && now < new Date(e.entry_close).getTime())
      .slice()
      .sort((a, b) => a.date.localeCompare(b.date))
    return live[0]?.event_id ?? store.events[0]?.event_id ?? 'EVT001'
  }, [])
  const [eventId, setEventId] = useState(defaultEventId)
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [lockLeft, setLockLeft] = useState(0)

  // already logged in? go to the scanner
  useEffect(() => {
    if (getDoorSession()) navigate('/door/scan', { replace: true })
  }, [navigate])

  // live countdown while locked out; clears the lockout message when it elapses
  useEffect(() => {
    if (lockLeft <= 0) return
    const id = setInterval(() => setLockLeft((s) => Math.max(0, s - 1)), 1000)
    return () => clearInterval(id)
  }, [lockLeft])
  useEffect(() => {
    if (lockLeft === 0) setError((e) => (/too many attempts/i.test(e) ? '' : e))
  }, [lockLeft])

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (busy || lockLeft > 0 || !password) return
    setBusy(true)
    setError('')
    try {
      const res = await api.doorLogin(eventId, password)
      feedbackSuccess()
      saveDoorSession(res)
      navigate('/door/scan', { replace: true })
    } catch (err) {
      feedbackReject()
      const msg = err instanceof Error ? err.message : 'Could not log in.'
      setError(msg)
      const m = msg.match(/try again in (\d+) seconds/i)
      if (m) setLockLeft(parseInt(m[1], 10))
      setPassword('')
    } finally {
      setBusy(false)
    }
  }

  const disabled = busy || lockLeft > 0

  return (
    <div className="relative mx-auto flex min-h-[100dvh] max-w-sm flex-col justify-center overflow-hidden px-6 py-10">
      <div className="mb-8 text-center">
        <Logo className="text-xl" />
        <h1 className="mt-6 font-display text-3xl font-bold text-afterglow">Door check-in</h1>
        <p className="mt-1 text-sm text-muted-foreground">Select the event and enter the staff password.</p>
      </div>

      <form onSubmit={submit}>
        <Field label="Event" htmlFor="door-event" className="mb-4">
          {demoEvents.length > 0 ? (
            <select
              id="door-event"
              value={eventId}
              onChange={(e) => setEventId(e.target.value)}
              className="h-12 w-full rounded-lg border border-border bg-input px-3.5 text-[16px] focus:outline-none focus:ring-2 focus:ring-ring"
            >
              {demoEvents.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.name} ({e.id})
                </option>
              ))}
            </select>
          ) : (
            <input
              id="door-event"
              value={eventId}
              onChange={(e) => setEventId(e.target.value.toUpperCase())}
              placeholder=" "
              className="h-12 w-full rounded-lg border border-border bg-input px-3.5 text-[16px] focus:outline-none focus:ring-2 focus:ring-ring"
            />
          )}
        </Field>

        <Field label="Staff password" htmlFor="door-pw" className="mb-2">
          <div className="relative">
          <input
            id="door-pw"
            type={show ? 'text' : 'password'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="off"
            placeholder=" "
            className="h-12 w-full rounded-lg border border-border bg-input px-3.5 pr-16 text-[16px] focus:outline-none focus:ring-2 focus:ring-ring"
          />
          <button
            type="button"
            onClick={() => setShow((s) => !s)}
            className="absolute inset-y-0 right-3 my-auto text-xs font-medium text-muted-foreground hover:text-foreground"
          >
            {show ? 'Hide' : 'Show'}
          </button>
          </div>
        </Field>

        {error && (
          <p className="mb-3 text-center text-sm text-danger" role="alert">
            {lockLeft > 0 ? `Too many attempts. Try again in ${lockLeft} seconds.` : error}
          </p>
        )}

        <Button type="submit" fullWidth size="lg" disabled={disabled || !password}>
          {lockLeft > 0 ? `Locked (${lockLeft}s)` : busy ? 'Opening…' : 'Open scanner'}
        </Button>
      </form>

      {API_MODE === 'mock' && (
        <p className="mt-6 text-center text-xs text-muted-foreground/70">Demo staff password: {STAFF_PASSWORD_SEED}</p>
      )}

      <Button variant="ghost" className="mt-4" onClick={() => navigate('/')}>
        ← Back to hub
      </Button>
    </div>
  )
}
