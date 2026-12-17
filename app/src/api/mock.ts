// Mock implementations of the n8n endpoints, running entirely in the browser.
// Guest flow (Phase 1) + door app (Phase 2).

import { normalizePrCode, prCodeError, suggestPrCode } from '@/lib/prCode'
import type { GuestlistApi } from './index'
import type {
  AdminEventRow,
  AdminGuestRow,
  AdminLoginResult,
  AdmitInput,
  AdmitResult,
  CheckinLookup,
  DoorGuest,
  DoorLoginResult,
  EventInput,
  Guest,
  GuestEvent,
  LiveStats,
  PR,
  PassResult,
  PrDashboard,
  PrEarningRow,
  PrGuestRow,
  PrInput,
  PrLinkRow,
  PrLoginResult,
  PrReportRow,
  BackupDump,
  PublicEvent,
  PublicEventSummary,
  RegisterInput,
  TonightResult,
  TrendsData,
} from './types'
import { store } from './store'
import { decodeToken, encodeToken, verifyTokenSignature } from '@/lib/token'
import {
  createAdminSession,
  createDoorSession,
  createPrSession,
  readAdminSession,
  readDoorSession,
  readPrSession,
} from '@/lib/session'
import { groupSize } from './mock-data'

/** Mock-only mirror of the gl_admin_login_throttle row. */
const adminThrottle = { fails: 0, lockouts: 0, lockedUntil: 0 }
const prThrottle = { fails: 0, lockouts: 0, lockedUntil: 0 }
import { isValidStaffPassword } from '@/lib/password'

/** Simulate network latency so loading states are exercised. */
function delay<T>(value: T, ms = 450): Promise<T> {
  return new Promise((resolve) => setTimeout(() => resolve(value), ms))
}

function toPublicEvent(eventId: string): PublicEvent {
  const e = store.getEvent(eventId)
  if (!e) throw new Error('Event not found')
  const nowMs = Date.now()
  const regOpen = e.status !== 'closed' && nowMs < new Date(e.reg_close).getTime()
  const atCapacity = store.countForEvent(e.event_id) >= e.capacity
  return {
    event_id: e.event_id,
    event_name: e.event_name,
    date: e.date,
    reg_close: e.reg_close,
    entry_close: e.entry_close,
    status: e.status,
    poster_url: e.poster_url,
    description: e.description,
    venue: e.venue,
    max_group: e.max_group,
    reg_open: regOpen,
    at_capacity: atCapacity,
    club_name: store.settings.club_name,
  }
}

function toPassResult(g: Guest, eventName: string): PassResult {
  const event = store.getEvent(g.event_id)
  return {
    token: g.token,
    pass_id: g.pass_id,
    event_id: g.event_id,
    event_name: eventName,
    pr_code: g.pr_code,
    name: g.name,
    group_size: g.group_size,
    breakdown: g.breakdown,
    entry_close: event ? event.entry_close : new Date().toISOString(),
    club_name: store.settings.club_name,
    poster_url: event?.poster_url || undefined,
  }
}

function coverPaidFor(passId: string): number {
  return store.checkins.filter((c) => c.pass_id === passId).reduce((s, c) => s + (c.amount ?? 0), 0)
}

function toDoorGuest(g: Guest): DoorGuest {
  const digits = g.phone.replace(/\D/g, '')
  return {
    pass_id: g.pass_id,
    name: g.name,
    phone_last4: digits.slice(-4),
    pr_code: g.pr_code,
    group_size: g.group_size,
    breakdown: g.breakdown,
    checked_in: g.checked_in,
    status: g.status,
    cover_due: g.breakdown.stags * store.settings.stag_cover,
    cover_paid: coverPaidFor(g.pass_id),
  }
}

function requireSession(session: string): { eventId: string; door: string } {
  const s = readDoorSession(session)
  if (!s) throw new Error('Your door session has expired. Please log in again.')
  return { eventId: s.e, door: s.d }
}

function requireAdmin(session: string) {
  if (!readAdminSession(session)) throw new Error('Your admin session has expired. Please log in again.')
}

function requirePr(session: string): string {
  const s = readPrSession(session)
  if (!s) throw new Error('Your session has expired. Please log in again.')
  return s.c
}

/** Registered/arrived people counts for one PR at one event. */
function prCountsAt(prCode: string, eventId: string) {
  const mine = store.eventGuests(eventId).filter((g) => g.pr_code === prCode)
  return {
    registered: mine.reduce((s, g) => s + g.group_size, 0),
    arrived: mine.reduce((s, g) => s + g.checked_in, 0),
  }
}

function nextEventId(): string {
  const nums = store.events.map((e) => Number(e.event_id.replace(/\D/g, '')) || 0)
  return `EVT${String(Math.max(0, ...nums) + 1).padStart(3, '0')}`
}

function prCodeFrom(name: string): string {
  return suggestPrCode(name, store.prs.map((p) => p.pr_code))
}

/** Mirrors gl_check_pr_code in the database. */
function validatePrCode(raw: string, allow?: string): string {
  const code = normalizePrCode(raw)
  const err = prCodeError(code, store.prs.map((p) => p.pr_code), allow)
  if (err) throw new Error(err)
  return code
}

/** Arrivals grouped into 15-minute buckets, as HH:MM labels. */
function arrivalsBuckets(eventId: string) {
  const ci = store.eventCheckins(eventId)
  const byBucket = new Map<number, number>()
  for (const c of ci) {
    const t = new Date(c.time).getTime()
    const bucket = Math.floor(t / (15 * 60 * 1000))
    byBucket.set(bucket, (byBucket.get(bucket) ?? 0) + c.admitted)
  }
  return [...byBucket.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([bucket, count]) => ({
      label: new Date(bucket * 15 * 60 * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      count,
    }))
}

export const mockApi: GuestlistApi = {
  // ---- Guest ----
  async publicEvents(): Promise<PublicEventSummary[]> {
    const now = Date.now()
    return delay(
      store.events
        .filter((e) => e.status === 'open' && now < new Date(e.entry_close).getTime())
        .sort((a, b) => a.date.localeCompare(b.date))
        .map((e) => ({
          event_id: e.event_id,
          event_name: e.event_name,
          date: e.date,
          venue: e.venue,
          poster_url: e.poster_url,
          reg_open: e.status === 'open' && now < new Date(e.reg_close).getTime(),
        })),
    )
  },

  async getEvent(eventId: string): Promise<PublicEvent> {
    return delay(toPublicEvent(eventId))
  },

  async register(input: RegisterInput): Promise<PassResult> {
    // Same checks the server makes, so the demo rejects what production would.
    if (input.consent !== true) {
      throw new Error('We need your consent to add you to the guestlist.')
    }
    const cleanName = input.name.replace(/\s+/g, ' ').trim()
    if (cleanName.length < 2) throw new Error('Please enter your full name.')
    if (cleanName.length > 80) throw new Error('That name is too long.')
    // \p{L} matches a letter in any script, so Tamil, Bengali and Arabic names
    // pass while a name of only punctuation or digits does not.
    if (!/\p{L}/u.test(cleanName)) {
      throw new Error('Please enter your name in letters.')
    }
    if (/[<>]/.test(cleanName)) {
      throw new Error('A name cannot contain < or >.')
    }
    const digits = input.phone.replace(/\D/g, '')
    if (digits.length < 10 || digits.length > 15) {
      throw new Error('Please enter a valid mobile number.')
    }

    const event = store.getEvent(input.event)
    if (!event) throw new Error('This event does not exist.')

    // A walk-in with no invite link is attributed here, in the same round-robin
    // the server uses. This used to run in the browser via nextPrLink, which
    // meant handing out a PR's code, and a code is that PR's login credential.
    let prCode = input.pr
    if (!prCode || prCode === 'DIRECT') {
      const codes = store.prs
        .filter((p) => p.active)
        .map((p) => p.pr_code)
        .sort()
      if (codes.length > 0) {
        const next = (store.prRotation.get(input.event) ?? 0) + 1
        store.prRotation.set(input.event, next)
        prCode = codes[(next - 1) % codes.length]
        store.landingLeads.set(prCode, (store.landingLeads.get(prCode) ?? 0) + 1)
      } else {
        prCode = 'DIRECT'
      }
    }

    const pr = store.getPr(prCode)
    // 'DIRECT' (no active PR to attribute to) is allowed; an unknown code is not.
    if (!pr && prCode !== 'DIRECT') {
      throw new Error('This invite link is invalid. Ask your PR for a new one.')
    }

    if (event.status === 'closed' || Date.now() >= new Date(event.reg_close).getTime()) {
      throw new Error('Registration for this event has closed.')
    }

    const size = groupSize(input.breakdown)
    if (size < 1) throw new Error('Please add at least one person to your group.')
    if (size > event.max_group) {
      throw new Error(`Groups are limited to ${event.max_group} people for this event.`)
    }

    const existing = store.findByPhone(input.event, input.phone)
    if (existing) return delay(toPassResult(existing, event.event_name))

    const firstName = input.name.trim().split(/\s+/)[0]
    const seq = store.guests.filter((g) => g.event_id === event.event_id).length + 1
    const pass_id = `${event.event_id}-${String(seq).padStart(3, '0')}`
    const token = encodeToken({
      p: pass_id,
      e: event.event_id,
      r: pr?.pr_code ?? 'DIRECT',
      g: size,
      n: firstName,
      x: Math.floor(new Date(event.entry_close).getTime() / 1000),
      b: input.breakdown,
    })

    const guest: Guest = {
      pass_id,
      event_id: event.event_id,
      pr_code: pr?.pr_code ?? 'DIRECT',
      name: input.name.trim(),
      phone: input.phone.trim(),
      group_size: size,
      breakdown: input.breakdown,
      token,
      checked_in: 0,
      status: 'registered',
      created_at: new Date().toISOString(),
      last_checkin_at: null,
    }
    store.addGuest(guest)
    return delay(toPassResult(guest, event.event_name))
  },

  async getPass(token: string): Promise<PassResult> {
    if (!verifyTokenSignature(token)) throw new Error('This pass link is broken.')
    const payload = decodeToken(token)
    const event = store.getEvent(payload.e)
    return delay({
      token,
      pass_id: payload.p,
      event_id: payload.e,
      event_name: event?.event_name ?? payload.e,
      pr_code: payload.r,
      name: payload.n,
      group_size: payload.g,
      breakdown: payload.b,
      entry_close: new Date(payload.x * 1000).toISOString(),
      club_name: store.settings.club_name,
      poster_url: event?.poster_url || undefined,
    })
  },

  // ---- Door ----
  async doorLogin(eventId: string, password: string, door = 'Main'): Promise<DoorLoginResult> {
    const event = store.getEvent(eventId)
    if (!event) throw new Error('We could not find that event.')

    const key = `${eventId}|${door}`
    const nowMs = Date.now()
    const locked = store.doorStaffThrottle.get(key)
    if (locked?.lockedUntil && locked.lockedUntil > nowMs) {
      const wait = Math.ceil((locked.lockedUntil - nowMs) / 1000)
      throw new Error(`Too many attempts. Try again in ${wait} seconds.`)
    }

    const staff = store.getDoorStaffPassword()
    if (!staff) throw new Error('Door password is not set. Ask an admin to set it.')

    if (password !== staff) {
      const cur = store.doorStaffThrottle.get(key) ?? { fails: 0, lockouts: 0, lockedUntil: 0 }
      cur.fails += 1
      if (cur.fails >= 5) {
        const lockSecs = Math.min(60 * 2 ** cur.lockouts, 900)
        cur.lockouts += 1
        cur.fails = 0
        cur.lockedUntil = nowMs + lockSecs * 1000
      }
      store.doorStaffThrottle.set(key, cur)
      throw new Error('Incorrect staff password.')
    }

    store.doorStaffThrottle.delete(key)
    return delay({
      token: createDoorSession(eventId, door),
      event_id: event.event_id,
      event_name: event.event_name,
      door,
      club_name: store.settings.club_name,
    })
  },

  async checkinLookup(token: string, session: string): Promise<CheckinLookup> {
    const { eventId } = requireSession(session)

    if (!token || !verifyTokenSignature(token)) {
      return delay({ outcome: 'invalid', message: 'Fake or tampered pass. Do not admit.' }, 200)
    }
    let payload
    try {
      payload = decodeToken(token)
    } catch {
      return delay({ outcome: 'invalid', message: 'Unreadable pass. Do not admit.' }, 200)
    }
    if (payload.e !== eventId) {
      return delay({ outcome: 'wrong_event', message: 'This pass is for a different event.' }, 200)
    }
    if (Date.now() > payload.x * 1000) {
      return delay({ outcome: 'expired', message: 'This pass has expired (past entry cutoff).' }, 200)
    }
    let guest = store.getGuestByPassId(payload.p)
    if (!guest) {
      // Mock mode has no shared backend: a registration lives in the localStorage of
      // the device that made it. A pass issued on a guest's phone is therefore unknown
      // to the door's own browser, and this used to read as "Pass not on the guestlist"
      // for a perfectly good pass. The token is signed, was verified above, and carries
      // the whole party, so adopt it here instead. A forged or tampered pass fails
      // verifyTokenSignature and never reaches this line.
      guest = {
        pass_id: payload.p,
        event_id: payload.e,
        pr_code: payload.r,
        name: payload.n,
        phone: '',
        group_size: payload.g,
        breakdown: payload.b,
        token,
        checked_in: 0,
        status: 'registered',
        created_at: new Date().toISOString(),
        last_checkin_at: null,
      }
      store.addGuest(guest)
    }
    const remaining = guest.group_size - guest.checked_in
    if (remaining <= 0) {
      return delay(
        { outcome: 'already_in', message: 'Whole group already checked in.', guest: toDoorGuest(guest), remaining: 0 },
        200,
      )
    }
    return delay({ outcome: 'ok', message: 'On the list.', guest: toDoorGuest(guest), remaining }, 200)
  },

  async admit(input: AdmitInput): Promise<AdmitResult> {
    const { door } = requireSession(input.session)
    const res = store.admit(input.pass_id, input.count, {
      method: input.method,
      door,
      paid: input.paid,
      amount: input.amount,
    })
    return delay({ guest: toDoorGuest(res.guest), admitted: res.admitted, remaining: res.remaining }, 150)
  },

  async doorSearch(query: string, session: string): Promise<DoorGuest[]> {
    const { eventId } = requireSession(session)
    return delay(store.searchGuests(eventId, query).map(toDoorGuest), 250)
  },

  async doorTonight(session: string): Promise<TonightResult> {
    const { eventId } = requireSession(session)
    const event = store.getEvent(eventId)
    return delay(
      {
        event_name: event?.event_name ?? eventId,
        inside: store.insideCount(eventId),
        capacity: event?.capacity ?? 0,
        recent: store.recentCheckins(eventId, 20),
      },
      150,
    )
  },

  // ---- Admin ----
  async adminLogin(password: string): Promise<AdminLoginResult> {
    // Mirrors gl_admin_login: five wrong guesses, then a lockout that doubles
    // each time, capped at 15 minutes. One bucket here, since a mock has no
    // client address to key on.
    const now = Date.now()
    if (adminThrottle.lockedUntil > now) {
      throw new Error(`Too many attempts. Try again in ${Math.ceil((adminThrottle.lockedUntil - now) / 1000)} seconds.`)
    }
    if (password.trim() !== store.getAdminPassword()) {
      adminThrottle.fails += 1
      if (adminThrottle.fails >= 5) {
        const lock = Math.min(60 * 2 ** adminThrottle.lockouts, 900)
        adminThrottle.lockouts += 1
        adminThrottle.fails = 0
        adminThrottle.lockedUntil = now + lock * 1000
        throw new Error(`Too many attempts. Try again in ${lock} seconds.`)
      }
      throw new Error('Incorrect password.')
    }
    adminThrottle.fails = 0
    adminThrottle.lockouts = 0
    adminThrottle.lockedUntil = 0
    return delay({ token: createAdminSession(), club_name: store.settings.club_name })
  },

  async adminSetDoorPassword(password: string, session: string): Promise<void> {
    requireAdmin(session)
    if (!isValidStaffPassword(password)) {
      throw new Error('Password must be at least 8 characters with an uppercase letter, a number, and a symbol.')
    }
    store.setDoorStaffPassword(password)
    await delay(undefined, 150)
  },

  async adminSetAdminPassword(current: string, password: string, session: string): Promise<number> {
    requireAdmin(session)
    // Same order the RPC uses: who you are, then the policy, then reuse.
    if (current !== store.getAdminPassword()) throw new Error('Incorrect password.')
    if (!isValidStaffPassword(password)) {
      throw new Error('Password must be at least 8 characters with an uppercase letter, a number, and a symbol.')
    }
    if (password === store.getAdminPassword()) {
      throw new Error('That is already your password. Choose a different one.')
    }
    store.setAdminPassword(password)
    return delay(0, 150)
  },

  async adminEvents(session: string): Promise<AdminEventRow[]> {
    requireAdmin(session)
    return delay(
      store.events.map((e) => ({
        ...e,
        registered: store.countForEvent(e.event_id),
        inside: store.insideCount(e.event_id),
      })),
    )
  },

  async adminCreateEvent(input: EventInput, session: string): Promise<GuestEvent> {
    requireAdmin(session)
    const event: GuestEvent = {
      event_id: nextEventId(),
      event_name: input.event_name,
      venue: input.venue,
      date: input.date,
      reg_close: input.reg_close,
      entry_close: input.entry_close,
      door_pin: '',
      status: 'open',
      capacity: input.capacity,
      poster_url: input.poster_url ?? '',
      description: input.description,
      max_group: input.max_group,
    }
    store.addEvent(event)
    return delay(event)
  },

  async adminUpdateEvent(eventId: string, input: EventInput, session: string): Promise<GuestEvent> {
    requireAdmin(session)
    const e = store.getEvent(eventId)
    if (!e) throw new Error('Event not found.')
    Object.assign(e, {
      event_name: input.event_name,
      venue: input.venue,
      date: input.date,
      reg_close: input.reg_close,
      entry_close: input.entry_close,
      door_pin: '',
      capacity: input.capacity,
      description: input.description,
      max_group: input.max_group,
      poster_url: input.poster_url ?? e.poster_url,
    })
    return delay(e)
  },

  async adminCloseEvent(eventId: string, session: string): Promise<GuestEvent> {
    requireAdmin(session)
    const e = store.getEvent(eventId)
    if (!e) throw new Error('Event not found.')
    e.status = 'closed'
    return delay(e)
  },

  async adminDeleteEvent(eventId: string, session: string): Promise<void> {
    requireAdmin(session)
    // Same guard the database enforces: history is not deletable by accident.
    const taken = store.eventGuests(eventId).length
    if (taken > 0)
      throw new Error(
        `This night has ${taken} registration(s). Close it instead of deleting, so the guestlist and payouts stay intact.`,
      )
    const i = store.events.findIndex((e) => e.event_id === eventId)
    if (i < 0) throw new Error('That night no longer exists.')
    store.events.splice(i, 1)
    return delay(undefined)
  },

  async adminPrs(session: string): Promise<PR[]> {
    requireAdmin(session)
    return delay(store.prs.map((p) => ({ ...p, landing_leads: store.landingLeads.get(p.pr_code) ?? 0 })))
  },

  async adminCreatePr(input: PrInput, session: string): Promise<PR> {
    requireAdmin(session)
    const pr: PR = {
      pr_code: input.pr_code?.trim() ? validatePrCode(input.pr_code) : prCodeFrom(input.pr_name),
      pr_name: input.pr_name,
      phone: input.phone,
      active: input.active,
      email: input.email,
      payout_per_head: input.payout_per_head,
    }
    store.addPr(pr)
    return delay(pr)
  },

  async adminDeletePr(prCode: string, session: string): Promise<void> {
    requireAdmin(session)
    const held = store.guests.filter((g) => g.pr_code === prCode).length
    if (held > 0)
      throw new Error(
        `This PR has ${held} guest(s) on a list. Switch them to inactive instead, so their guests and payout history stay intact.`,
      )
    const i = store.prs.findIndex((p) => p.pr_code === prCode)
    if (i < 0) throw new Error('That PR no longer exists.')
    store.prs.splice(i, 1)
    return delay(undefined)
  },

  async adminUpdatePr(prCode: string, input: PrInput, session: string): Promise<PR> {
    requireAdmin(session)
    const pr = store.getPr(prCode)
    if (!pr) throw new Error('PR not found.')
    // A new code has to move with every row that stores one, the same tables
    // the database function renames.
    if (input.pr_code?.trim() && normalizePrCode(input.pr_code) !== prCode) {
      const next = validatePrCode(input.pr_code, prCode)
      for (const g of store.guests) if (g.pr_code === prCode) g.pr_code = next
      for (const c of store.checkins) if (c.pr_code === prCode) c.pr_code = next
      const leads = store.landingLeads.get(prCode)
      if (leads != null) {
        store.landingLeads.delete(prCode)
        store.landingLeads.set(next, leads)
      }
      pr.pr_code = next
      prCode = next
    }
    Object.assign(pr, {
      pr_name: input.pr_name,
      phone: input.phone,
      active: input.active,
      email: input.email,
      payout_per_head: input.payout_per_head,
    })
    return delay(pr)
  },

  async adminGuests(eventId: string, session: string): Promise<AdminGuestRow[]> {
    requireAdmin(session)
    return delay(
      store.eventGuests(eventId).map((g) => ({
        pass_id: g.pass_id,
        name: g.name,
        phone: g.phone,
        pr_code: g.pr_code,
        group_size: g.group_size,
        breakdown: g.breakdown,
        checked_in: g.checked_in,
        status: g.status,
        created_at: g.created_at,
        cover_paid: coverPaidFor(g.pass_id),
      })),
    )
  },

  async adminLive(eventId: string, session: string): Promise<LiveStats> {
    requireAdmin(session)
    const event = store.getEvent(eventId)
    const guests = store.eventGuests(eventId)
    const byPr = new Map<string, { registered: number; arrived: number }>()
    for (const g of guests) {
      const cur = byPr.get(g.pr_code) ?? { registered: 0, arrived: 0 }
      cur.registered += g.group_size
      cur.arrived += g.checked_in
      byPr.set(g.pr_code, cur)
    }
    return delay(
      {
        event_name: event?.event_name ?? eventId,
        inside: store.insideCount(eventId),
        capacity: event?.capacity ?? 0,
        registered: store.countForEvent(eventId),
        arrivals: arrivalsBuckets(eventId),
        per_pr: [...byPr.entries()]
          .map(([pr_code, v]) => ({
            pr_code,
            pr_name: store.getPr(pr_code)?.pr_name ?? pr_code,
            registered: v.registered,
            arrived: v.arrived,
          }))
          .sort((a, b) => b.arrived - a.arrived),
        recent: store.recentCheckins(eventId, 12),
      },
      150,
    )
  },

  async adminBackup(session: string): Promise<BackupDump> {
    requireAdmin(session)
    const rows = (list: unknown[]) => list as Record<string, unknown>[]
    return delay({
      taken_at: new Date().toISOString(),
      events: rows(store.events),
      prs: rows(store.prs),
      // Mock mode has no per-night roster; only the Supabase backend does.
      event_prs: [],
      guests: rows(store.guests),
      checkins: rows(store.checkins),
    })
  },

  async adminPrReport(eventId: string, session: string): Promise<PrReportRow[]> {
    requireAdmin(session)
    const guests = store.eventGuests(eventId)
    const checkins = store.eventCheckins(eventId)
    const codes = [...new Set(guests.map((g) => g.pr_code))]
    return delay(
      codes
        .map((code) => {
          const mine = guests.filter((g) => g.pr_code === code)
          const registered = mine.reduce((s, g) => s + g.group_size, 0)
          const arrived = mine.reduce((s, g) => s + g.checked_in, 0)
          const rate = store.getPr(code)?.payout_per_head ?? store.settings.payout_per_head
          const cover = checkins.filter((c) => c.pr_code === code).reduce((s, c) => s + (c.amount ?? 0), 0)
          return {
            pr_code: code,
            pr_name: store.getPr(code)?.pr_name ?? code,
            passes: mine.length,
            registered,
            arrived,
            show_up_rate: registered ? arrived / registered : 0,
            payout_per_head: rate,
            payout: arrived * rate,
            cover_collected: cover,
          }
        })
        .sort((a, b) => b.payout - a.payout),
    )
  },

  async adminTrends(session: string): Promise<TrendsData> {
    requireAdmin(session)
    const allGuests = store.events.flatMap((e) => store.eventGuests(e.event_id))
    const allCheckins = store.events.flatMap((e) => store.eventCheckins(e.event_id))
    const byPr = new Map<string, { registered: number; arrived: number }>()
    for (const g of allGuests) {
      const cur = byPr.get(g.pr_code) ?? { registered: 0, arrived: 0 }
      cur.registered += g.group_size
      cur.arrived += g.checked_in
      byPr.set(g.pr_code, cur)
    }
    // arrivals by hour across all check-ins
    const byHour = new Map<number, number>()
    for (const c of allCheckins) {
      const h = new Date(c.time).getHours()
      byHour.set(h, (byHour.get(h) ?? 0) + c.admitted)
    }
    // repeat guests: phones appearing for more than one event
    const phoneEvents = new Map<string, Set<string>>()
    for (const g of allGuests) {
      const key = g.phone.replace(/\D/g, '')
      const set = phoneEvents.get(key) ?? new Set<string>()
      set.add(g.event_id)
      phoneEvents.set(key, set)
    }
    const repeat = [...phoneEvents.values()].filter((s) => s.size > 1).length
    const main = store.events[0]
    return delay(
      {
        per_pr: [...byPr.entries()]
          .map(([pr_code, v]) => ({
            pr_code,
            pr_name: store.getPr(pr_code)?.pr_name ?? pr_code,
            registered: v.registered,
            arrived: v.arrived,
            show_up_rate: v.registered ? v.arrived / v.registered : 0,
          }))
          .sort((a, b) => b.arrived - a.arrived),
        by_hour: [...byHour.entries()]
          .sort((a, b) => a[0] - b[0])
          .map(([h, count]) => ({ label: `${String(h).padStart(2, '0')}:00`, count })),
        capacity_used: main ? store.insideCount(main.event_id) / main.capacity : 0,
        repeat_guests: repeat,
        fill_label: 'Lists fill fastest in the last 3 hours before the cutoff',
      },
      150,
    )
  },

  // ---- PR portal ----
  async prLogin(code: string): Promise<PrLoginResult> {
    // Mirrors the server throttle so the demo behaves like production.
    if (prThrottle.lockedUntil > Date.now()) {
      const wait = Math.ceil((prThrottle.lockedUntil - Date.now()) / 1000)
      throw new Error(`Too many attempts. Try again in ${wait} seconds.`)
    }

    const pr = store.getPr(code.trim().toUpperCase())
    if (!pr || !pr.active) {
      prThrottle.fails += 1
      if (prThrottle.fails >= 5) {
        const wait = Math.min(60 * 2 ** prThrottle.lockouts, 900)
        prThrottle.fails = 0
        prThrottle.lockouts += 1
        prThrottle.lockedUntil = Date.now() + wait * 1000
        throw new Error(`Too many attempts. Try again in ${wait} seconds.`)
      }
      // One message for unknown and inactive alike, so the response does not
      // confirm which codes exist.
      throw new Error('That PR code wasn’t found.')
    }

    prThrottle.fails = 0
    prThrottle.lockouts = 0
    prThrottle.lockedUntil = 0
    return delay({ token: createPrSession(pr.pr_code), pr_code: pr.pr_code, pr_name: pr.pr_name, club_name: store.settings.club_name })
  },

  async prDashboard(session: string): Promise<PrDashboard> {
    const code = requirePr(session)
    const pr = store.getPr(code)
    const links: PrLinkRow[] = store.events.map((e) => {
      const c = prCountsAt(code, e.event_id)
      return {
        event_id: e.event_id,
        event_name: e.event_name,
        venue: e.venue,
        date: e.date,
        status: e.status,
        registered: c.registered,
        arrived: c.arrived,
      }
    })
    return delay({
      pr_name: pr?.pr_name ?? code,
      total_registered: links.reduce((s, l) => s + l.registered, 0),
      total_arrived: links.reduce((s, l) => s + l.arrived, 0),
      total_payout: store.events.reduce((s, e) => {
        const rate = pr?.payout_per_head ?? store.settings.payout_per_head
        return s + prCountsAt(code, e.event_id).arrived * rate
      }, 0),
      links,
    })
  },

  async prGuests(eventId: string, session: string): Promise<PrGuestRow[]> {
    const code = requirePr(session)
    return delay(
      store
        .eventGuests(eventId)
        .filter((g) => g.pr_code === code)
        .map((g) => ({
          name: g.name,
          phone_last4: g.phone.replace(/\D/g, '').slice(-4),
          group_size: g.group_size,
          breakdown: g.breakdown,
          checked_in: g.checked_in,
          status: g.status,
          created_at: g.created_at,
        })),
    )
  },

  async prEarnings(session: string): Promise<PrEarningRow[]> {
    const code = requirePr(session)
    const rate = store.getPr(code)?.payout_per_head ?? store.settings.payout_per_head
    return delay(
      store.events.map((e) => {
        const c = prCountsAt(code, e.event_id)
        return {
          event_id: e.event_id,
          event_name: e.event_name,
          date: e.date,
          registered: c.registered,
          arrived: c.arrived,
          payout_per_head: rate,
          payout: c.arrived * rate,
        }
      }),
    )
  },
}
