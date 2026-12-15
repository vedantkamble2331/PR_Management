import type { EntryBreakdown } from '@/api/types'

export function groupSizeOf(b: EntryBreakdown): number {
  return b.couples * 2 + b.stags + b.ladies
}

/** e.g. "1 couple · 2 stags · 1 lady". Empty parts are dropped. */
export function describeBreakdown(b: EntryBreakdown): string {
  const parts: string[] = []
  if (b.couples) parts.push(`${b.couples} ${b.couples === 1 ? 'couple' : 'couples'}`)
  if (b.stags) parts.push(`${b.stags} ${b.stags === 1 ? 'stag' : 'stags'}`)
  if (b.ladies) parts.push(`${b.ladies} ${b.ladies === 1 ? 'lady' : 'ladies'}`)
  return parts.join(' · ') || 'No one yet'
}

export function peopleLabel(n: number): string {
  return n === 1 ? '1 person' : `${n} people`
}
