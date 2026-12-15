import { Link } from 'react-router-dom'
import { Logo } from '@/components/ui/Logo'
import { Card } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { API_MODE } from '@/api'
import { LEGAL_LINKS } from '@/lib/legal'

const areas = [
  { to: '/e/EVT001?pr=RAHUL', title: 'Guest flow', desc: 'Event page, register, animated pass', tag: 'Phase 1', live: true },
  { to: '/door', title: 'Door app', desc: 'PIN login, scanner, tonight', tag: 'Phase 2', live: true },
  { to: '/admin', title: 'Club admin', desc: 'Events, PRs, live night, reports', tag: 'Phase 3', live: true },
  { to: '/pr', title: 'PR portal', desc: 'My links, guests, earnings', tag: 'Phase 4', live: true },
]

export function HomePage() {
  return (
    <div className="mx-auto max-w-lg px-5 py-12">
      <div className="flex items-center justify-between">
        <Logo className="text-xl" />
        <Badge tone={API_MODE === 'mock' ? 'accent' : 'primary'}>{API_MODE} data</Badge>
      </div>

      <h1 className="mt-8 font-display text-3xl font-bold leading-tight">
        The guestlist, <span className="text-gradient">end to end</span>.
      </h1>
      <p className="mt-2 text-muted-foreground">
        A development hub for the four areas of the app. Guest flow is live on sample data.
      </p>

      <div className="mt-8 space-y-3">
        {areas.map((a) => (
          <Link key={a.to} to={a.to} className="block">
            <Card className="flex items-center justify-between p-4 transition hover:border-primary/50">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-semibold">{a.title}</span>
                  <Badge tone={a.live ? 'success' : 'neutral'}>{a.live ? 'Live' : a.tag}</Badge>
                </div>
                <p className="mt-0.5 text-sm text-muted-foreground">{a.desc}</p>
              </div>
              <span className="text-muted-foreground">→</span>
            </Card>
          </Link>
        ))}
      </div>

      <div className="mt-8 rounded-lg border border-border bg-surface/50 p-4 text-sm">
        <p className="font-medium">Try the guest flow</p>
        <ul className="mt-2 space-y-1 text-muted-foreground">
          <li>
            Open event —{' '}
            <Link className="text-accent hover:underline" to="/e/EVT001?pr=RAHUL">
              /e/EVT001?pr=RAHUL
            </Link>
          </li>
          <li>
            Closed event —{' '}
            <Link className="text-accent hover:underline" to="/e/EVT002?pr=ANJALI">
              /e/EVT002?pr=ANJALI
            </Link>
          </li>
          <li>
            Style guide —{' '}
            <Link className="text-accent hover:underline" to="/style">
              /style
            </Link>
          </li>
        </ul>
      </div>

      <footer className="mt-10 flex flex-wrap justify-center gap-x-5 gap-y-2 border-t border-border pt-6 text-xs text-muted-foreground">
        {LEGAL_LINKS.map((l) => (
          <Link key={l.to} to={l.to} className="transition hover:text-foreground">
            {l.label}
          </Link>
        ))}
      </footer>
    </div>
  )
}
