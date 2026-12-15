// Date / time / countdown helpers shared across screens.

export function formatDateTime(iso: string): string {
  const d = new Date(iso)
  // The year is shown only when it is not the current one. Without it, a date
  // in another year reads as this year: an entry cutoff of 15 Dec 2027 showed
  // as "Wed, Dec 15", which on a pass looks like it expires tonight.
  const sameYear = d.getFullYear() === new Date().getFullYear()
  return d.toLocaleString([], {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    ...(sameYear ? {} : { year: 'numeric' }),
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

export function formatDay(iso: string): string {
  return new Date(iso).toLocaleDateString([], {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  })
}

/** ISO -> value for <input type="datetime-local"> (local time, no seconds). */
export function toLocalInput(iso: string): string {
  const d = new Date(iso)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

/** datetime-local value -> ISO string. */
export function fromLocalInput(value: string): string {
  return new Date(value).toISOString()
}

export interface Countdown {
  total: number // ms remaining (<= 0 means passed)
  days: number
  hours: number
  minutes: number
  seconds: number
  done: boolean
}

export function getCountdown(targetIso: string, from: number = Date.now()): Countdown {
  const total = new Date(targetIso).getTime() - from
  const clamped = Math.max(0, total)
  const seconds = Math.floor((clamped / 1000) % 60)
  const minutes = Math.floor((clamped / 1000 / 60) % 60)
  const hours = Math.floor((clamped / (1000 * 60 * 60)) % 24)
  const days = Math.floor(clamped / (1000 * 60 * 60 * 24))
  return { total, days, hours, minutes, seconds, done: total <= 0 }
}

/** Short human phrase, e.g. "closes in 3h 12m" or "closed". */
export function countdownLabel(c: Countdown): string {
  if (c.done) return 'closed'
  const parts: string[] = []
  if (c.days) parts.push(`${c.days}d`)
  if (c.hours || c.days) parts.push(`${c.hours}h`)
  parts.push(`${c.minutes}m`)
  return parts.join(' ')
}
