// The one API layer the whole app talks to. VITE_API_MODE picks the backend:
//   'mock' (default) — fake data in the browser, used in Phases 0-4
//   'n8n'            — real HTTP calls, switched on in Phase 5
// Screens import from here and never know which one is running.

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
import { mockApi } from './mock'
import { n8nApi } from './n8n'
import { supabaseApi } from './supabase'

export interface GuestlistApi {
  // Guest
  publicEvents(): Promise<PublicEventSummary[]>
  getEvent(eventId: string): Promise<PublicEvent>
  register(input: RegisterInput): Promise<PassResult>
  getPass(token: string): Promise<PassResult>
  /** Landing page: hands out the next PR link in a global round-robin. */
  nextPrLink(eventId: string): Promise<{ pr_code: string }>

  // Door
  doorLogin(eventId: string, password: string, door?: string): Promise<DoorLoginResult>
  checkinLookup(token: string, session: string): Promise<CheckinLookup>
  admit(input: AdmitInput): Promise<AdmitResult>
  doorSearch(query: string, session: string): Promise<DoorGuest[]>
  doorTonight(session: string): Promise<TonightResult>

  // Admin
  adminLogin(password: string): Promise<AdminLoginResult>
  adminSetDoorPassword(password: string, session: string): Promise<void>
  /** Change the admin's own password. `current` re-authenticates the caller, so
   *  an open admin tab alone cannot lock the owner out. Signs out every other
   *  admin session and returns how many were ended. */
  adminSetAdminPassword(current: string, password: string, session: string): Promise<number>
  adminEvents(session: string): Promise<AdminEventRow[]>
  adminCreateEvent(input: EventInput, session: string): Promise<GuestEvent>
  adminUpdateEvent(eventId: string, input: EventInput, session: string): Promise<GuestEvent>
  adminCloseEvent(eventId: string, session: string): Promise<GuestEvent>
  /** Refused by the server while the night has registrations. */
  adminDeleteEvent(eventId: string, session: string): Promise<void>
  adminPrs(session: string): Promise<PR[]>
  adminCreatePr(input: PrInput, session: string): Promise<PR>
  adminUpdatePr(prCode: string, input: PrInput, session: string): Promise<PR>
  /** Refused by the server while the PR has guests on a list. */
  adminDeletePr(prCode: string, session: string): Promise<void>
  adminGuests(eventId: string, session: string): Promise<AdminGuestRow[]>
  adminLive(eventId: string, session: string): Promise<LiveStats>
  adminPrReport(eventId: string, session: string): Promise<PrReportRow[]>
  adminTrends(session: string): Promise<TrendsData>
  /** Full data dump for a backup download. Contains pass tokens. */
  adminBackup(session: string): Promise<BackupDump>

  // PR portal
  prLogin(code: string): Promise<PrLoginResult>
  prDashboard(session: string): Promise<PrDashboard>
  prGuests(eventId: string, session: string): Promise<PrGuestRow[]>
  prEarnings(session: string): Promise<PrEarningRow[]>
}

const mode = import.meta.env.VITE_API_MODE ?? 'mock'

export const api: GuestlistApi =
  mode === 'supabase' ? supabaseApi : mode === 'n8n' ? n8nApi : mockApi
export const API_MODE = mode

export type { PassResult, PublicEvent, RegisterInput }
