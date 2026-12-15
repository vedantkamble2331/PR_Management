import { useEffect, useState } from 'react'
import { getCountdown, type Countdown } from './format'

/** Live countdown to an ISO target, re-rendering once per second. */
export function useCountdown(targetIso: string): Countdown {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [])
  return getCountdown(targetIso, now)
}
