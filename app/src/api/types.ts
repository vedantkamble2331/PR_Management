// Domain model for the guestlist app. Mirrors the "Data model" table in the
// build plan, extended with the entry-type composition (couples / male stags /
// ladies) captured at registration. The same shapes will back Postgres in Phase 6.

export type EntryType = 'couple' | 'stag' | 'ladies'

/** How a single pass's group is made up. group_size === couples*2 + stags + ladies. */
export interface EntryBreakdown {
  /** Number of couples (each couple = 2 people). */
  couples: number
  /** Number of single male "stag" entries. */
  stags: number
  /** Number of single "ladies" entries. */
  ladies: number
}

export type EventStatus = 'draft' | 'open' | 'closed'

export interface GuestEvent {
  event_id: string
  event_name: string
  /** ISO date-time of the event (door open). */
  date: string
  /** ISO date-time after which registration closes. */
  reg_close: string
  /** ISO date-time after which a pass stops working at the door. */
  entry_close: string
  door_pin: string
  status: EventStatus
  capacity: number
  poster_url: string
  description: string
  /** Largest group size a single pass may register. */
  max_group: number
  /** Human venue/city line shown on the event page. */
  venue?: string
}

export interface PR {
  pr_code: string
  pr_name: string
  phone: string
  active: boolean
  email?: string
  /** Per-PR payout rate; overrides the club default when set. */
  payout_per_head?: number
  /** Visitors routed to this PR from the landing page's rotation. */
  landing_leads?: number
  /** Event ids this PR is working. PRs stay club-wide; this is the per-night roster. */
  events?: string[]
}

export type GuestStatus = 'registered' | 'arrived' | 'cancelled'

export interface Guest {
  pass_id: string
  event_id: string
  pr_code: string
  name: string
  phone: string
  group_size: number
  breakdown: EntryBreakdown
  token: string
  /** People checked in so far (0..group_size). */
  checked_in: number
  status: GuestStatus
  created_at: string
  last_checkin_at: string | null
}

export interface CheckIn {
  time: string
  pass_id: string
  event_id: string
  pr_code: string
  name: string
  /** People admitted in this check-in event. */
  admitted: number
  door: string
  method: 'scan' | 'manual'
  /** How many of the admitted people paid a cover charge. */
  paid?: number
  /** Total cover collected, in rupees. */
  amount?: number
}

export interface ClubSettings {
  club_name: string
  logo_url: string
  brand_color: string
  payout_per_head: number
  /** Cover charge a single male stag pays at the door (couples & ladies are free). */
  stag_cover: number
}

/** What the registration form sends. */
export interface RegisterInput {
  event: string
  pr: string
  name: string
  phone: string
  breakdown: EntryBreakdown
  consent: true
}

/** Decoded pass-token payload (matches the prototype's format, plus breakdown). */
export interface PassPayload {
  /** passId */ p: string
  /** eventId */ e: string
  /** prCode */ r: string
  /** groupSize */ g: number
  /** firstName */ n: string
  /** entryCloseUnixSeconds */ x: number
  /** breakdown */ b: EntryBreakdown
}

/** Public event details for the guest event page. */
export interface PublicEvent {
  event_id: string
  event_name: string
  date: string
  reg_close: string
  entry_close: string
  status: EventStatus
  poster_url: string
  description: string
  venue?: string
  max_group: number
  /** Whether registration is currently accepting new guests. */
  reg_open: boolean
  /** True once the event is at/over capacity (registration still allowed). */
  at_capacity: boolean
  club_name: string
}

/** A public, safe summary of an upcoming event for the landing page. */
export interface PublicEventSummary {
  event_id: string
  event_name: string
  date: string
  venue?: string
  poster_url: string
  reg_open: boolean
}

/** A registered pass as returned to the guest. */
export interface PassResult {
  token: string
  pass_id: string
  event_id: string
  event_name: string
  pr_code: string
  name: string
  group_size: number
  breakdown: EntryBreakdown
  entry_close: string
  club_name: string
  poster_url?: string
}

// ---- Door app ----

export interface DoorLoginResult {
  token: string
  event_id: string
  event_name: string
  door: string
  club_name: string
}

/** A pass as the door needs to see it when deciding entry. */
export interface DoorGuest {
  pass_id: string
  name: string
  phone_last4: string
  pr_code: string
  group_size: number
  breakdown: EntryBreakdown
  checked_in: number
  status: GuestStatus
  /** Total cover owed by this group = stags × stag_cover rate. */
  cover_due?: number
  /** Cover collected on this pass so far, in rupees. */
  cover_paid?: number
}

export type CheckinOutcome =
  | 'ok' // valid, people remaining to admit
  | 'already_in' // whole group already checked in
  | 'expired' // past entry_close
  | 'wrong_event' // pass is for a different event
  | 'invalid' // bad signature / unreadable / forged
  | 'not_found' // signature ok but no such pass

export interface CheckinLookup {
  outcome: CheckinOutcome
  message: string
  guest?: DoorGuest
  /** People still allowed in (group_size - checked_in). */
  remaining?: number
}

/** What the door admits for one check-in. */
export interface AdmitInput {
  pass_id: string
  session: string
  count: number
  method: 'scan' | 'manual'
  paid?: number
  amount?: number
}

export interface AdmitResult {
  guest: DoorGuest
  admitted: number
  remaining: number
}

export interface TonightResult {
  event_name: string
  inside: number
  capacity: number
  recent: CheckIn[]
}

// ---- Admin ----

export interface AdminLoginResult {
  token: string
  club_name: string
}

export interface EventInput {
  event_name: string
  venue?: string
  date: string
  reg_close: string
  entry_close: string
  capacity: number
  description: string
  max_group: number
  poster_url?: string
}

/** An event with live counts, for the admin events list. */
export interface AdminEventRow extends GuestEvent {
  registered: number // people registered
  inside: number // people currently checked in
}

export interface PrInput {
  /** Omit to let the server pick "name + number"; set it to choose or change
   *  the code. Changing it renames the PR everywhere its code is stored. */
  pr_code?: string
  pr_name: string
  phone: string
  email?: string
  payout_per_head?: number
  active: boolean
}

export interface LivePoint {
  label: string
  count: number
}

export interface PrLive {
  pr_code: string
  pr_name: string
  registered: number
  arrived: number
}

export interface LiveStats {
  event_name: string
  inside: number
  capacity: number
  registered: number
  arrivals: LivePoint[]
  per_pr: PrLive[]
  recent: CheckIn[]
}

export interface AdminGuestRow {
  pass_id: string
  name: string
  phone: string
  pr_code: string
  group_size: number
  breakdown: EntryBreakdown
  checked_in: number
  status: GuestStatus
  created_at: string
  /** Cover collected on this pass at the door, in rupees. */
  cover_paid: number
}

export interface PrReportRow {
  pr_code: string
  pr_name: string
  passes: number
  registered: number
  arrived: number
  show_up_rate: number // 0..1
  payout_per_head: number
  payout: number
  cover_collected: number
}

export interface TrendsData {
  per_pr: { pr_code: string; pr_name: string; registered: number; arrived: number; show_up_rate: number }[]
  by_hour: LivePoint[]
  capacity_used: number
  repeat_guests: number
  fill_label: string
}

// ---- PR portal ----

export interface PrLoginResult {
  token: string
  pr_code: string
  pr_name: string
  club_name: string
}

export interface PrLinkRow {
  event_id: string
  event_name: string
  venue?: string
  date: string
  status: EventStatus
  registered: number
  arrived: number
}

export interface PrGuestRow {
  name: string
  phone_last4: string
  group_size: number
  breakdown: EntryBreakdown
  checked_in: number
  status: GuestStatus
  created_at: string
}

export interface PrEarningRow {
  event_id: string
  event_name: string
  date: string
  registered: number
  arrived: number
  payout_per_head: number
  payout: number
}

export interface PrDashboard {
  pr_name: string
  total_registered: number
  total_arrived: number
  total_payout: number
  links: PrLinkRow[]
}

/**
 * Every row the guestlist owns, for an admin backup download. Rows stay
 * untyped on purpose: a backup must survive columns the app does not model
 * yet, so it copies whatever the table holds rather than a mapped shape.
 * Excludes settings, which holds the password hashes.
 */
export interface BackupDump {
  taken_at: string
  events: Record<string, unknown>[]
  prs: Record<string, unknown>[]
  event_prs: Record<string, unknown>[]
  guests: Record<string, unknown>[]
  checkins: Record<string, unknown>[]
}

/** Standard API envelope used by every endpoint. */
export type ApiResult<T> = { ok: true; data: T } | { ok: false; error: string }
