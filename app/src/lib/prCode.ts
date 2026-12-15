/**
 * PR codes are "name plus a number": letters taken from the promoter's first
 * name, then a number that makes the code unique, as in NAME01. The same rule
 * is enforced in the database (gl_check_pr_code), which is the authority; this
 * module exists so the admin form can normalise and explain as they type
 * rather than only after a failed save.
 */

export const PR_CODE_PATTERN = /^[A-Z]{2,}[0-9]+$/
export const PR_CODE_MAX = 20

/** Strip anything that is not a letter or digit and uppercase the rest. */
export function normalizePrCode(raw: string): string {
  return raw.replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, PR_CODE_MAX)
}

/** The letters part of a code, taken from the first word of the name. */
export function prCodeBase(name: string): string {
  const first = name.trim().split(/\s+/)[0] ?? ''
  const letters = first.replace(/[^A-Za-z]/g, '').toUpperCase()
  return letters.length >= 2 ? letters.slice(0, 16) : 'PR'
}

/**
 * The code to offer for a new PR: the name's letters plus the lowest two-digit
 * number not already in use. `taken` is the codes that exist now.
 */
export function suggestPrCode(name: string, taken: Iterable<string>): string {
  const used = new Set([...taken].map((c) => c.toUpperCase()))
  const base = prCodeBase(name)
  for (let i = 1; i <= 9999; i++) {
    const code = base + String(i).padStart(2, '0')
    if (!used.has(code)) return code
  }
  return base + '01'
}

/** The reason a code is unusable, or null when it is fine. */
export function prCodeError(raw: string, taken: Iterable<string>, allow?: string): string | null {
  const code = normalizePrCode(raw)
  if (!code) return 'Enter a code.'
  if (allow && code === allow.toUpperCase()) return null
  if (!PR_CODE_PATTERN.test(code))
    return 'A code is letters from the name followed by a number, like NAME01.'
  for (const t of taken) if (t.toUpperCase() === code) return `${code} is already taken.`
  return null
}
