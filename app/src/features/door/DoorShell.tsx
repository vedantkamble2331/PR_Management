import type { ReactNode } from 'react'
import { NavLink } from 'react-router-dom'
import { ScanLine, BarChart3, LogOut } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import type { DoorLoginResult } from '@/api/types'
import { useLogout, clearDoorSession } from './doorAuth'
import { useSessionExpiry } from '@/lib/sessionExpiry'
import { cn } from '@/lib/utils'

const tabs = [
  { to: '/door/scan', label: 'Scan', icon: ScanLine },
  { to: '/door/tonight', label: 'Tonight', icon: BarChart3 },
]

export function DoorShell({
  session,
  children,
  bare,
}: {
  session: DoorLoginResult
  children: ReactNode
  /** bare = no chrome (used by the full-screen scanner). */
  bare?: boolean
}) {
  const logout = useLogout()
  useSessionExpiry(clearDoorSession, '/door')

  return (
    <div className="flex min-h-[100dvh] flex-col">
      {!bare && (
        <header className="border-b border-border">
          <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-4 px-4 py-3 md:px-8">
            <div>
              <p className="text-sm font-semibold leading-tight">{session.event_name}</p>
              <p className="text-xs text-muted-foreground">Door: {session.door}</p>
            </div>

            {/* Desktop tabs; phones get the bottom bar below. */}
            <nav className="hidden items-center gap-1 md:flex">
              {tabs.map((t) => (
                <NavLink
                  key={t.to}
                  to={t.to}
                  className={({ isActive }) =>
                    cn(
                      'flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm transition',
                      isActive
                        ? 'bg-primary/15 text-primary'
                        : 'text-muted-foreground hover:bg-surface-2/60 hover:text-foreground',
                    )
                  }
                >
                  <t.icon className="h-4 w-4" />
                  {t.label}
                </NavLink>
              ))}
            </nav>

            <Button variant="outline" size="sm" onClick={logout}>
              <LogOut className="h-4 w-4" />
              Log out
            </Button>
          </div>
        </header>
      )}

      <main className={cn('flex-1', !bare && 'pb-20 md:pb-0')}>{children}</main>

      {!bare && (
        <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface md:hidden">
          <div className="mx-auto flex max-w-md">
            {tabs.map((t) => (
              <NavLink
                key={t.to}
                to={t.to}
                className={({ isActive }) =>
                  cn(
                    'flex flex-1 flex-col items-center gap-0.5 py-3 text-xs transition',
                    isActive ? 'text-primary' : 'text-muted-foreground hover:text-foreground',
                  )
                }
              >
                <t.icon className="h-5 w-5" />
                {t.label}
              </NavLink>
            ))}
          </div>
        </nav>
      )}
    </div>
  )
}
