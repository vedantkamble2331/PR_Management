import { Link } from 'react-router-dom'
import { Card } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'

export function AreaPlaceholder({ area, phase }: { area: string; phase: string; to: string }) {
  return (
    <div className="mx-auto flex min-h-[100dvh] max-w-md flex-col items-center justify-center px-5 text-center">
      <Badge tone="neutral" className="mb-4">
        Coming in {phase}
      </Badge>
      <h1 className="font-display text-2xl font-bold">{area}</h1>
      <Card className="mt-5 w-full p-6">
        <p className="text-sm text-muted-foreground">
          This area isn't built yet. We're building the app phase by phase. {area} lands in {phase}.
        </p>
      </Card>
      <Link to="/" className="mt-6">
        <Button variant="outline">Back to hub</Button>
      </Link>
    </div>
  )
}
