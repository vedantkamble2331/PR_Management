import { Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { AppBackground } from '@/components/ui/AppBackground'
import { PageTransition, routeGroup } from '@/components/PageTransition'
import { Landing } from '@/pages/Landing'
import { HomePage } from '@/pages/HomePage'
import { AllEvents } from '@/pages/AllEvents'
import { StyleGuide } from '@/pages/StyleGuide'
import { EventPage } from '@/features/guest/EventPage'
import { RegisterPage } from '@/features/guest/RegisterPage'
import { PassPage } from '@/features/guest/PassPage'
import { DoorLogin } from '@/features/door/DoorLogin'
import { Scanner } from '@/features/door/Scanner'
import { Tonight } from '@/features/door/Tonight'
import { AdminLogin } from '@/features/admin/AdminLogin'
import { AdminApp } from '@/features/admin/AdminApp'
import { PrLogin } from '@/features/pr/PrLogin'
import { PrApp } from '@/features/pr/PrApp'
import { NotFound } from '@/pages/NotFound'
import { PrivacyPolicy } from '@/pages/legal/PrivacyPolicy'
import { Terms } from '@/pages/legal/Terms'
import { CookiePolicy } from '@/pages/legal/CookiePolicy'
import { CookieConsent } from '@/components/CookieConsent'

/** Staff areas share the wave backdrop; the guest screens stay bare. */
const BACKDROP = /^\/(admin|pr|door)(\/|$)/

export default function App() {
  const location = useLocation()
  const backdrop = BACKDROP.test(location.pathname)

  return (
    <>
      {/* Hoisted out of the shells: one canvas for the whole session, so it
          never blinks between pages and the wave sim is not re-created. */}
      {backdrop && <AppBackground />}
      <PageTransition transitionKey={routeGroup(location.pathname)}>
      <Routes location={location}>
      <Route path="/" element={<Landing />} />
      <Route path="/events" element={<AllEvents />} />
      <Route path="/dev" element={<HomePage />} />
      <Route path="/style" element={<StyleGuide />} />

      {/* Guest flow */}
      <Route path="/e/:eventId" element={<EventPage />} />
      <Route path="/e/:eventId/register" element={<RegisterPage />} />
      <Route path="/pass" element={<PassPage />} />

      {/* Door app (Phase 2) */}
      <Route path="/door" element={<DoorLogin />} />
      <Route path="/door/scan" element={<Scanner />} />
      {/* Search now lives inside Tonight. */}
      <Route path="/door/search" element={<Navigate to="/door/tonight" replace />} />
      <Route path="/door/tonight" element={<Tonight />} />

      {/* Club admin (Phase 3) */}
      <Route path="/admin" element={<AdminLogin />} />
      <Route path="/admin/*" element={<AdminApp />} />

      {/* PR portal (Phase 4) */}
      <Route path="/pr" element={<PrLogin />} />
      <Route path="/pr/*" element={<PrApp />} />

      {/* Legal / compliance */}
      <Route path="/legal/privacy" element={<PrivacyPolicy />} />
      <Route path="/legal/terms" element={<Terms />} />
      <Route path="/legal/cookies" element={<CookiePolicy />} />

      <Route path="*" element={<NotFound />} />
      </Routes>
      </PageTransition>
      <CookieConsent />
    </>
  )
}
