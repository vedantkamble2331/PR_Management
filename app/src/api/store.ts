// In-memory dataset for mock mode, with cross-tab live sync.
//
// - Seed data (events/PRs/guests) is rebuilt each load relative to "now" so
//   countdowns stay live. It is deterministic, so every tab agrees.
// - New registrations persist to localStorage (shared across tabs).
// - Door check-ins persist to a shared localStorage log, so the admin "Live
//   night" screen in one tab reflects door check-ins happening in another tab.
//   Each guest's checked_in is (seed baseline + sum of shared check-ins).

import type { CheckIn, Guest } from './types'
import { ADMIN_PASSWORD, buildEvents, buildGuests, prs as seedPrs, settings, STAFF_PASSWORD_SEED } from './mock-data'

const REG_KEY = 'gl_mock_registrations_v1'
const LIVE_KEY = 'gl_live_checkins_v1'
const CHANNEL = 'gl_live_sync'

const now = Date.now()
const events = buildEvents(now)
const seedGuests = buildGuests(now, events)

// baseline checked_in per pass (from the seed). New registrations baseline at 0.
const baseline = new Map<string, number>(seedGuests.map((g) => [g.pass_id, g.checked_in]))

// Seed check-in history (deterministic) for Tonight/Live.
const seedCheckins: CheckIn[] = seedGuests
  .filter((g) => g.checked_in > 0)
  .map((g) => ({
    time: g.last_checkin_at ?? new Date(now).toISOString(),
    pass_id: g.pass_id,
    event_id: g.event_id,
    pr_code: g.pr_code,
    name: g.name,
    admitted: g.checked_in,
    door: 'Main',
    method: 'scan' as const,
  }))

const prs = seedPrs.slice()
let guests: Guest[] = [...seedGuests]
let checkins: CheckIn[] = [...seedCheckins]

// Door staff password + per-(event|door) brute-force throttle. Kept OUT of the
// client-facing `settings` object so it is never returned to the UI.
let doorStaffPassword = STAFF_PASSWORD_SEED
// Mock only. The real admin password lives as a bcrypt hash in the database and
// never reaches the browser.
let adminPassword = ADMIN_PASSWORD
const doorStaffThrottle = new Map<string, { fails: number; lockouts: number; lockedUntil: number }>()

// Landing round-robin: per-event cursor, plus how many visitors each PR was handed.
const prRotation = new Map<string, number>()
const landingLeads = new Map<string, number>()

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}
function writeJson(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    /* storage unavailable (private mode) — tolerate */
  }
}

let channel: BroadcastChannel | null = null
try {
  channel = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel(CHANNEL) : null
} catch {
  channel = null
}

/** Re-read shared state (registrations + live check-ins) and recompute counts. */
function syncShared() {
  // merge in any registrations made in other tabs
  const persisted = readJson<Guest[]>(REG_KEY, [])
  for (const g of persisted) {
    if (!guests.some((x) => x.pass_id === g.pass_id)) {
      guests.push(g)
      if (!baseline.has(g.pass_id)) baseline.set(g.pass_id, g.checked_in)
    }
  }

  const live = readJson<CheckIn[]>(LIVE_KEY, [])
  const addByPass = new Map<string, number>()
  for (const c of live) addByPass.set(c.pass_id, (addByPass.get(c.pass_id) ?? 0) + c.admitted)

  for (const g of guests) {
    const base = baseline.get(g.pass_id) ?? 0
    const extra = addByPass.get(g.pass_id) ?? 0
    g.checked_in = Math.min(g.group_size, base + extra)
    g.status = g.checked_in > 0 ? 'arrived' : g.status === 'arrived' ? 'registered' : g.status
    const last = [...live].reverse().find((c) => c.pass_id === g.pass_id)
    if (last) g.last_checkin_at = last.time
  }

  checkins = [...seedCheckins, ...live].sort((a, b) => a.time.localeCompare(b.time))
}

syncShared()

export const store = {
  now,
  settings,
  prs,
  events,
  get guests() {
    return guests
  },
  get checkins() {
    return checkins
  },

  sync: syncShared,

  getDoorStaffPassword: () => doorStaffPassword,
  setDoorStaffPassword: (pw: string) => {
    doorStaffPassword = pw
  },
  getAdminPassword: () => adminPassword,
  setAdminPassword: (pw: string) => {
    adminPassword = pw
  },
  doorStaffThrottle,
  prRotation,
  landingLeads,

  /** Subscribe to cross-tab live changes. Returns an unsubscribe fn. */
  onLiveChange(cb: () => void): () => void {
    const handler = () => {
      syncShared()
      cb()
    }
    channel?.addEventListener('message', handler)
    const storageHandler = (e: StorageEvent) => {
      if (e.key === LIVE_KEY || e.key === REG_KEY) handler()
    }
    window.addEventListener('storage', storageHandler)
    return () => {
      channel?.removeEventListener('message', handler)
      window.removeEventListener('storage', storageHandler)
    }
  },

  getEvent(eventId: string) {
    return events.find((e) => e.event_id === eventId)
  },
  getPr(prCode: string) {
    return prs.find((p) => p.pr_code === prCode)
  },
  getGuestByPassId(passId: string) {
    syncShared()
    return guests.find((g) => g.pass_id === passId)
  },
  findByPhone(eventId: string, phone: string) {
    syncShared()
    const norm = phone.replace(/\D/g, '')
    return guests.find(
      (g) => g.event_id === eventId && g.phone.replace(/\D/g, '') === norm && g.status !== 'cancelled',
    )
  },
  searchGuests(eventId: string, query: string) {
    syncShared()
    const q = query.trim().toLowerCase()
    const digits = q.replace(/\D/g, '')
    return guests
      .filter((g) => g.event_id === eventId && g.status !== 'cancelled')
      .filter((g) => {
        const byName = g.name.toLowerCase().includes(q)
        const byPhone = digits.length >= 3 && g.phone.replace(/\D/g, '').includes(digits)
        return q.length > 0 && (byName || byPhone)
      })
      .slice(0, 25)
  },
  eventGuests(eventId: string) {
    syncShared()
    return guests.filter((g) => g.event_id === eventId && g.status !== 'cancelled')
  },
  countForEvent(eventId: string) {
    return this.eventGuests(eventId).reduce((sum, g) => sum + g.group_size, 0)
  },
  insideCount(eventId: string) {
    syncShared()
    return guests.filter((g) => g.event_id === eventId).reduce((sum, g) => sum + g.checked_in, 0)
  },
  recentCheckins(eventId: string, n = 20) {
    syncShared()
    return checkins.filter((c) => c.event_id === eventId).slice(-n).reverse()
  },
  eventCheckins(eventId: string) {
    syncShared()
    return checkins.filter((c) => c.event_id === eventId)
  },
  addGuest(guest: Guest) {
    const persisted = readJson<Guest[]>(REG_KEY, [])
    persisted.push(guest)
    writeJson(REG_KEY, persisted)
    guests.push(guest)
    baseline.set(guest.pass_id, 0)
    channel?.postMessage('reg')
  },
  addEvent(event: Parameters<typeof events.push>[0]) {
    events.push(event)
  },
  addPr(pr: Parameters<typeof prs.push>[0]) {
    prs.push(pr)
  },
  /** Admit `count` people on a pass; records a shared check-in and bumps the guest. */
  admit(passId: string, count: number, opts: { method: 'scan' | 'manual'; door: string; paid?: number; amount?: number }) {
    syncShared()
    const guest = guests.find((g) => g.pass_id === passId)
    if (!guest) throw new Error('Pass not found.')
    const remaining = guest.group_size - guest.checked_in
    const admitted = Math.max(0, Math.min(count, remaining))
    const entry: CheckIn = {
      time: new Date().toISOString(),
      pass_id: guest.pass_id,
      event_id: guest.event_id,
      pr_code: guest.pr_code,
      name: guest.name,
      admitted,
      door: opts.door,
      method: opts.method,
      paid: opts.paid,
      amount: opts.amount,
    }
    const live = readJson<CheckIn[]>(LIVE_KEY, [])
    live.push(entry)
    writeJson(LIVE_KEY, live)
    channel?.postMessage('checkin')
    syncShared()
    return { guest, admitted, remaining: guest.group_size - guest.checked_in }
  },
}

export type Store = typeof store
