import { type ReactNode, useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Logo } from '@/components/ui/Logo'
import { LEGAL, LEGAL_LINKS } from '@/lib/legal'
import { cn } from '@/lib/utils'

export interface LegalSection {
  id: string
  heading: string
  body: ReactNode
}

/**
 * Policy pages show one section at a time. The left list switches the active
 * section; the content fades out and the next fades in. Typography is sized for
 * comfortable reading.
 */
export function LegalPage({
  title,
  lede,
  sections,
}: {
  title: string
  lede: string
  sections: LegalSection[]
}) {
  const [activeId, setActiveId] = useState(sections[0]?.id)
  const active = sections.find((s) => s.id === activeId) ?? sections[0]

  return (
    <div className="relative min-h-[100dvh] overflow-hidden">
      {/* Ambient warm backdrop */}
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="absolute -left-32 -top-32 h-80 w-80 rounded-full bg-primary/15 blur-[110px]" />
        <div className="absolute -right-24 top-40 h-72 w-72 rounded-full bg-accent/12 blur-[110px]" />
      </div>

      <div className="relative mx-auto w-full max-w-5xl px-5 py-8 sm:px-8">
        <header className="flex items-center justify-between">
          <Link to="/" aria-label="Back to home">
            <Logo className="text-lg" />
          </Link>
          <Link to="/" className="text-sm text-muted-foreground transition hover:text-foreground">
            Home
          </Link>
        </header>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="mt-12"
        >
          <h1 className="font-display text-4xl font-bold leading-tight sm:text-5xl">
            <span className="text-afterglow">{title}</span>
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-muted-foreground">{lede}</p>
          <p className="mt-2 text-xs text-muted-foreground">
            Effective {LEGAL.effectiveDate} · {LEGAL.brand}
          </p>
        </motion.div>

        {/* What this site is. A visitor reaching these pages from a portfolio link
            needs to know the entity, address and emails below are not real before
            they try to use them. */}
        <div className="mt-7 rounded-xl border border-warning/40 bg-warning/10 p-4 text-sm leading-relaxed text-warning">
          <span className="font-semibold">Demonstration project.</span>{' '}
          <span className="text-warning/90">
            {LEGAL.brand} is a portfolio demo, not a real venue, and it holds no real guest data.
            The policy below is an unreviewed template: the entity name, address and contact
            addresses are placeholders, so please do not write to them. Nothing here is legal
            advice, and a real club would have it reviewed by a qualified lawyer first.
          </span>
        </div>

        <div className="mt-10 gap-12 lg:grid lg:grid-cols-[240px_minmax(0,1fr)]">
          {/* Section list */}
          <aside className="mb-8 lg:mb-0">
            <nav className="lg:sticky lg:top-8">
              <p className="mb-3 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                On this page
              </p>
              <ul className="space-y-1 border-l border-border">
                {sections.map((s) => (
                  <li key={s.id}>
                    <button
                      type="button"
                      onClick={() => setActiveId(s.id)}
                      className={cn(
                        '-ml-px block w-full border-l-2 py-2 pl-4 text-left text-[15px] transition',
                        active.id === s.id
                          ? 'border-primary font-semibold text-foreground'
                          : 'border-transparent text-muted-foreground hover:text-foreground',
                      )}
                    >
                      {s.heading}
                    </button>
                  </li>
                ))}
              </ul>
            </nav>
          </aside>

          {/* Active section only, with fade in/out */}
          <div className="min-h-[50vh] max-w-2xl">
            <AnimatePresence mode="wait">
              <motion.section
                key={active.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.28, ease: 'easeOut' }}
              >
                <h2 className="font-display text-3xl font-bold">{active.heading}</h2>
                <div className="mt-5 space-y-4 text-[17px] leading-8 text-foreground/85 [&_a]:text-accent [&_a]:underline [&_li]:ml-1 [&_strong]:text-foreground [&_ul]:space-y-2">
                  {active.body}
                </div>
              </motion.section>
            </AnimatePresence>

            <SectionLinks />
          </div>
        </div>
      </div>
    </div>
  )
}

function SectionLinks() {
  return (
    <div className="mt-12 flex flex-wrap gap-x-5 gap-y-2 border-t border-border pt-6 text-sm">
      {LEGAL_LINKS.map((l) => (
        <Link key={l.to} to={l.to} className="text-muted-foreground transition hover:text-foreground">
          {l.label}
        </Link>
      ))}
    </div>
  )
}
