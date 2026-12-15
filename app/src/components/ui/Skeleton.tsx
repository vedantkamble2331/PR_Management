import { cn } from '@/lib/utils'

/** One shimmering placeholder block. */
export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('animate-pulse rounded-md bg-surface-2', className)} />
}

/** Stands in for an event card while the public list loads. */
export function EventCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-surface">
      <Skeleton className="aspect-[4/3] rounded-none" />
      <div className="space-y-3 p-5">
        <Skeleton className="h-5 w-2/3" />
        <Skeleton className="h-3.5 w-1/2" />
        <Skeleton className="h-3.5 w-2/5" />
        <Skeleton className="mt-5 h-10 w-full rounded-lg" />
      </div>
    </div>
  )
}

/** The stat tiles that head most dashboard screens. */
export function StatTilesSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="rounded-2xl border border-border bg-surface p-5">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="mt-4 h-8 w-20" />
          <Skeleton className="mt-3 h-3 w-16" />
        </div>
      ))}
    </div>
  )
}

/** A panel of rows: the shape most admin screens settle into. */
export function RowsSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="rounded-2xl border border-border bg-surface">
      <div className="border-b border-border p-5">
        <Skeleton className="h-4 w-32" />
      </div>
      <div className="divide-y divide-border">
        {Array.from({ length: rows }, (_, i) => (
          <div key={i} className="flex items-center gap-4 p-5">
            <Skeleton className="h-10 w-10 flex-none rounded-full" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-4 w-1/3" />
              <Skeleton className="h-3 w-1/2" />
            </div>
            <Skeleton className="h-8 w-20 flex-none rounded-lg" />
          </div>
        ))}
      </div>
    </div>
  )
}

/**
 * Whole-screen stand-in for a data page: heading, tiles, then rows. Holding the
 * real layout means the page does not collapse to a spinner and then jump when
 * the data lands. aria-busy tells a screen reader this is a waiting state.
 */
export function PageSkeleton({ tiles = 4, rows = 5 }: { tiles?: number; rows?: number }) {
  return (
    <div className="space-y-6" aria-busy="true">
      <span className="sr-only">Loading…</span>
      <div className="space-y-2">
        <Skeleton className="h-7 w-48" />
        <Skeleton className="h-4 w-64" />
      </div>
      {tiles > 0 && <StatTilesSkeleton count={tiles} />}
      <RowsSkeleton rows={rows} />
    </div>
  )
}
