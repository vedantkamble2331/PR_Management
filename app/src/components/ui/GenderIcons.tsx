import type { SVGProps } from 'react'

/**
 * Interlocked Mars and Venus, matching the reference icon: the male circle
 * sits upper-left with its arrow, the female circle lower-right with its
 * cross. lucide ships VenusAndMars, but that is a single circle carrying both
 * marks, which reads as one person rather than two.
 *
 * Drawn on lucide's grid (24x24, 2px stroke, round caps) so it sits beside
 * Mars and Venus without looking like a different family.
 */
export function CoupleIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      {...props}
    >
      <circle cx="8.5" cy="11" r="4.5" />
      <circle cx="14" cy="16.5" r="4.5" />
      {/* Mars: shaft out of the upper-left circle, then the arrow head. */}
      <path d="m11.7 7.8 6.3-6.3" />
      <path d="M13.5 1.5H18V6" />
      {/* Venus: the cross below the lower-right circle, on the same diagonal. */}
      <path d="m10.85 19.75-3 3" />
      <path d="m7.85 19.75 3 3" />
    </svg>
  )
}
