import { useQuery } from '@tanstack/react-query'
import { DoorOpen, TrendingUp, Coins, Wallet, FileDown, Sheet } from 'lucide-react'
import { api } from '@/api'
import { useAdminCtx } from './AdminShell'
import { Button } from '@/components/ui/Button'
import { PageSkeleton } from '@/components/ui/Skeleton'
import { StatTile } from '@/components/vendor/dashboard'
import { ArrivalsChart, CapacityGauge, PayoutSplitChart, PrPerformanceChart } from '@/components/charts/Charts'
import { downloadCSV } from '@/lib/csv'
import { formatDateTime } from '@/lib/format'

const inr = (n: number) => '₹' + n.toLocaleString('en-IN')

/** One numbered band of the report. Kept whole across a page break so a
 *  section never splits across two sheets of paper. */
function Section({
  n,
  title,
  description,
  children,
}: {
  n: number
  title: string
  description?: string
  children: React.ReactNode
}) {
  return (
    <section className="report-section border-t border-border px-5 py-6 sm:px-7">
      <div className="mb-4 flex items-baseline gap-3">
        <span className="font-display text-xs font-bold text-primary">
          {String(n).padStart(2, '0')}
        </span>
        <div>
          <h2 className="font-display text-lg font-bold leading-tight">{title}</h2>
          {description ? <p className="mt-0.5 text-xs text-muted-foreground">{description}</p> : null}
        </div>
      </div>
      {children}
    </section>
  )
}

function Figure({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-b border-border/60 py-2 last:border-0">
      <span className={strong ? 'text-sm font-semibold' : 'text-sm text-muted-foreground'}>{label}</span>
      <span className={strong ? 'font-display text-base font-bold tabular-nums' : 'text-sm tabular-nums'}>
        {value}
      </span>
    </div>
  )
}

export function Reports() {
  const { session, selectedEventId, selectedEvent } = useAdminCtx()
  const token = session.token

  const live = useQuery({ queryKey: ['rep-live', selectedEventId], queryFn: () => api.adminLive(selectedEventId, token), enabled: !!selectedEventId })
  const prReport = useQuery({ queryKey: ['rep-pr', selectedEventId], queryFn: () => api.adminPrReport(selectedEventId, token), enabled: !!selectedEventId })
  const guests = useQuery({ queryKey: ['rep-guests', selectedEventId], queryFn: () => api.adminGuests(selectedEventId, token), enabled: !!selectedEventId })

  if (live.isLoading || prReport.isLoading || guests.isLoading || !live.data || !prReport.data || !guests.data)
    return <PageSkeleton tiles={4} rows={4} />

  const l = live.data
  const rows = prReport.data
  const all = guests.data
  const club = session.club_name
  const name = (selectedEvent?.event_name ?? 'event').replace(/[^a-z0-9]+/gi, '-').toLowerCase()

  const showRate = l.registered ? Math.round((l.inside / l.registered) * 100) : 0
  const capacityPct = l.capacity ? Math.round((l.inside / l.capacity) * 100) : 0
  const peak = l.arrivals.reduce((a, b) => (b.count > a.count ? b : a), { label: '—', count: 0 })
  const topPr = rows[0]
  const totalCover = rows.reduce((s, r) => s + r.cover_collected, 0)
  const totalPayout = rows.reduce((s, r) => s + r.payout, 0)
  const net = totalCover - totalPayout
  const noShows = Math.max(0, l.registered - l.inside)

  const couples = all.reduce((s, g) => s + g.breakdown.couples, 0)
  const stags = all.reduce((s, g) => s + g.breakdown.stags, 0)
  const ladies = all.reduce((s, g) => s + g.breakdown.ladies, 0)

  const generated = formatDateTime(new Date().toISOString())

  const summary = `${club} · ${l.event_name}. ${l.inside} guests came through the door, ${showRate}% of the ${l.registered} on the list. The rush hit around ${peak.label}. ${
    topPr ? `${topPr.pr_name} led the night with ${topPr.arrived} arrivals.` : ''
  } Cover collected: ${inr(totalCover)}. PR payouts owed: ${inr(totalPayout)}.`

  const exportEventSheet = () => {
    const data: (string | number)[][] = [
      [club, l.event_name],
      ['Registered (people)', l.registered],
      ['Arrived (people)', l.inside],
      ['Capacity', l.capacity],
      ['Show-up rate', `${showRate}%`],
      ['Cover collected', totalCover],
      ['PR payouts owed', totalPayout],
      [],
      ['Guests'],
      ['Name', 'Phone', 'PR', 'Couples', 'Stags', 'Ladies', 'Group', 'In', 'Cover paid (₹)', 'Registered at'],
      ...all.map((g) => [
        g.name,
        g.phone,
        g.pr_code,
        g.breakdown.couples,
        g.breakdown.stags,
        g.breakdown.ladies,
        g.group_size,
        g.checked_in,
        g.cover_paid ?? 0,
        formatDateTime(g.created_at),
      ]),
    ]
    downloadCSV(`${name}-event-sheet`, data)
  }

  const exportPrSheet = () => {
    const data: (string | number)[][] = [
      [club, `${l.event_name}: PR payouts`],
      [],
      ['PR', 'Code', 'Passes', 'Registered', 'Arrived', 'Show-up %', '₹/head', 'Payout', 'Cover collected'],
      ...rows.map((r) => [
        r.pr_name,
        r.pr_code,
        r.passes,
        r.registered,
        r.arrived,
        Math.round(r.show_up_rate * 100),
        r.payout_per_head,
        r.payout,
        r.cover_collected,
      ]),
      ['TOTAL', '', '', '', l.inside, '', '', totalPayout, totalCover],
    ]
    downloadCSV(`${name}-pr-sheet`, data)
  }

  // Print to PDF rather than rasterising the page. The charts are live SVG and
  // the whole theme is CSS variables, both of which a canvas-based exporter
  // renders badly; the browser's own print pipeline draws them exactly and
  // repaginates text properly. The print stylesheet in index.css hides
  // everything except #event-report and recolours it for paper.
  const downloadPdf = () => window.print()

  return (
    <div>
      <div className="no-print mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold">Reports</h1>
          <p className="text-sm text-muted-foreground">
            The full night, end to end. Download it as a PDF or pull the raw sheets.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="outline" onClick={exportEventSheet}>
            <Sheet className="mr-1.5 h-4 w-4" />
            Event CSV
          </Button>
          <Button size="sm" variant="outline" onClick={exportPrSheet}>
            <Sheet className="mr-1.5 h-4 w-4" />
            PR CSV
          </Button>
          <Button size="sm" onClick={downloadPdf}>
            <FileDown className="mr-1.5 h-4 w-4" />
            Download PDF
          </Button>
        </div>
      </div>

      {/* One card, read top to bottom. */}
      <article id="event-report" className="overflow-hidden rounded-xl border border-border bg-surface">
        <header className="report-section bg-surface-2/70 px-5 py-6 sm:px-7">
          <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-accent">{club}</p>
          <h2 className="mt-1 font-display text-2xl font-bold">{l.event_name}</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {selectedEvent ? `${formatDateTime(selectedEvent.date)} · ${selectedEvent.venue ?? ''}` : ''}
          </p>
          <p className="mt-3 text-xs text-muted-foreground">Night report · generated {generated}</p>
        </header>

        <Section n={1} title="The night in a line" description="The note the owner gets each morning">
          <p className="text-[15px] leading-relaxed text-foreground/90">{summary}</p>
        </Section>

        <Section n={2} title="Headline numbers">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <StatTile icon={DoorOpen} label="Through the door" value={l.inside} />
            <StatTile icon={TrendingUp} label="Show-up" value={`${showRate}%`} />
            <StatTile icon={Coins} label="Cover" value={inr(totalCover)} />
            <StatTile icon={Wallet} label="Payouts" value={inr(totalPayout)} accent />
          </div>
        </Section>

        <Section
          n={3}
          title="Arrivals through the night"
          description="Bars are arrivals per interval; the shaded area is the running total in the room"
        >
          <div className="grid gap-6 lg:grid-cols-[2fr,1fr] lg:items-center">
            {l.arrivals.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">No arrivals were recorded.</p>
            ) : (
              <ArrivalsChart points={l.arrivals} height={240} />
            )}
            <div>
              <CapacityGauge inside={l.inside} capacity={l.capacity} height={190} />
              <p className="mt-1 text-center text-xs text-muted-foreground">Capacity used</p>
            </div>
          </div>
        </Section>

        <Section
          n={4}
          title="Promoter performance"
          description="Registered against arrived, with the show-up rate the payout is based on"
        >
          {rows.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">No promoter activity.</p>
          ) : (
            <PrPerformanceChart rows={rows} height={260} />
          )}
        </Section>

        <Section
          n={5}
          title="Where the payout went"
          description="Ranked by amount owed, largest first"
        >
          {rows.some((r) => r.payout > 0) ? (
            <PayoutSplitChart rows={rows} height={Math.max(160, rows.filter((r) => r.payout > 0).length * 44)} />
          ) : (
            <p className="py-8 text-center text-sm text-muted-foreground">No payouts owed for this night.</p>
          )}
        </Section>

        <Section n={6} title="Payouts by promoter" description="Paid on heads that actually walked in">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
                  <th className="py-2 pr-3 font-medium">PR</th>
                  <th className="px-3 py-2 text-right font-medium">Registered</th>
                  <th className="px-3 py-2 text-right font-medium">Arrived</th>
                  <th className="px-3 py-2 text-right font-medium">Show-up</th>
                  <th className="px-3 py-2 text-right font-medium">₹/head</th>
                  <th className="py-2 pl-3 text-right font-medium">Payout</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.pr_code} className="border-b border-border/50">
                    <td className="py-2 pr-3">
                      {r.pr_name} <span className="text-xs text-muted-foreground">{r.pr_code}</span>
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums">{r.registered}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{r.arrived}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{Math.round(r.show_up_rate * 100)}%</td>
                    <td className="px-3 py-2 text-right tabular-nums">{inr(r.payout_per_head)}</td>
                    <td className="py-2 pl-3 text-right font-semibold tabular-nums">{inr(r.payout)}</td>
                  </tr>
                ))}
                {rows.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-sm text-muted-foreground">
                      No promoter activity.
                    </td>
                  </tr>
                )}
                <tr>
                  <td className="py-2 pr-3 font-semibold">Total</td>
                  <td className="px-3 py-2 text-right font-semibold tabular-nums">{l.registered}</td>
                  <td className="px-3 py-2 text-right font-semibold tabular-nums">{l.inside}</td>
                  <td className="px-3 py-2 text-right font-semibold tabular-nums">{showRate}%</td>
                  <td className="px-3 py-2" />
                  <td className="py-2 pl-3 text-right font-display text-base font-bold tabular-nums">
                    {inr(totalPayout)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </Section>

        <Section n={7} title="Who was on the list" description="Passes and the people behind them">
          <div className="grid gap-x-10 sm:grid-cols-2">
            <div>
              <Figure label="Passes issued" value={String(all.length)} />
              <Figure label="People registered" value={String(l.registered)} />
              <Figure label="People who arrived" value={String(l.inside)} strong />
              <Figure label="No-shows" value={String(noShows)} />
            </div>
            <div>
              <Figure label="Couples" value={`${couples} (${couples * 2} people)`} />
              <Figure label="Male stags" value={String(stags)} />
              <Figure label="Ladies" value={String(ladies)} />
              <Figure label="Capacity used" value={`${capacityPct}% of ${l.capacity}`} />
            </div>
          </div>
        </Section>

        <Section n={8} title="Final settlement" description="What the night came to">
          <div className="sm:max-w-md">
            <Figure label="Cover collected at the door" value={inr(totalCover)} />
            <Figure label="Less PR payouts owed" value={`− ${inr(totalPayout)}`} />
            <div className="mt-2 border-t-2 border-border pt-2">
              <Figure label="Net to the club" value={inr(net)} strong />
            </div>
            <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
              Payouts are calculated on {l.inside} arrivals, not on the {l.registered} registered.
              Cover figures count only what the door recorded as paid.
            </p>
          </div>
        </Section>

        <footer className="report-section border-t border-border px-5 py-5 text-xs text-muted-foreground sm:px-7">
          {club} · {l.event_name} · generated {generated}
        </footer>
      </article>
    </div>
  )
}
