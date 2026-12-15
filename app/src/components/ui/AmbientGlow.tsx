/**
 * Soft crimson + amber light wash used behind entry screens so the
 * inner pages share the landing's cinematic depth. Purely decorative.
 */
export function AmbientGlow() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      <div className="absolute -left-24 -top-10 h-80 w-80 rounded-full bg-primary/20 blur-[120px]" />
      <div className="absolute -right-20 bottom-0 h-72 w-72 rounded-full bg-accent/15 blur-[130px]" />
    </div>
  )
}
