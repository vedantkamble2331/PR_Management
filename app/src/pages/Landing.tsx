import { type ReactNode, useRef, useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence, useScroll, useSpring, type Variants } from 'framer-motion'
import { useQuery } from '@tanstack/react-query'
import { X, LogOut, Ticket, QrCode, DoorOpen, Activity, Share2, LogIn, CheckCircle2 } from 'lucide-react'
import { api } from '@/api'
import { EventCardSkeleton } from '@/components/ui/Skeleton'
import type { PublicEventSummary } from '@/api/types'
import { Logo } from '@/components/ui/Logo'
import Heatwave, { type HeatwaveProps } from '@/components/Heatwave'
import Waves from '@/components/Waves'
import { CountdownPill } from '@/components/CountdownPill'
import { LoginSheet, type LoginRole } from '@/components/LoginSheet'
import { getPrSession, clearPrSession } from '@/features/pr/prAuth'
import { getAdminSession, clearAdminSession } from '@/features/admin/adminAuth'
import { LEGAL_LINKS } from '@/lib/legal'
import { formatDay } from '@/lib/format'
import { cn } from '@/lib/utils'

interface AuthControls {
  pr: boolean
  admin: boolean
  onLogin: (role: LoginRole) => void
  onLogout: () => void
}

/* Motion recipes (adapted from Watermelon hero blocks): staggered spring reveals,
   a slow cinematic settle on the image, and a gentle rise on copy. */
const stagger: Variants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.12, delayChildren: 0.1 } },
}
const rise: Variants = {
  hidden: { opacity: 0, y: 26 },
  visible: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 220, damping: 30, mass: 0.9 } },
}
const pop: Variants = {
  hidden: { opacity: 0, scale: 0.86, y: 10 },
  visible: { opacity: 1, scale: 1, y: 0, transition: { type: 'spring', stiffness: 340, damping: 22 } },
}

/** How many nights the landing page shows before it offers the full list. */
const LANDING_EVENT_LIMIT = 6

function Arrow({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden>
      <path d="M5 12h14M13 6l6 6-6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function Reveal({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <motion.div
      className={className}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.3 }}
      variants={stagger}
    >
      {children}
    </motion.div>
  )
}

// ---------- Hero ----------

/** React Bits "Heatwave", infrared preset. The component takes no `preset`
 *  prop, so the preset's values are spelled out here. */
const HEATWAVE: HeatwaveProps = {
  colors: ['#4a1424', '#b3302c', '#ef7a35', '#ffcf75', '#fff4dc'],
  // The preset radiates from the bottom, which is exactly where the copy sits;
  // from the right the arcs stay fully visible and the bottom-left falls away
  // dark on its own, so the scrim can stay light.
  source: 'right',
  spacing: 0.9,
  spread: 1.5,
  sharpness: 1.15,
  shimmer: 0.5,
  speed: 0.8,
  fill: 0.3,
  haze: 0.25,
  grain: 0.25,
}

function Hero({ auth }: { auth: AuthControls }) {
  const ref = useRef<HTMLElement>(null)

  return (
    <section
      ref={ref}
      className="relative isolate flex min-h-[100svh] flex-col overflow-hidden bg-background text-foreground"
    >
      {/* The one animated background on the site. Heatwave's own root carries
          `relative h-full w-full`, and Tailwind emits `relative` after
          `absolute`, so positioning it directly collapses it to zero height:
          it gets a positioned wrapper to fill instead. */}
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <Heatwave {...HEATWAVE} backgroundColor="transparent" />
      </div>
      {/* Legibility scrim. Weighted to the bottom-left corner under the copy
          and to a thin band under the nav, so the arcs stay vivid across the
          middle and right of the frame. */}
      <div
        aria-hidden
        className="absolute inset-0 -z-10"
        style={{
          background:
            'linear-gradient(to right, hsl(342 60% 3% / 0.9) 0%, hsl(342 60% 3% / 0.6) 26%, hsl(342 60% 3% / 0.2) 56%, transparent 78%),' +
            'linear-gradient(to top, hsl(342 60% 3% / 0.88) 0%, hsl(342 60% 3% / 0.35) 30%, transparent 56%),' +
            'linear-gradient(to bottom, hsl(342 60% 3% / 0.5) 0%, transparent 14%)',
        }}
      />

      {/* Top nav */}
      <motion.header
        initial={{ opacity: 0, y: -18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 240, damping: 26, delay: 0.1 }}
        className="relative z-20 w-full"
      >
        <div className="flex h-20 w-full items-center justify-between px-5 sm:px-10 lg:px-16">
          <Logo className="text-xl" />
          {auth.pr || auth.admin ? (
            <div className="flex items-center gap-2">
              <Link
                to={auth.admin ? '/admin/events' : '/pr/links'}
                className="inline-flex h-10 items-center rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground shadow-glow transition hover:brightness-110"
              >
                {auth.admin ? 'Admin' : 'PR portal'}
              </Link>
              <button
                type="button"
                onClick={auth.onLogout}
                className="inline-flex h-10 items-center gap-2 rounded-full border border-border px-4 text-sm font-medium text-foreground/80 transition hover:bg-surface-2/60 hover:text-foreground"
              >
                <LogOut className="h-4 w-4" />
                Log out
              </button>
            </div>
          ) : (
            // Actions, not destinations: each opens the sign-in sheet on its own
            // role, so they are buttons styled as links rather than anchors.
            <nav className="flex items-center gap-4 text-sm font-semibold">
              <button
                type="button"
                onClick={() => auth.onLogin('admin')}
                className="relative py-1 text-foreground/70 transition hover:text-primary after:absolute after:inset-x-0 after:-bottom-0.5 after:h-px after:origin-left after:scale-x-0 after:bg-primary after:transition-transform hover:after:scale-x-100"
              >
                Admin
              </button>
              <span aria-hidden className="h-4 w-px bg-border" />
              <button
                type="button"
                onClick={() => auth.onLogin('pr')}
                className="relative py-1 text-foreground/70 transition hover:text-tertiary after:absolute after:inset-x-0 after:-bottom-0.5 after:h-px after:origin-left after:scale-x-0 after:bg-tertiary after:transition-transform hover:after:scale-x-100"
              >
                PR
              </button>
            </nav>
          )}
        </div>
      </motion.header>

      {/* Lower-left headline */}
      <motion.div
        variants={stagger}
        initial="hidden"
        animate="visible"
        className="relative z-10 mt-auto w-full px-5 pb-14 sm:px-10 sm:pb-16 lg:px-16"
      >
        <motion.p variants={rise} className="text-[11px] font-semibold uppercase tracking-[0.3em] text-accent">
          Lumière nightlife
        </motion.p>
        <motion.h1
          variants={rise}
          className="mt-3 max-w-2xl font-display text-[clamp(2.25rem,5.2vw,4.25rem)] font-bold leading-[0.98] tracking-tight"
        >
          The night starts <span className="text-emberglow">on the list.</span>
        </motion.h1>
        <motion.div variants={stagger} className="mt-7 flex flex-wrap items-center gap-3">
          <motion.a
            variants={pop}
            href="#events"
            className="inline-flex h-11 items-center rounded-full bg-primary px-7 text-sm font-semibold text-primary-foreground shadow-glow transition hover:brightness-110"
          >
            Book your entry
          </motion.a>
          <motion.button
            variants={pop}
            type="button"
            onClick={() => auth.onLogin('pr')}
            className="inline-flex h-11 items-center rounded-full border border-tertiary/60 px-7 text-sm font-semibold text-tertiary transition hover:bg-tertiary/10"
          >
            Share your guestlist
          </motion.button>
        </motion.div>
      </motion.div>

    </section>
  )
}

// ---------- Events ----------

function EventCard({ e, onSelect }: { e: PublicEventSummary; onSelect: () => void }) {
  return (
    <motion.button
      type="button"
      variants={rise}
      layoutId={`event-card-${e.event_id}`}
      onClick={onSelect}
      className="group flex w-full gap-3.5 overflow-hidden rounded-2xl border border-border bg-surface text-left transition hover:border-primary/50 sm:block sm:gap-0"
    >
      {/* A phone gets a thumbnail and a row; from sm up this is the full
          poster above the copy, as before. Five full-height posters stacked on
          a phone is most of a screen each. */}
      <motion.div
        layoutId={`event-poster-${e.event_id}`}
        className="relative aspect-square w-24 shrink-0 overflow-hidden sm:aspect-[4/3] sm:w-full"
      >
        {e.poster_url ? (
          <img src={e.poster_url} alt="" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
        ) : (
          <div className="h-full w-full bg-gradient-to-br from-primary via-tertiary to-accent opacity-80" />
        )}
        <span
          className={`absolute left-3 top-3 hidden rounded-full px-2.5 py-1 text-xs font-semibold sm:inline ${
            e.reg_open ? 'bg-primary text-primary-foreground' : 'bg-surface-2 text-muted-foreground'
          }`}
        >
          {e.reg_open ? 'Registration open' : 'Closed'}
        </span>
      </motion.div>
      <div className="flex min-w-0 flex-1 flex-col justify-center py-3 pr-4 sm:block sm:p-5">
        <motion.h3
          layoutId={`event-title-${e.event_id}`}
          className="truncate font-display text-base font-bold sm:whitespace-normal sm:text-xl"
        >
          {e.event_name}
        </motion.h3>
        <p className="mt-0.5 truncate text-xs text-muted-foreground sm:mt-1 sm:whitespace-normal sm:text-sm">
          {formatDay(e.date)}
        </p>
        {e.venue && (
          <p className="truncate text-xs text-muted-foreground sm:whitespace-normal sm:text-sm">{e.venue}</p>
        )}
        <span className="mt-1.5 inline-flex items-center gap-2 text-xs font-semibold text-primary sm:mt-4 sm:text-sm">
          {e.reg_open ? 'View & book' : 'View event'}
          <span
            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold sm:hidden ${
              e.reg_open ? 'bg-primary/15 text-primary' : 'bg-surface-2 text-muted-foreground'
            }`}
          >
            {e.reg_open ? 'Open' : 'Closed'}
          </span>
        </span>
      </div>
    </motion.button>
  )
}

function EventsSection() {
  const { data, isLoading } = useQuery({ queryKey: ['public-events'], queryFn: () => api.publicEvents() })
  const [selected, setSelected] = useState<PublicEventSummary | null>(null)

  // The landing page shows a first screenful; the rest live on /events, which
  // can be filtered by date.
  const all = data ?? []
  const shown = all.slice(0, LANDING_EVENT_LIMIT)
  const more = all.length - shown.length

  return (
    <section id="events" className="mx-auto w-full max-w-6xl px-5 py-24 sm:px-8">
      <Reveal>
        <motion.p variants={rise} className="text-xs font-semibold uppercase tracking-[0.25em] text-accent">
          Upcoming nights
        </motion.p>
        <motion.h2 variants={rise} className="mt-3 font-display text-4xl font-bold sm:text-5xl">
          Pick your night
        </motion.h2>
        <motion.p variants={rise} className="mt-3 max-w-xl text-muted-foreground">
          Tap a night for the details, then open your guestlist link. One pass covers everyone you
          bring.
        </motion.p>

        <div className="mt-8 grid gap-3 sm:mt-12 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">
          {isLoading && [0, 1, 2].map((i) => <EventCardSkeleton key={i} />)}
          {!isLoading &&
            shown.map((e) => <EventCard key={e.event_id} e={e} onSelect={() => setSelected(e)} />)}
        </div>

        {!isLoading && more > 0 && (
          <motion.div variants={rise} className="mt-8 flex justify-end">
            <Link
              to="/events"
              className="group inline-flex items-center gap-2 text-sm font-semibold text-primary transition hover:gap-3"
            >
              See more
              <span className="text-muted-foreground">({more} more)</span>
              <Arrow className="h-3.5 w-3.5" />
            </Link>
          </motion.div>
        )}

        {!isLoading && all.length === 0 && (
          <motion.div
            variants={rise}
            className="mt-12 rounded-2xl border border-border bg-surface p-10 text-center"
          >
            <p className="font-display text-xl font-bold">No events on sale right now</p>
            <p className="mt-2 text-sm text-muted-foreground">
              Follow us for the next drop. New nights are added every week.
            </p>
          </motion.div>
        )}
      </Reveal>

      <AnimatePresence>
        {selected && <EventSpotlight event={selected} onClose={() => setSelected(null)} />}
      </AnimatePresence>
    </section>
  )
}

/** Clicking an event card expands it, via a shared-layout animation, into this
 *  floating card over the page instead of routing to a separate event page. */
function EventSpotlight({ event, onClose }: { event: PublicEventSummary; onClose: () => void }) {
  const navigate = useNavigate()
  const [opening, setOpening] = useState(false)
  const { data: full } = useQuery({ queryKey: ['event', event.event_id], queryFn: () => api.getEvent(event.event_id) })

  // Landing traffic has no PR of its own, so the server hands out the next one in a
  // global round-robin and we open that PR's link, exactly as if they had shared it.
  const openGuestlistLink = async () => {
    if (opening) return
    setOpening(true)
    try {
      const { pr_code } = await api.nextPrLink(event.event_id)
      navigate(`/e/${event.event_id}/register?pr=${pr_code}`)
    } catch {
      // Never block entry on the rotation: let them register unattributed.
      navigate(`/e/${event.event_id}/register`)
    }
  }

  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [onClose])

  const regOpen = full ? full.reg_open : event.reg_open

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center sm:items-center sm:p-6">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="absolute inset-0 bg-black/75"
      />
      <motion.div
        layoutId={`event-card-${event.event_id}`}
        className="relative z-10 flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl border border-border bg-surface shadow-glow sm:rounded-3xl"
      >
        <motion.div layoutId={`event-poster-${event.event_id}`} className="relative aspect-[16/10] overflow-hidden">
          {event.poster_url ? (
            <img src={event.poster_url} alt="" className="h-full w-full object-cover" />
          ) : (
            <div className="h-full w-full bg-gradient-to-br from-primary via-tertiary to-accent opacity-80" />
          )}
          <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-surface via-surface/10 to-transparent" />
          <span
            className={`absolute left-4 top-4 rounded-full px-2.5 py-1 text-xs font-semibold ${
              regOpen ? 'bg-primary text-primary-foreground' : 'bg-surface-2 text-muted-foreground'
            }`}
          >
            {regOpen ? 'Registration open' : 'Closed'}
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="absolute right-4 top-4 grid h-9 w-9 place-items-center rounded-full bg-black/55 text-white transition hover:bg-black/75"
          >
            <X className="h-5 w-5" />
          </button>
        </motion.div>

        <div className="scroll-hidden flex-1 overflow-y-auto p-6">
          <motion.h3
            layoutId={`event-title-${event.event_id}`}
            className="font-display text-2xl font-bold text-afterglow"
          >
            {event.event_name}
          </motion.h3>
          {event.venue && <p className="mt-1 text-sm text-muted-foreground">{event.venue}</p>}
          <p className="mt-2 text-sm text-muted-foreground">{formatDay(event.date)}</p>

          {full?.description && (
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.12 }}
              className="mt-4 text-[15px] leading-relaxed text-foreground/90"
            >
              {full.description}
            </motion.p>
          )}

          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.14 }}
            className="mt-6 flex flex-col items-center gap-3"
          >
            {regOpen && full && <CountdownPill targetIso={full.reg_close} className="w-full" />}
            {regOpen ? (
              <button
                type="button"
                onClick={openGuestlistLink}
                disabled={opening}
                className="inline-flex h-12 w-full items-center justify-center rounded-full bg-primary px-8 text-sm font-semibold text-primary-foreground shadow-glow transition hover:brightness-110 disabled:opacity-70"
              >
                {opening ? 'Opening…' : 'Guestlist'}
              </button>
            ) : (
              <div className="w-full rounded-xl border border-danger/40 bg-danger/10 p-4 text-center text-sm text-danger">
                Registration for this event has closed.
              </div>
            )}
            <p className="text-center text-xs text-muted-foreground">
              We will put you on a promoter's guestlist. Free entry before the cutoff, and one pass
              covers your whole group.
            </p>
          </motion.div>
        </div>
      </motion.div>
    </div>
  )
}

// ---------- How it works ----------

/** One tone per step, so the three brand colours each carry a stage of the
 *  journey. Written as whole class strings because Tailwind scans literals. */
const tones = {
  teal: { chip: 'bg-primary/10 text-primary', bar: 'bg-primary', glow: 'bg-primary/30' },
  coral: { chip: 'bg-tertiary/10 text-tertiary', bar: 'bg-tertiary', glow: 'bg-tertiary/30' },
  gold: { chip: 'bg-accent/15 text-accent', bar: 'bg-accent', glow: 'bg-accent/30' },
} as const

const steps = [
  {
    n: '01',
    icon: Ticket,
    tone: tones.teal,
    title: 'Register in seconds',
    body: 'Tap your PR link, add your group, and you are on the list. No app, no sign-up.',
  },
  {
    n: '02',
    icon: QrCode,
    tone: tones.coral,
    title: 'Get your QR pass',
    body: 'Your pass lands instantly. Save it to your home screen and keep it ready.',
  },
  {
    n: '03',
    icon: DoorOpen,
    tone: tones.gold,
    title: 'Walk straight in',
    body: 'Show the QR at the door. Free before the cutoff, couples and ladies always free.',
  },
]

function StepsSection() {
  const ref = useRef<HTMLDivElement>(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 85%', 'center 60%'] })
  // The rail draws itself as the section arrives, tying the three steps into
  // one journey instead of three boxes sitting next to each other.
  const rail = useSpring(scrollYProgress, { stiffness: 80, damping: 24, restDelta: 0.001 })

  return (
    <section id="how" className="border-y border-border bg-surface/60">
      <div ref={ref} className="mx-auto w-full max-w-6xl px-5 py-24 sm:px-8">
        <motion.p
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-[11px] font-semibold uppercase tracking-[0.3em] text-accent"
        >
          Three steps
        </motion.p>
        <motion.h2
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="mt-3 font-display text-4xl font-bold sm:text-5xl"
        >
          How it works
        </motion.h2>

        <div className="relative mt-14">
          {/* The rail sits behind the cards and fills on scroll. */}
          <div className="absolute inset-x-0 top-[2.1rem] hidden h-px bg-border sm:block" aria-hidden>
            <motion.div style={{ scaleX: rail }} className="h-full origin-left bg-gradient-to-r from-primary via-tertiary to-accent" />
          </div>

          <div className="grid gap-6 sm:grid-cols-3">
            {steps.map((s, i) => (
              <motion.div
                key={s.n}
                initial={{ opacity: 0, y: 26 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-60px' }}
                transition={{ delay: i * 0.12, duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                whileHover={{ y: -6 }}
                className="group relative overflow-hidden rounded-2xl border border-border bg-background p-7"
              >
                <span
                  aria-hidden
                  className={cn(
                    'pointer-events-none absolute -right-12 -top-12 h-32 w-32 rounded-full opacity-0 blur-3xl transition-opacity duration-500 group-hover:opacity-100',
                    s.tone.glow,
                  )}
                />
                {/* The step number sits out of the flow so it never competes
                    with the title for row width. */}
                <span
                  aria-hidden
                  className={cn('absolute right-5 top-5 font-display text-sm font-bold opacity-40', s.tone.chip.split(' ')[1])}
                >
                  {s.n}
                </span>
                <div className="relative flex items-center gap-3 pr-8">
                  <span className={cn('grid h-11 w-11 shrink-0 place-items-center rounded-xl transition group-hover:scale-105', s.tone.chip)}>
                    <s.icon className="h-5 w-5" />
                  </span>
                  <h3 className="min-w-0 font-display text-lg font-bold leading-tight">{s.title}</h3>
                </div>
                <p className="relative mt-4 text-sm leading-relaxed text-muted-foreground">{s.body}</p>
                <span
                  aria-hidden
                  className={cn(
                    'relative mt-7 block h-0.5 w-10 origin-left rounded-full transition-transform duration-500 group-hover:scale-x-[3]',
                    s.tone.bar,
                  )}
                />
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}

// ---------- PR band ----------

/** The four steps of a promoter's night, in the order they happen. */
const prPoints = [
  { icon: LogIn, tone: tones.teal, v: 'Log in to your PR account' },
  { icon: Share2, tone: tones.gold, v: 'Share your guestlist link' },
  { icon: CheckCircle2, tone: tones.coral, v: 'Confirm entries' },
  { icon: Activity, tone: tones.teal, v: 'Get live updates' },
]

function PrSection() {
  return (
    <section id="prs" className="mx-auto w-full max-w-6xl px-5 py-24 sm:px-8">
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: '-80px' }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        className="relative overflow-hidden rounded-3xl border border-border bg-background"
      >
        {/* A slow three-colour sweep behind the band, so it breathes. */}
        <motion.span
          aria-hidden
          animate={{ x: ['-12%', '12%', '-12%'] }}
          transition={{ duration: 22, repeat: Infinity, ease: 'easeInOut' }}
          className="pointer-events-none absolute -inset-x-24 -top-24 h-64 bg-gradient-to-r from-primary/15 via-tertiary/15 to-accent/15 blur-3xl"
        />

        <div className="relative grid items-center gap-10 p-8 sm:p-14 lg:grid-cols-2">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-accent">For promoters</p>
            <h2 className="mt-3 font-display text-4xl font-bold sm:text-5xl">
              Share your guestlist.
            </h2>
            <p className="mt-4 max-w-md text-muted-foreground">
              Get your link, share it on WhatsApp.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            {prPoints.map((p, i) => (
              <motion.div
                key={p.v}
                initial={{ opacity: 0, scale: 0.94, y: 14 }}
                whileInView={{ opacity: 1, scale: 1, y: 0 }}
                viewport={{ once: true, margin: '-40px' }}
                transition={{ delay: 0.1 + i * 0.09, duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                whileHover={{ y: -5 }}
                /* min-w-0 on the grid item too: a grid child defaults to
                   min-width:auto, so without it the title cannot shrink and
                   runs past the card's padding instead of truncating. */
                className="group min-w-0 rounded-2xl border border-border bg-surface p-4 sm:p-5"
              >
                <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
                  <span className={cn('grid h-8 w-8 shrink-0 place-items-center rounded-lg transition group-hover:scale-110 sm:h-9 sm:w-9', p.tone.chip)}>
                    <p.icon className="h-4 w-4" />
                  </span>
                  {/* These are steps, not one-word stats, so the type is sized
                      to wrap to two lines rather than to shout. */}
                  <p className="min-w-0 font-display text-sm font-bold leading-snug sm:text-base">{p.v}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </motion.div>
    </section>
  )
}

// ---------- Footer ----------

function SiteFooter() {
  return (
    <footer className="border-t border-border">
      <div className="mx-auto grid w-full max-w-6xl gap-10 px-5 py-14 sm:px-8 md:grid-cols-[1.5fr_1fr]">
        <div>
          <Logo className="text-lg" />
          <p className="mt-3 max-w-xs text-sm text-muted-foreground">
            The guestlist, end to end. Register, get your pass, and walk in.
          </p>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Legal</p>
          <ul className="mt-3 space-y-2 text-sm">
            {LEGAL_LINKS.map((l) => (
              <li key={l.to}>
                <Link to={l.to} className="text-foreground/80 transition hover:text-foreground">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="border-t border-border">
        <div className="mx-auto flex w-full max-w-6xl flex-col items-center justify-between gap-2 px-5 py-6 text-xs text-muted-foreground sm:flex-row sm:px-8">
          <p>© {new Date().getFullYear()} Lumière. All rights reserved.</p>
          <p>Right of admission reserved. 18+ only.</p>
        </div>
      </div>
    </footer>
  )
}

export function Landing() {
  const [sheet, setSheet] = useState<{ open: boolean; role: LoginRole }>({ open: false, role: 'pr' })
  const [pr, setPr] = useState(() => !!getPrSession())
  const [admin, setAdmin] = useState(() => !!getAdminSession())

  const auth: AuthControls = {
    pr,
    admin,
    onLogin: (role) => setSheet({ open: true, role }),
    onLogout: () => {
      clearPrSession()
      clearAdminSession()
      setPr(false)
      setAdmin(false)
    },
  }

  return (
    <div className="min-h-[100dvh]">
      <Hero auth={auth} />
      {/* Heatwave is the hero's alone. Everything below runs the lighter wave
          field instead, tinted to the same hot reds. */}
      <div className="relative isolate">
        <Waves
          lineColor="hsl(14 80% 52%)"
          accentColor="hsl(2 61% 44%)"
          backgroundColor="transparent"
          opacity={0.38}
          amplitude={24}
          spacing={14}
          lineWidth={1}
          fade={0.12}
          speed={0.5}
          className="-z-10"
        />
        <EventsSection />
        <StepsSection />
        <PrSection />
        <SiteFooter />
      </div>
      <LoginSheet
        open={sheet.open}
        role={sheet.role}
        onRole={(role) => setSheet((s) => ({ ...s, role }))}
        onClose={() => setSheet((s) => ({ ...s, open: false }))}
      />
    </div>
  )
}
