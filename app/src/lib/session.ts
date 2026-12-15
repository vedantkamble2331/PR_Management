// Door/admin session tokens. Same shape as pass tokens (base64url payload +
// signature) but signed with a different secret. In the real backend (Phase 5+)
// this is an HMAC made by n8n; here it's a deterministic mock stand-in. Sessions
// expire after 12 hours.

export interface DoorSessionPayload {
  /** eventId */ e: string
  /** door name/label */ d: string
  /** expiry unix seconds */ x: number
}

const SESSION_TTL_MS = 12 * 60 * 60 * 1000

function b64urlEncode(bytes: Uint8Array): string {
  let bin = ''
  for (const b of bytes) bin += String.fromCharCode(b)
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function b64urlDecode(part: string): Uint8Array {
  let b64 = part.replace(/-/g, '+').replace(/_/g, '/')
  while (b64.length % 4) b64 += '='
  return Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))
}

function sign(part: string): string {
  let h = 0x811c9dc5
  const salted = part + '|door-session-mock-secret'
  for (let i = 0; i < salted.length; i++) {
    h ^= salted.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  return (h >>> 0).toString(36).padStart(7, '0')
}

export function createDoorSession(eventId: string, door: string): string {
  const payload: DoorSessionPayload = {
    e: eventId,
    d: door,
    x: Math.floor((Date.now() + SESSION_TTL_MS) / 1000),
  }
  const part = b64urlEncode(new TextEncoder().encode(JSON.stringify(payload)))
  return `${part}.${sign(part)}`
}

export function readDoorSession(token: string | null): DoorSessionPayload | null {
  if (!token) return null
  const [part, sig] = token.split('.')
  if (!part || !sig || sign(part) !== sig) return null
  try {
    const payload = JSON.parse(new TextDecoder().decode(b64urlDecode(part))) as DoorSessionPayload
    if (Date.now() > payload.x * 1000) return null // expired
    return payload
  } catch {
    return null
  }
}

// ---- Admin session (same scheme, different salt) ----

export interface AdminSessionPayload {
  /** role */ role: 'admin'
  /** expiry unix seconds */ x: number
}

function signAdmin(part: string): string {
  let h = 0x811c9dc5
  const salted = part + '|admin-session-mock-secret'
  for (let i = 0; i < salted.length; i++) {
    h ^= salted.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  return (h >>> 0).toString(36).padStart(7, '0')
}

export function createAdminSession(): string {
  const payload: AdminSessionPayload = { role: 'admin', x: Math.floor((Date.now() + SESSION_TTL_MS) / 1000) }
  const part = b64urlEncode(new TextEncoder().encode(JSON.stringify(payload)))
  return `${part}.${signAdmin(part)}`
}

export function readAdminSession(token: string | null): AdminSessionPayload | null {
  if (!token) return null
  const [part, sig] = token.split('.')
  if (!part || !sig || signAdmin(part) !== sig) return null
  try {
    const payload = JSON.parse(new TextDecoder().decode(b64urlDecode(part))) as AdminSessionPayload
    if (Date.now() > payload.x * 1000) return null
    return payload
  } catch {
    return null
  }
}

// ---- PR session (scoped to one PR code) ----

export interface PrSessionPayload {
  /** role */ role: 'pr'
  /** pr_code */ c: string
  /** expiry unix seconds */ x: number
}

function signPr(part: string): string {
  let h = 0x811c9dc5
  const salted = part + '|pr-session-mock-secret'
  for (let i = 0; i < salted.length; i++) {
    h ^= salted.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  return (h >>> 0).toString(36).padStart(7, '0')
}

export function createPrSession(prCode: string): string {
  const payload: PrSessionPayload = { role: 'pr', c: prCode, x: Math.floor((Date.now() + SESSION_TTL_MS) / 1000) }
  const part = b64urlEncode(new TextEncoder().encode(JSON.stringify(payload)))
  return `${part}.${signPr(part)}`
}

export function readPrSession(token: string | null): PrSessionPayload | null {
  if (!token) return null
  const [part, sig] = token.split('.')
  if (!part || !sig || signPr(part) !== sig) return null
  try {
    const payload = JSON.parse(new TextDecoder().decode(b64urlDecode(part))) as PrSessionPayload
    if (Date.now() > payload.x * 1000) return null
    return payload
  } catch {
    return null
  }
}
