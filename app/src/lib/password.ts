// Shared staff-password policy: at least 8 characters, 1 uppercase letter, 1 digit,
// and 1 symbol (symbol = any non-alphanumeric character). Used by the admin
// set-password form (live checklist) and mirrored server-side in the
// gl_admin_set_door_password RPC and the mock adminSetDoorPassword.

export const STAFF_PASSWORD_RULES: { label: string; test: (pw: string) => boolean }[] = [
  { label: 'At least 8 characters', test: (pw) => pw.length >= 8 },
  { label: 'An uppercase letter', test: (pw) => /[A-Z]/.test(pw) },
  { label: 'A number', test: (pw) => /[0-9]/.test(pw) },
  { label: 'A symbol', test: (pw) => /[^A-Za-z0-9]/.test(pw) },
]

/** The policy rules a password fails, in display order. Empty means valid. */
export function staffPasswordIssues(pw: string): string[] {
  return STAFF_PASSWORD_RULES.filter((r) => !r.test(pw)).map((r) => r.label)
}

export function isValidStaffPassword(pw: string): boolean {
  return staffPasswordIssues(pw).length === 0
}
