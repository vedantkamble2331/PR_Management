import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  CalendarDays,
  Handshake,
  Radio,
  ClipboardList,
  Wallet,
  TrendingUp,
  FileText,
  Settings as SettingsIcon,
  LogOut,
  Menu,
  X,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import type { AdminEventRow, AdminLoginResult } from '@/api/types'
import { api } from '@/api'
import { Logo } from '@/components/ui/Logo'
import { useAdminLogout } from './adminAuth'
import { EventSwitcher } from './EventSwitcher'
import { cn } from '@/lib/utils'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'

interface AdminCtx {
  session: AdminLoginResult
  events: AdminEventRow[]
  selectedEventId: string
  setSelectedEventId: (id: string) => void
  selectedEvent?: AdminEventRow
  refetchEvents: () => void
}

const Ctx = createContext<AdminCtx | null>(null)
export function useAdminCtx() {
  const c = useContext(Ctx)
  if (!c) throw new Error('useAdminCtx outside AdminShell')
  return c
}

const nav = [
  { to: '/admin/events', label: 'Events', icon: CalendarDays },
  { to: '/admin/prs', label: 'PRs', icon: Handshake },
  { to: '/admin/live', label: 'Live night', icon: Radio, perEvent: true },
  { to: '/admin/guestlist', label: 'Guestlist', icon: ClipboardList, perEvent: true },
  { to: '/admin/payouts', label: 'Payouts', icon: Wallet, perEvent: true },
  { to: '/admin/trends', label: 'Trends', icon: TrendingUp },
  { to: '/admin/reports', label: 'Reports', icon: FileText, perEvent: true },
  { to: '/admin/settings', label: 'Settings', icon: SettingsIcon },
]

/** The section every Back lands on before leaving the admin area. */
const ADMIN_HOME = '/admin/events'

/**
 * The nav itself, so the sidebar and the mobile drawer cannot drift apart.
 *
 * History is deliberately kept to three entries: the landing page, this
 * section's home, and wherever you are now. Moving away from home pushes;
 * moving between any other two sections replaces. So Back is always "home",
 * and Back from home leaves the admin area, however many sections you visited.
 */
function NavList({ onNavigate }: { onNavigate?: () => void }) {
  const { pathname } = useLocation()
  const atHome = pathname === ADMIN_HOME

  return (
    <nav className="flex flex-1 flex-col gap-1">
      {nav.map((n) => (
        <NavLink
          key={n.to}
          to={n.to}
          replace={!atHome && n.to !== ADMIN_HOME}
          onClick={onNavigate}
          className={({ isActive }) =>
            cn(
              'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition',
              isActive
                ? 'bg-primary/15 text-primary'
                : 'text-muted-foreground hover:bg-surface-2/60 hover:text-foreground',
            )
          }
        >
          <n.icon className="h-4 w-4 shrink-0" />
          {n.label}
        </NavLink>
      ))}
    </nav>
  )
}

export function AdminShell({
  session,
  children,
  showEventSelector = true,
}: {
  session: AdminLoginResult
  children: ReactNode
  showEventSelector?: boolean
}) {
  const logout = useAdminLogout()
  const { data: events = [], refetch } = useQuery({
    queryKey: ['admin-events'],
    queryFn: () => api.adminEvents(session.token),
  })
  const [selectedEventId, setSelectedEventId] = useState('')
  const [menuOpen, setMenuOpen] = useState(false)
  const location = useLocation()
  const reduce = useReducedMotion()

  // Close on navigation, so tapping a page does not leave the drawer over it.
  useEffect(() => setMenuOpen(false), [location.pathname])

  // While the drawer is open the page behind it must not scroll, and Escape
  // has to close it: it is a modal surface, not a panel.
  useEffect(() => {
    if (!menuOpen) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setMenuOpen(false)
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prev
      window.removeEventListener('keydown', onKey)
    }
  }, [menuOpen])
  const effectiveId = selectedEventId || events[0]?.event_id || ''
  const selectedEvent = events.find((e) => e.event_id === effectiveId)

  const ctx: AdminCtx = {
    session,
    events,
    selectedEventId: effectiveId,
    setSelectedEventId,
    selectedEvent,
    refetchEvents: refetch,
  }

  return (
    <Ctx.Provider value={ctx}>
      <div className="flex min-h-[100dvh] flex-col md:flex-row">
        {/* Sidebar (md+) */}
        <aside className="hidden w-56 shrink-0 flex-col border-r border-border p-4 md:flex">
          <Logo className="mb-6 px-2 text-lg" />
          <NavList />
          <Button variant="outline" size="sm" fullWidth onClick={logout} className="mt-4">
            <LogOut className="h-4 w-4" />
            Log out
          </Button>
        </aside>

        {/* Mobile top bar. The tab strip it replaces scrolled sideways and hid
            half the sections; this opens the same sidebar as a drawer. */}
        <div className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-border bg-background/95 p-3 backdrop-blur md:hidden">
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-label="Open menu"
            aria-expanded={menuOpen}
            className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-border text-foreground transition active:scale-95"
          >
            <Menu className="h-5 w-5" />
          </button>
          <Logo className="text-base" />
          <Button variant="outline" size="sm" onClick={logout}>
            <LogOut className="h-4 w-4" />
            Log out
          </Button>
        </div>

        <AnimatePresence>
          {menuOpen && (
            <div className="fixed inset-0 z-50 md:hidden">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                onClick={() => setMenuOpen(false)}
                className="absolute inset-0 bg-background/80 backdrop-blur-sm"
              />
              <motion.aside
                role="dialog"
                aria-modal="true"
                aria-label="Menu"
                initial={reduce ? { opacity: 0 } : { x: '-100%' }}
                animate={reduce ? { opacity: 1 } : { x: 0 }}
                exit={reduce ? { opacity: 0 } : { x: '-100%' }}
                transition={{ type: 'spring', stiffness: 420, damping: 38 }}
                className="absolute inset-y-0 left-0 flex w-64 max-w-[82vw] flex-col border-r border-border bg-surface p-4 shadow-2xl"
              >
                <div className="mb-6 flex items-center justify-between">
                  <Logo className="text-lg" />
                  <button
                    type="button"
                    onClick={() => setMenuOpen(false)}
                    aria-label="Close menu"
                    className="grid h-8 w-8 place-items-center rounded-lg text-muted-foreground transition hover:text-foreground active:scale-95"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <NavList onNavigate={() => setMenuOpen(false)} />
                <Button variant="outline" size="sm" fullWidth onClick={logout} className="mt-4">
                  <LogOut className="h-4 w-4" />
                  Log out
                </Button>
              </motion.aside>
            </div>
          )}
        </AnimatePresence>

        {/* Content */}
        <div className="flex-1">
          {showEventSelector && events.length > 0 && (
            <div className="flex items-center border-b border-border px-4 py-2.5 md:px-6">
              <EventSwitcher events={events} value={effectiveId} onChange={setSelectedEventId} />
            </div>
          )}
          <div className="mx-auto max-w-5xl px-4 py-5 md:px-6 md:py-6">{children}</div>
        </div>
      </div>
    </Ctx.Provider>
  )
}
