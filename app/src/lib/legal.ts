// Shared legal/compliance constants. The policies below are written for India's
// Digital Personal Data Protection Act, 2023 (DPDP) context, but they are
// TEMPLATES — the club must have them reviewed by a lawyer and must replace every
// [bracketed placeholder] before going live.

import { settings } from '@/api/mock-data'

export const CLUB_NAME = settings.club_name

/** Placeholders the club fills in before launch. */
export const LEGAL = {
  /** Registered legal entity that operates the club. */
  entity: '[Registered legal entity name]',
  /** Public-facing venue / brand name. */
  brand: CLUB_NAME,
  /** Postal address of the venue / registered office. */
  address: '[Street address], [City], [State] [PIN], India',
  city: '[City]',
  /** Contact e-mail for privacy requests. */
  privacyEmail: 'privacy@example.com',
  /** General support e-mail. */
  supportEmail: 'hello@example.com',
  /** DPDP grievance / data-protection officer. */
  grievanceOfficer: '[Name of Grievance Officer]',
  grievanceEmail: 'grievance@example.com',
  phone: '[+91 XXXXX XXXXX]',
  /** Date these documents take effect — update on every revision. */
  effectiveDate: '9 December 2026',
  /** Jurisdiction for disputes. */
  jurisdiction: '[City], India',
  /** How long guest data is kept after an event. */
  retention: '90 days',
} as const

export const LEGAL_LINKS = [
  { to: '/legal/privacy', label: 'Privacy Policy' },
  { to: '/legal/terms', label: 'Terms & Conditions' },
  { to: '/legal/cookies', label: 'Cookie Policy' },
] as const
