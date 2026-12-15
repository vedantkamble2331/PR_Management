// Real n8n implementation. Wired up in Phase 5 — the screens never change, only
// this file starts making HTTP calls instead of the mock. Kept as thin stubs now
// so the app compiles and the contract is visible.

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
  GuestEvent,
  LiveStats,
  PR,
  PassResult,
  PrDashboard,
  PrEarningRow,
  PrGuestRow,
  PrInput,
  PrLoginResult,
  PrReportRow,
  BackupDump,
  PublicEvent,
  PublicEventSummary,
  RegisterInput,
  TonightResult,
  TrendsData,
} from './types'

const BASE = import.meta.env.VITE_N8N_BASE ?? 'http://localhost:5555/webhook'

async function call<T>(path: string, init?: RequestInit, session?: string): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(session ? { Authorization: `Bearer ${session}` } : {}),
    },
    ...init,
  })
  const body = (await res.json()) as { ok: boolean; data?: T; error?: string }
  if (!body.ok) throw new Error(body.error || 'Something went wrong. Please try again.')
  return body.data as T
}

const q = (o: Record<string, string>) => new URLSearchParams(o).toString()

export const n8nApi: GuestlistApi = {
  publicEvents: () => call<PublicEventSummary[]>('/gl-public-events'),
  getEvent: (eventId) => call<PublicEvent>(`/gl-event?${q({ event: eventId })}`),
  register: (input: RegisterInput) => call<PassResult>('/gl-register', { method: 'POST', body: JSON.stringify(input) }),
  getPass: (token) => call<PassResult>(`/gl-pass?${q({ token })}`),

  nextPrLink: (eventId) =>
    call<{ pr_code: string }>('/gl-next-pr-link', { method: 'POST', body: JSON.stringify({ event: eventId }) }),

  doorLogin: (eventId, password, door = 'Main') =>
    call<DoorLoginResult>('/gl-door-login', { method: 'POST', body: JSON.stringify({ event: eventId, password, door }) }),
  checkinLookup: (token, session) =>
    call<CheckinLookup>('/gl-checkin', { method: 'POST', body: JSON.stringify({ token, dry_run: true }) }, session),
  admit: (input: AdmitInput) => {
    const { session, ...body } = input
    return call<AdmitResult>('/gl-checkin', { method: 'POST', body: JSON.stringify(body) }, session)
  },
  doorSearch: (query, session) => call<DoorGuest[]>(`/gl-door-search?${q({ q: query })}`, undefined, session),
  doorTonight: (session) => call<TonightResult>('/gl-door-tonight', undefined, session),

  adminLogin: (password) => call<AdminLoginResult>('/gl-admin-login', { method: 'POST', body: JSON.stringify({ password }) }),
  adminSetDoorPassword: (password, session) =>
    call<void>('/gl-admin-door-password', { method: 'POST', body: JSON.stringify({ password }) }, session),
  adminSetAdminPassword: (current, password, session) =>
    call<number>(
      '/gl-admin-admin-password',
      { method: 'POST', body: JSON.stringify({ current, password }) },
      session,
    ),
  adminEvents: (session) => call<AdminEventRow[]>('/gl-admin-events', undefined, session),
  adminCreateEvent: (input: EventInput, session) =>
    call<GuestEvent>('/gl-admin-events', { method: 'POST', body: JSON.stringify({ action: 'create', ...input }) }, session),
  adminUpdateEvent: (eventId, input: EventInput, session) =>
    call<GuestEvent>('/gl-admin-events', { method: 'POST', body: JSON.stringify({ action: 'update', event_id: eventId, ...input }) }, session),
  adminCloseEvent: (eventId, session) =>
    call<GuestEvent>('/gl-admin-events', { method: 'POST', body: JSON.stringify({ action: 'close', event_id: eventId }) }, session),
  adminDeleteEvent: (eventId, session) =>
    call<void>('/gl-admin-events', { method: 'POST', body: JSON.stringify({ action: 'delete', event_id: eventId }) }, session),
  adminPrs: (session) => call<PR[]>('/gl-admin-prs', undefined, session),
  adminCreatePr: (input: PrInput, session) =>
    call<PR>('/gl-admin-prs', { method: 'POST', body: JSON.stringify({ action: 'create', ...input }) }, session),
  adminUpdatePr: (prCode, input: PrInput, session) =>
    call<PR>('/gl-admin-prs', { method: 'POST', body: JSON.stringify({ action: 'update', pr_code: prCode, ...input }) }, session),
  adminDeletePr: (prCode, session) =>
    call<void>('/gl-admin-prs', { method: 'POST', body: JSON.stringify({ action: 'delete', pr_code: prCode }) }, session),
  adminGuests: (eventId, session) => call<AdminGuestRow[]>(`/gl-admin-guests?${q({ event: eventId })}`, undefined, session),
  adminLive: (eventId, session) => call<LiveStats>(`/gl-admin-live?${q({ event: eventId })}`, undefined, session),
  adminPrReport: (eventId, session) => call<PrReportRow[]>(`/gl-admin-live?${q({ event: eventId, report: 'pr' })}`, undefined, session),
  adminBackup: (session) => call<BackupDump>('/gl-admin-backup', undefined, session),
  adminTrends: (session) => call<TrendsData>('/gl-admin-live?report=trends', undefined, session),

  prLogin: (code) => call<PrLoginResult>('/gl-pr-login', { method: 'POST', body: JSON.stringify({ code }) }),
  prDashboard: (session) => call<PrDashboard>('/gl-pr-dashboard', undefined, session),
  prGuests: (eventId, session) => call<PrGuestRow[]>(`/gl-pr-guests?${q({ event: eventId })}`, undefined, session),
  prEarnings: (session) => call<PrEarningRow[]>('/gl-pr-earnings', undefined, session),
}
