/** Turn a PR code like "RAHUL" into a display name "Rahul". */
export function titleCaseCode(code: string): string {
  return code
    .toLowerCase()
    .split(/[\s_-]+/)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ')
}
