// Seeded sample data for Phases 0-4 (no backend). 2 events, 5 PRs, 60 guests.
// Dates are computed relative to "now" each load so countdowns stay live:
// EVT001 registration is OPEN (event is in a few hours); EVT002 registration is
// already CLOSED (to exercise the "Guestlist closed" state).

import type { ClubSettings, Guest, GuestEvent, PR, EntryBreakdown } from './types'
import { encodeToken } from '@/lib/token'

const HOUR = 60 * 60 * 1000
const DAY = 24 * HOUR

function iso(ms: number): string {
  return new Date(ms).toISOString()
}

/** Next 9 PM from `now` (today if still before 9 PM, else tomorrow). */
function next9pm(now: number): number {
  const d = new Date(now)
  d.setHours(21, 0, 0, 0)
  if (d.getTime() <= now) d.setDate(d.getDate() + 1)
  return d.getTime()
}

export const settings: ClubSettings = {
  club_name: 'Lumière',
  logo_url: '',
  brand_color: '#ff2d78',
  payout_per_head: 150,
  stag_cover: 1000,
}

/** Demo admin password for mock mode (replaced by real accounts in Phase 6). */
export const ADMIN_PASSWORD = 'DemoAdmin#1'

/** Demo door staff password for mock mode. Meets the staff-password policy. */
export const STAFF_PASSWORD_SEED = 'DemoDoor#1'

export function buildEvents(now: number): GuestEvent[] {
  const doors = next9pm(now) // upcoming event, doors 9 PM
  const prevDoors = doors - DAY // the previous night (already over)
  return [
    {
      event_id: 'EVT001',
      event_name: 'Neon Fridays',
      venue: 'Lumière · Bandra, Mumbai',
      date: iso(doors),
      reg_close: iso(doors + 2 * HOUR), // guestlist closes 11 PM
      entry_close: iso(doors + 4 * HOUR), // passes stop working 1 AM
      door_pin: '2468',
      status: 'open',
      capacity: 400,
      poster_url: '/posters/evt001-neon-fridays.png',
      description:
        'Deep house & commercial on two floors. Doors 9 PM. Guestlist entry free before 11 PM.',
      max_group: 10,
    },
    {
      event_id: 'EVT002',
      event_name: 'Saturday Sessions',
      venue: 'Lumière · Bandra, Mumbai',
      date: iso(prevDoors),
      reg_close: iso(prevDoors + 2 * HOUR), // already in the past -> closed
      entry_close: iso(prevDoors + 4 * HOUR),
      door_pin: '1357',
      status: 'open',
      capacity: 350,
      poster_url: '/posters/evt002-saturday-sessions.png',
      description: 'Our flagship Saturday night. Techno room + rooftop.',
      max_group: 8,
    },
    {
      // Always-open demo event. Its windows are a year wide so the whole
      // journey (register -> pass -> door scan -> check in) can be walked
      // through at any hour, which the two dated events above cannot promise:
      // theirs are pinned to a 9 PM door time. Listed first because it is
      // dated an hour earlier, and publicEvents sorts by date.
      event_id: 'EVT003',
      event_name: 'Open Decks',
      venue: 'Lumière · Bandra, Mumbai',
      date: iso(doors - HOUR),
      reg_close: iso(now + 365 * DAY),
      entry_close: iso(now + 365 * DAY),
      door_pin: '9999',
      status: 'open',
      capacity: 400,
      poster_url: '/posters/neon-afterdark.webp',
      description:
        'Always open, so the whole flow can be tried at any hour. Register, get a pass, then scan it on the door screen. The door and admin sign-in screens each show their own demo password.',
      max_group: 10,
    },
  ]
}

export const prs: PR[] = [
  { pr_code: 'RAHUL', pr_name: 'Rahul Mehta', phone: '+919820011111', active: true, payout_per_head: 180 },
  { pr_code: 'ANJALI', pr_name: 'Anjali Rao', phone: '+919820022222', active: true },
  { pr_code: 'KABIR', pr_name: 'Kabir Shah', phone: '+919820033333', active: true, payout_per_head: 200 },
  { pr_code: 'MEHAK', pr_name: 'Mehak Kapoor', phone: '+919820044444', active: true },
  { pr_code: 'DEV', pr_name: 'Dev Patel', phone: '+919820055555', active: false },
]

const FIRST = [
  'Aarav', 'Diya', 'Vivaan', 'Ananya', 'Aditya', 'Isha', 'Arjun', 'Saanvi', 'Reyansh',
  'Myra', 'Kabir', 'Aadhya', 'Krishna', 'Kiara', 'Ishaan', 'Navya', 'Rohan', 'Zara',
  'Ayaan', 'Riya', 'Shaurya', 'Pari', 'Dhruv', 'Anvi', 'Vihaan', 'Siya', 'Kian',
  'Mishka', 'Advait', 'Larisa',
]
const LAST = [
  'Sharma', 'Patel', 'Nair', 'Reddy', 'Iyer', 'Gupta', 'Shah', 'Khan', 'Bose', 'Menon',
]

// deterministic PRNG so the dataset is stable within a session build
function mulberry32(seed: number) {
  return function () {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function groupSize(b: EntryBreakdown): number {
  return b.couples * 2 + b.stags + b.ladies
}

export function buildGuests(now: number, events: GuestEvent[]): Guest[] {
  const rand = mulberry32(42)
  const pick = <T,>(arr: T[]) => arr[Math.floor(rand() * arr.length)]
  const guests: Guest[] = []
  const usedPhones = new Set<string>()

  for (let i = 0; i < 60; i++) {
    const event = events[i < 38 ? 0 : 1] // ~38 on EVT001, ~22 on EVT002
    const pr = prs[Math.floor(rand() * prs.length)]
    const first = pick(FIRST)
    const name = `${first} ${pick(LAST)}`

    // random-ish composition weighted toward small groups
    const r = rand()
    let breakdown: EntryBreakdown
    if (r < 0.4) breakdown = { couples: 0, stags: 0, ladies: 1 + Math.floor(rand() * 2) }
    else if (r < 0.7) breakdown = { couples: 1, stags: 0, ladies: 0 }
    else if (r < 0.88) breakdown = { couples: 0, stags: 2 + Math.floor(rand() * 2), ladies: 0 }
    else breakdown = { couples: 1, stags: 1 + Math.floor(rand() * 2), ladies: Math.floor(rand() * 2) }

    const g = groupSize(breakdown)
    let phone = `+9198${String(70000000 + Math.floor(rand() * 9999999)).slice(0, 8)}`
    while (usedPhones.has(event.event_id + phone)) phone = phone + '1'
    usedPhones.add(event.event_id + phone)

    const pass_id = `${event.event_id}-${String(i + 1).padStart(3, '0')}`
    const created_at = iso(now - DAY + rand() * (DAY - HOUR))

    // ~45% already arrived (only meaningful for the past/closing event + some of EVT001)
    const arrived = event.event_id === 'EVT002' ? rand() < 0.6 : rand() < 0.25
    const checked_in = arrived ? (rand() < 0.3 ? Math.max(1, g - 1) : g) : 0

    const entryCloseSec = Math.floor(new Date(event.entry_close).getTime() / 1000)
    const token = encodeToken({
      p: pass_id,
      e: event.event_id,
      r: pr.pr_code,
      g,
      n: first,
      x: entryCloseSec,
      b: breakdown,
    })

    guests.push({
      pass_id,
      event_id: event.event_id,
      pr_code: pr.pr_code,
      name,
      phone,
      group_size: g,
      breakdown,
      token,
      checked_in,
      status: checked_in > 0 ? 'arrived' : 'registered',
      created_at,
      last_checkin_at: checked_in > 0 ? iso(new Date(event.date).getTime() + rand() * 3 * HOUR) : null,
    })
  }
  return guests
}

export { groupSize }
