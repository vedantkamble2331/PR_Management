// A stored token only says the browser once logged in; the server is the only
// authority on whether it is still good. When the database rejects one, every
// screen in that area would otherwise sit on a loading state forever, because
// the failed query has no data and never will. This carries that one fact from
// the API layer to whichever shell is mounted.

import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'

export const SESSION_EXPIRED_EVENT = 'gl:session-expired'

/** Message gl_session raises for an unknown or timed-out token. */
export const SESSION_EXPIRED_PREFIX = 'Your session has expired'

export function announceSessionExpired() {
  window.dispatchEvent(new CustomEvent(SESSION_EXPIRED_EVENT))
}

/** Drop the stored token and send them to the login screen for this area. */
export function useSessionExpiry(clear: () => void, loginPath: string) {
  const navigate = useNavigate()
  useEffect(() => {
    const onExpired = () => {
      clear()
      navigate(loginPath, { replace: true })
    }
    window.addEventListener(SESSION_EXPIRED_EVENT, onExpired)
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, onExpired)
  }, [clear, navigate, loginPath])
}
