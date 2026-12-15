import { createContext, useContext, useState, type ReactNode } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Link2, Users, Wallet, LogOut } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import type { PrDashboard, PrLoginResult } from '@/api/types'
import { api } from '@/api'
import { Logo } from '@/components/ui/Logo'
import { FullPageSpinner } from '@/components/ui/Spinner'
import { usePrLogout } from './prAuth'
import { cn } from '@/lib/utils'
import { motion, useReducedMotion } from 'framer-motion'

interface PrCtx {
  session: PrLoginResult
  dashboard: PrDashboard
  selectedEventId: string
  setSelectedEventId: (id: string) => void
  refetch: () => void
}

const Ctx = createContext<PrCtx | null>(null)
export function usePrCtx() {
  const c = useContext(Ctx)
  if (!c) throw new Error('usePrCtx outside PrShell')
  return c
}

/** Back from any tab lands here; Back from here leaves the portal. */
const PR_HOME = '/pr/links'

const nav = [
  { to: '/pr/links', label: 'My links', icon: Link2 },
  { to: '/pr/guests', label: 'My guests', icon: Users },
  { to: '/pr/earnings', label: 'Earnings', icon: Wallet },
]

export function PrShell({ session, children }: { session: PrLoginResult; children: ReactNode }) {
  const logout = usePrLogout()
  const { data: dashboard, isLoading, refetch } = useQuery({
    queryKey: ['pr-dashboard'],
    queryFn: () => api.prDashboard(session.token),
    refetchInterval: 5000,
  })
  const [selectedEventId, setSelectedEventId] = useState('')
  const reduce = useReducedMotion()
  const { pathname } = useLocation()
  // See AdminShell: history stays at landing, home, current.
  const atHome = pathname === PR_HOME

  if (isLoading || !dashboard) return <FullPageSpinner label="Loading your portal…" />

  const effectiveId = selectedEventId || dashboard.links[0]?.event_id || ''

  return (
    <Ctx.Provider value={{ session, dashboard, selectedEventId: effectiveId, setSelectedEventId, refetch }}>
      <div className="flex min-h-[100dvh] flex-col">
        {/* Header */}
        <header className="border-b border-border">
          <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-4 px-4 py-3 md:px-8">
            <Logo className="text-base" />

            {/* Desktop tabs; phones get the bottom bar below. */}
            <nav className="hidden items-center gap-1 md:flex">
              {nav.map((n) => (
                <NavLink
                  key={n.to}
                  to={n.to}
                  replace={!atHome && n.to !== PR_HOME}
                  className={({ isActive }) =>
                    cn(
                      'flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm transition',
                      isActive
                        ? 'bg-primary/15 text-primary'
                        : 'text-muted-foreground hover:bg-surface-2/60 hover:text-foreground',
                    )
                  }
                >
                  <n.icon className="h-4 w-4" />
                  {n.label}
                </NavLink>
              ))}
            </nav>

            <div className="flex items-center gap-3">
              <span className="text-sm font-medium">{session.pr_name}</span>
              <Button variant="outline" size="sm" onClick={logout}>
                <LogOut className="h-4 w-4" />
                Log out
              </Button>
            </div>
          </div>
        </header>

        {/* Content */}
        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 pb-24 md:px-8 md:pb-10">{children}</main>

        {/* Bottom nav (phones). A floating pill rather than a bar welded to the
            edge: the active tab is a filled lozenge that slides across, and the
            whole control lifts clear of the home indicator. */}
        <nav
          className="fixed inset-x-0 bottom-0 z-40 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-2 md:hidden"
          aria-label="Sections"
        >
          <div className="mx-auto flex max-w-sm items-center gap-1 rounded-full border border-border bg-surface/95 p-1.5 shadow-2xl backdrop-blur">
            {nav.map((n) => (
              <NavLink
                key={n.to}
                to={n.to}
                replace={!atHome && n.to !== PR_HOME}
                className="min-w-0 flex-1"
              >
                {({ isActive }) => (
                  <motion.span
                    whileTap={{ scale: 0.92 }}
                    transition={{ type: 'spring', stiffness: 600, damping: 30 }}
                    className={cn(
                      'relative flex flex-col items-center gap-0.5 rounded-full px-2 py-2 text-[11px] transition-colors',
                      isActive ? 'text-primary-foreground' : 'text-muted-foreground',
                    )}
                  >
                    {isActive && (
                      <motion.span
                        aria-hidden
                        layoutId="pr-tab-pill"
                        transition={
                          reduce
                            ? { duration: 0 }
                            : { type: 'spring', stiffness: 520, damping: 40 }
                        }
                        className="absolute inset-0 -z-10 rounded-full bg-primary"
                      />
                    )}
                    <n.icon className="h-5 w-5 shrink-0" />
                    <span className="max-w-full truncate font-medium">{n.label}</span>
                  </motion.span>
                )}
              </NavLink>
            ))}
          </div>
        </nav>
      </div>
    </Ctx.Provider>
  )
}
