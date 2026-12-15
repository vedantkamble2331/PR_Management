// PR session storage + hook (mirrors the admin/door sessions).

import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import type { PrLoginResult } from '@/api/types'
import { API_MODE } from '@/api'
import { readPrSession } from '@/lib/session'

const KEY = 'gl_pr_session_v1'

export function savePrSession(s: PrLoginResult) {
  sessionStorage.setItem(KEY, JSON.stringify(s))
}

export function clearPrSession() {
  sessionStorage.removeItem(KEY)
}

export function getPrSession(): PrLoginResult | null {
  try {
    const raw = sessionStorage.getItem(KEY)
    if (!raw) return null
    const s = JSON.parse(raw) as PrLoginResult
    if (API_MODE === 'mock' && !readPrSession(s.token)) {
      sessionStorage.removeItem(KEY)
      return null
    }
    return s
  } catch {
    return null
  }
}

export function usePrSession(): PrLoginResult | null {
  const navigate = useNavigate()
  const [session] = useState(() => getPrSession())
  useEffect(() => {
    if (!session) navigate('/pr', { replace: true })
  }, [session, navigate])
  return session
}

export function usePrLogout() {
  const navigate = useNavigate()
  return useCallback(() => {
    clearPrSession()
    navigate('/pr', { replace: true })
  }, [navigate])
}
