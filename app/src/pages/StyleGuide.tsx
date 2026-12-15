import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/Button'
import { Input, Field } from '@/components/ui/Input'
import { Card } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Stepper } from '@/components/ui/Stepper'
import { Spinner } from '@/components/ui/Spinner'
import { Qr } from '@/components/ui/Qr'
import { CountdownPill } from '@/components/CountdownPill'

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-4">
      <h2 className="font-display text-lg font-semibold text-muted-foreground">{title}</h2>
      {children}
    </section>
  )
}

const swatches: [string, string][] = [
  ['background', 'bg-background'],
  ['surface', 'bg-surface'],
  ['surface-2', 'bg-surface-2'],
  ['border', 'bg-border'],
  ['primary', 'bg-primary'],
  ['accent', 'bg-accent'],
  ['success', 'bg-success'],
  ['warning', 'bg-warning'],
  ['danger', 'bg-danger'],
]

export function StyleGuide() {
  const [n, setN] = useState(1)
  const soon = new Date(Date.now() + 1000 * 60 * 40).toISOString()
  const future = new Date(Date.now() + 1000 * 60 * 60 * 26).toISOString()
  const past = new Date(Date.now() - 1000).toISOString()

  return (
    <div className="mx-auto max-w-2xl space-y-10 px-5 py-12">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-2xl font-bold">
          Afterglow <span className="text-gradient">style guide</span>
        </h1>
        <Link to="/" className="text-sm text-accent hover:underline">
          ← Hub
        </Link>
      </div>

      <Section title="Colour">
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
          {swatches.map(([name, cls]) => (
            <div key={name} className="text-center">
              <div className={`h-14 w-full rounded-lg border border-border ${cls}`} />
              <p className="mt-1 text-xs text-muted-foreground">{name}</p>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Typography">
        <div className="space-y-1">
          <p className="font-display text-3xl font-bold">Display / Space Grotesk</p>
          <p className="text-xl font-semibold">Heading / Inter Semibold</p>
          <p className="text-base">Body text — Inter regular, the default for paragraphs.</p>
          <p className="text-sm text-muted-foreground">Muted small text for hints and metadata.</p>
          <p className="text-gradient font-display text-2xl font-bold">Gradient headline</p>
        </div>
      </Section>

      <Section title="Buttons">
        <div className="flex flex-wrap gap-3">
          <Button>Primary</Button>
          <Button variant="accent">Accent</Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="outline">Outline</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="danger">Danger</Button>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Button size="sm">Small</Button>
          <Button size="md">Medium</Button>
          <Button size="lg">Large</Button>
          <Button loading>Loading</Button>
          <Button disabled>Disabled</Button>
        </div>
        <p className="text-xs text-muted-foreground">Hover any button to see the hover/active state.</p>
      </Section>

      <Section title="Inputs">
        <div className="space-y-4">
          <Field label="Normal" htmlFor="sg-1" hint="With a helpful hint below.">
            <Input id="sg-1" placeholder="Type here…" />
          </Field>
          <Field label="Error state" htmlFor="sg-2" error="This field is required.">
            <Input id="sg-2" invalid defaultValue="Oops" />
          </Field>
        </div>
      </Section>

      <Section title="Steppers">
        <div className="space-y-2">
          <Stepper label="Couples" sublabel="2 people each" icon="💑" value={n} onChange={setN} />
          <Stepper label="Male stags" sublabel="1 each" icon="🕺" value={0} onChange={() => {}} />
        </div>
      </Section>

      <Section title="Badges">
        <div className="flex flex-wrap gap-2">
          <Badge>Neutral</Badge>
          <Badge tone="primary">Primary</Badge>
          <Badge tone="accent">Accent</Badge>
          <Badge tone="success">Success</Badge>
          <Badge tone="warning">Warning</Badge>
          <Badge tone="danger">Danger</Badge>
        </div>
      </Section>

      <Section title="Countdown pill">
        <div className="flex flex-wrap items-start gap-3">
          <CountdownPill targetIso={future} />
          <CountdownPill targetIso={soon} />
          <CountdownPill targetIso={past} />
        </div>
      </Section>

      <Section title="Cards, QR & loading">
        <div className="flex flex-wrap items-center gap-6">
          <Card className="p-5">
            <p className="font-medium">A surface card</p>
            <p className="text-sm text-muted-foreground">Glassy, bordered, soft shadow.</p>
          </Card>
          <Qr value="demo-token.abc123" size={120} />
          <Spinner className="h-8 w-8" />
        </div>
      </Section>
    </div>
  )
}
