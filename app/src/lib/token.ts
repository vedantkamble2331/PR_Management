// Pass-token encode/decode. The wire format matches the prototype:
//   token = "<base64url(payload JSON)>.<signature>"
// In the real backend (Phase 5+) the signature is an HMAC produced by n8n with a
// server-only secret. In mock mode we produce a deterministic non-secret stand-in
// so the end-to-end flow (register -> pass -> scan) works entirely in the browser.

import type { PassPayload } from '@/api/types'

function base64urlEncode(bytes: Uint8Array): string {
  let bin = ''
  for (const b of bytes) bin += String.fromCharCode(b)
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function base64urlDecode(part: string): Uint8Array {
  let b64 = part.replace(/-/g, '+').replace(/_/g, '/')
  while (b64.length % 4) b64 += '='
  return Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))
}

/** Small, fast, non-cryptographic hash — only a placeholder for the real HMAC. */
function mockSignature(payloadPart: string): string {
  let h = 0x811c9dc5
  for (let i = 0; i < payloadPart.length; i++) {
    h ^= payloadPart.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  // mix in a fixed "secret" so edits to the payload invalidate the signature
  for (const c of 'afterglow-mock-secret') {
    h ^= c.charCodeAt(0)
    h = Math.imul(h, 0x01000193)
  }
  return (h >>> 0).toString(36).padStart(7, '0')
}

export function encodeToken(payload: PassPayload): string {
  const json = JSON.stringify(payload)
  const bytes = new TextEncoder().encode(json)
  const part = base64urlEncode(bytes)
  return `${part}.${mockSignature(part)}`
}

export function decodeToken(token: string): PassPayload {
  const part = token.split('.')[0]
  if (!part) throw new Error('malformed token')
  const bytes = base64urlDecode(part)
  const json = new TextDecoder().decode(bytes)
  return JSON.parse(json) as PassPayload
}

/** Mock-mode signature check (real check happens server-side in Phase 5+). */
export function verifyTokenSignature(token: string): boolean {
  const [part, sig] = token.split('.')
  if (!part || !sig) return false
  return mockSignature(part) === sig
}
