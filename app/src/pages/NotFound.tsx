import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/Button'
import { Logo } from '@/components/ui/Logo'
import { LEGAL_LINKS } from '@/lib/legal'

export function NotFound() {
  return (
    <div className="relative flex min-h-[100dvh] flex-col items-center justify-center overflow-hidden px-5 text-center">
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="absolute -left-20 top-24 h-72 w-72 rounded-full bg-primary/20 blur-[100px]" />
        <div className="absolute -right-16 bottom-16 h-72 w-72 rounded-full bg-accent/20 blur-[100px]" />
      </div>

      <div className="relative flex flex-col items-center">
        <Logo className="text-lg" />
        <p className="mt-10 font-display text-7xl font-bold text-gradient">404</p>
        <h1 className="mt-3 font-display text-2xl font-bold">Page not found</h1>
        <p className="mt-2 max-w-sm text-sm text-muted-foreground">
          The link may be broken, or the page may have moved. Let's get you back.
        </p>
        <Link to="/" className="mt-6">
          <Button variant="outline">Back to home</Button>
        </Link>

        <div className="mt-10 flex flex-wrap justify-center gap-x-5 gap-y-2 text-xs text-muted-foreground">
          {LEGAL_LINKS.map((l) => (
            <Link key={l.to} to={l.to} className="transition hover:text-foreground">
              {l.label}
            </Link>
          ))}
        </div>
      </div>
    </div>
  )
}
