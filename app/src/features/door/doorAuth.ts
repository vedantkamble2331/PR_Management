// Door session storage + hook. The signed token is the source of truth (and is
// re-validated on every read); we also stash the event label for the UI.

import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import type { DoorLoginResult } from '@/api/types'
import { API_MODE } from '@/api'
import { readDoorSession } from '@/lib/session'

const KEY = 'gl_door_session_v1'

export function saveDoorSession(s: DoorLoginResult) {
  sessionStorage.setItem(KEY, JSON.stringify(s))
}

export function clearDoorSession() {
  sessionStorage.removeItem(KEY)
}

/** Returns the stored session only if its token is still valid, else null. */
export function getDoorSession(): DoorLoginResult | null {
  try {
    const raw = sessionStorage.getItem(KEY)
    if (!raw) return null
    const s = JSON.parse(raw) as DoorLoginResult
    // In mock mode the token is a signed HMAC we can verify locally. In supabase
    // mode it's an opaque UUID validated server-side on every call.
    if (API_MODE === 'mock' && !readDoorSession(s.token)) {
      sessionStorage.removeItem(KEY)
      return null
    }
    return s
  } catch {
    return null
  }
}

/** Hook for protected door screens. Redirects to /door when there's no session. */
export function useDoorSession(): DoorLoginResult | null {
  const navigate = useNavigate()
  const [session] = useState(() => getDoorSession())

  useEffect(() => {
    if (!session) navigate('/door', { replace: true })
  }, [session, navigate])

  return session
}

export function useLogout() {
  const navigate = useNavigate()
  return useCallback(() => {
    clearDoorSession()
    navigate('/door', { replace: true })
  }, [navigate])
}
