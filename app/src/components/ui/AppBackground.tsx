import Waves from '@/components/Waves'

/**
 * A slow wave field fixed behind an inner app screen (door, PR, admin), tinted
 * to the Heatwave palette so the staff areas share the site's heat without
 * running a second WebGL animation. Heatwave itself is the hero's alone.
 * Pointer-events are off so it never intercepts clicks. Purely decorative.
 */
export function AppBackground() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10">
      <Waves
        lineColor="hsl(22 85% 50%)"
        accentColor="hsl(2 61% 44%)"
        backgroundColor="transparent"
        opacity={0.35}
        amplitude={24}
        spacing={14}
        lineWidth={1}
        fade={0.12}
        speed={0.5}
      />
    </div>
  )
}
