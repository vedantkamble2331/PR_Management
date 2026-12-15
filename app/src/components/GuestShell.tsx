import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Logo } from '@/components/ui/Logo'
import { LEGAL_LINKS } from '@/lib/legal'
import { cn } from '@/lib/utils'

/** Mobile-first centered container used across the guest screens. */
export function GuestShell({
  children,
  clubName,
  className,
}: {
  children: ReactNode
  clubName?: string
  className?: string
}) {
  return (
    <div className="flex min-h-[100dvh] justify-center">
      <div className={cn('flex w-full max-w-[460px] flex-col px-5 pb-12 pt-6', className)}>
        <header className="mb-6 flex items-center">
          <Logo name={clubName} className="text-lg" />
        </header>
        <main className="flex-1">{children}</main>
        <footer className="mt-10 flex flex-wrap justify-center gap-x-4 gap-y-1.5 text-xs text-muted-foreground">
          {LEGAL_LINKS.map((l) => (
            <Link key={l.to} to={l.to} className="transition hover:text-foreground">
              {l.label}
            </Link>
          ))}
        </footer>
      </div>
    </div>
  )
}
