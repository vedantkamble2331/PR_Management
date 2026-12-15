// Admin session storage + hook (mirrors the door session).

import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import type { AdminLoginResult } from '@/api/types'
import { API_MODE } from '@/api'
import { readAdminSession } from '@/lib/session'

const KEY = 'gl_admin_session_v1'

export function saveAdminSession(s: AdminLoginResult) {
  sessionStorage.setItem(KEY, JSON.stringify(s))
}

export function clearAdminSession() {
  sessionStorage.removeItem(KEY)
}

export function getAdminSession(): AdminLoginResult | null {
  try {
    const raw = sessionStorage.getItem(KEY)
    if (!raw) return null
    const s = JSON.parse(raw) as AdminLoginResult
    if (API_MODE === 'mock' && !readAdminSession(s.token)) {
      sessionStorage.removeItem(KEY)
      return null
    }
    return s
  } catch {
    return null
  }
}

export function useAdminSession(): AdminLoginResult | null {
  const navigate = useNavigate()
  const [session] = useState(() => getAdminSession())
  useEffect(() => {
    if (!session) navigate('/admin', { replace: true })
  }, [session, navigate])
  return session
}

export function useAdminLogout() {
  const navigate = useNavigate()
  return useCallback(() => {
    clearAdminSession()
    navigate('/admin', { replace: true })
  }, [navigate])
}
