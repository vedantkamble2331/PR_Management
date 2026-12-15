// Supabase backend. Every call is a SECURITY DEFINER RPC — the browser only ever
// holds the anon/publishable key, and Row-Level Security denies all direct table
// access, so the database itself enforces who can do what. Screens are unchanged.

import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { announceSessionExpired, SESSION_EXPIRED_PREFIX } from '@/lib/sessionExpiry'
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

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_ANON_KEY

// Built lazily, on the first RPC. This module is imported unconditionally by
// api/index.ts so that the backend can be chosen at runtime, which means a
// client built at module load would run even in mock mode. createClient throws
// on an empty URL, so with no Supabase env vars set, as on a mock-mode deploy,
// that threw during import and took the whole app down to a blank page.
let client: SupabaseClient | null = null

function getClient(): SupabaseClient {
  if (client) return client
  if (!url || !key) {
    throw new Error(
      'This build is not configured for Supabase. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY, or run with VITE_API_MODE=mock.',
    )
  }
  client = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
  return client
}

async function rpc<T>(fn: string, args: Record<string, unknown>): Promise<T> {
  const { data, error } = await getClient().rpc(fn, args)
  if (error) {
    // Only the database knows whether a token is still valid. Say so once, here,
    // so the shell can clear it and show the login screen rather than leaving
    // every page on a loading state that will never resolve.
    if (error.message?.startsWith(SESSION_EXPIRED_PREFIX)) announceSessionExpired()
    throw new Error(error.message || 'Something went wrong. Please try again.')
  }
  return data as T
}

export const supabaseApi: GuestlistApi = {
  // Guest
  publicEvents: () => rpc<PublicEventSummary[]>('gl_public_events', {}),
  getEvent: (eventId) => rpc<PublicEvent>('gl_get_event', { p_event: eventId }),
  register: (input: RegisterInput) => rpc<PassResult>('gl_register', { p: input }),
  getPass: (token) => rpc<PassResult>('gl_get_pass', { p_token: token }),

  // Door
  doorLogin: async (eventId, password, door = 'Main') => {
    const data = await rpc<DoorLoginResult & { error?: string }>('gl_door_login', {
      p_event: eventId,
      p_password: password,
      p_door: door,
    })
    if (data.error) throw new Error(data.error)
    return data
  },
  checkinLookup: (token, session) => rpc<CheckinLookup>('gl_checkin_lookup', { p_pass_token: token, p_session: session }),
  admit: (input: AdmitInput) =>
    rpc<AdmitResult>('gl_admit', {
      p_session: input.session,
      p_pass_id: input.pass_id,
      p_count: input.count,
      p_method: input.method,
      p_paid: input.paid ?? null,
      p_amount: input.amount ?? null,
    }),
  doorSearch: (query, session) => rpc<DoorGuest[]>('gl_door_search', { p_session: session, p_query: query }),
  doorTonight: (session) => rpc<TonightResult>('gl_door_tonight', { p_session: session }),

  // Admin
  // Returns its failures as data rather than raising, because a raised
  // exception would roll back the login throttle's own counter. Turn it back
  // into an error here so every caller sees one shape.
  adminLogin: async (password) => {
    const data = await rpc<AdminLoginResult & { error?: string }>('gl_admin_login', {
      p_password: password,
    })
    if (data.error) throw new Error(data.error)
    return data
  },
  adminSetDoorPassword: async (password, session) => {
    await rpc('gl_admin_set_door_password', { p_session: session, p_password: password })
  },
  adminSetAdminPassword: async (current, password, session) => {
    const r = await rpc<{ signed_out: number }>('gl_admin_set_admin_password', {
      p_session: session,
      p_current: current,
      p_password: password,
    })
    return r.signed_out ?? 0
  },
  adminEvents: (session) => rpc<AdminEventRow[]>('gl_admin_events', { p_session: session }),
  adminCreateEvent: (input: EventInput, session) => rpc<GuestEvent>('gl_admin_create_event', { p_session: session, p: input }),
  adminUpdateEvent: (eventId, input: EventInput, session) => rpc<GuestEvent>('gl_admin_update_event', { p_session: session, p_event: eventId, p: input }),
  adminCloseEvent: (eventId, session) => rpc<GuestEvent>('gl_admin_close_event', { p_session: session, p_event: eventId }),
  adminDeleteEvent: (eventId, session) => rpc<void>('gl_admin_delete_event', { p_session: session, p_event: eventId }),
  adminPrs: (session) => rpc<PR[]>('gl_admin_prs', { p_session: session }),
  adminCreatePr: (input: PrInput, session) => rpc<PR>('gl_admin_create_pr', { p_session: session, p: input }),
  adminUpdatePr: (prCode, input: PrInput, session) => rpc<PR>('gl_admin_update_pr', { p_session: session, p_code: prCode, p: input }),
  adminDeletePr: (prCode, session) => rpc<void>('gl_admin_delete_pr', { p_session: session, p_code: prCode }),
  adminGuests: (eventId, session) => rpc<AdminGuestRow[]>('gl_admin_guests', { p_session: session, p_event: eventId }),
  adminLive: (eventId, session) => rpc<LiveStats>('gl_admin_live', { p_session: session, p_event: eventId }),
  adminPrReport: (eventId, session) => rpc<PrReportRow[]>('gl_admin_pr_report', { p_session: session, p_event: eventId }),
  adminBackup: (session) => rpc<BackupDump>('gl_admin_backup', { p_session: session }),
  adminTrends: (session) => rpc<TrendsData>('gl_admin_trends', { p_session: session }),

  // PR portal
  // Returns its failures as data rather than raising, because a raised
  // exception would roll back the login throttle's own counter. Turn it back
  // into an error here so every caller sees one shape.
  prLogin: async (code) => {
    const data = await rpc<PrLoginResult & { error?: string }>('gl_pr_login', { p_code: code })
    if (data.error) throw new Error(data.error)
    return data
  },
  prDashboard: (session) => rpc<PrDashboard>('gl_pr_dashboard', { p_session: session }),
  prGuests: (eventId, session) => rpc<PrGuestRow[]>('gl_pr_guests', { p_session: session, p_event: eventId }),
  prEarnings: (session) => rpc<PrEarningRow[]>('gl_pr_earnings', { p_session: session }),
}
