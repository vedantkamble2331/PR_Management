import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { PageTransition } from '@/components/PageTransition'
import { usePrSession, clearPrSession } from './prAuth'
import { useSessionExpiry } from '@/lib/sessionExpiry'
import { PrShell } from './PrShell'
import { PrLinks } from './PrLinks'
import { PrGuests } from './PrGuests'
import { PrEarnings } from './PrEarnings'
import { FullPageSpinner } from '@/components/ui/Spinner'

export function PrApp() {
  const session = usePrSession()
  const location = useLocation()
  useSessionExpiry(clearPrSession, '/pr')
  if (!session) return <FullPageSpinner label="Checking session…" />

  return (
    <PrShell session={session}>
      {/* The shell stays mounted; only the panel inside it crossfades. */}
      <PageTransition transitionKey={location.pathname}>
        <Routes location={location}>
          <Route path="links" element={<PrLinks />} />
          <Route path="guests" element={<PrGuests />} />
          <Route path="earnings" element={<PrEarnings />} />
          <Route path="*" element={<Navigate to="links" replace />} />
        </Routes>
      </PageTransition>
    </PrShell>
  )
}
