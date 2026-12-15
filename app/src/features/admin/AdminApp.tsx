import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { PageTransition } from '@/components/PageTransition'
import { useAdminSession, clearAdminSession } from './adminAuth'
import { useSessionExpiry } from '@/lib/sessionExpiry'
import { AdminShell } from './AdminShell'
import { Events } from './Events'
import { Prs } from './Prs'
import { Live } from './Live'
import { Guestlist } from './Guestlist'
import { Payouts } from './Payouts'
import { Trends } from './Trends'
import { Reports } from './Reports'
import { Settings } from './Settings'
import { FullPageSpinner } from '@/components/ui/Spinner'

export function AdminApp() {
  const session = useAdminSession()
  const location = useLocation()
  useSessionExpiry(clearAdminSession, '/admin')
  if (!session) return <FullPageSpinner label="Checking session…" />

  return (
    <AdminShell session={session}>
      {/* The shell stays mounted; only the panel inside it crossfades. */}
      <PageTransition transitionKey={location.pathname}>
      <Routes location={location}>
        <Route path="events" element={<Events />} />
        <Route path="prs" element={<Prs />} />
        <Route path="live" element={<Live />} />
        <Route path="guestlist" element={<Guestlist />} />
        <Route path="payouts" element={<Payouts />} />
        <Route path="trends" element={<Trends />} />
        <Route path="reports" element={<Reports />} />
        <Route path="settings" element={<Settings />} />
        <Route path="*" element={<Navigate to="events" replace />} />
      </Routes>
      </PageTransition>
    </AdminShell>
  )
}
