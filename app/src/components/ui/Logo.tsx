import { Link } from 'react-router-dom'
import { cn } from '@/lib/utils'
import { settings } from '@/api/mock-data'

/**
 * Brand wordmark: the club name as type, nothing else. It is a link home from
 * everywhere it appears, which is what people try first on a logo.
 */
export function Logo({
  className,
  name,
  /** Set false where a link would nest inside another link. */
  asLink = true,
}: {
  className?: string
  name?: string
  asLink?: boolean
}) {
  const label = name ?? settings.club_name
  const text = (
    <span className={cn('font-display font-bold tracking-tight', className)}>{label}</span>
  )

  if (!asLink) return text

  return (
    <Link
      to="/"
      aria-label={`${label} home`}
      className="inline-flex rounded-sm transition hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      {text}
    </Link>
  )
}
