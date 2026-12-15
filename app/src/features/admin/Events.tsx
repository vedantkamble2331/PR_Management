import { useState } from 'react'
import { Pencil, Lock, Trash2 } from 'lucide-react'
import type { AdminEventRow, EventInput } from '@/api/types'
import { api } from '@/api'
import { useAdminCtx } from './AdminShell'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Input, Field } from '@/components/ui/Input'
import { Modal } from '@/components/ui/Modal'
import { Panel } from '@/components/vendor/dashboard'
import { ConfirmDelete } from '@/components/ui/ConfirmDelete'
import { IconButton } from '@/components/ui/IconButton'
import { formatDateTime, toLocalInput, fromLocalInput } from '@/lib/format'

function StatusBadge({ e }: { e: AdminEventRow }) {
  const closed = e.status === 'closed' || Date.now() > new Date(e.reg_close).getTime()
  return <Badge tone={closed ? 'neutral' : 'success'}>{closed ? 'Reg closed' : 'Open'}</Badge>
}

export function Events() {
  const { session, events, refetchEvents } = useAdminCtx()
  const [editing, setEditing] = useState<AdminEventRow | null>(null)
  const [creating, setCreating] = useState(false)
  const [deleting, setDeleting] = useState<AdminEventRow | null>(null)

  const close = async (e: AdminEventRow) => {
    if (!confirm(`Close registration for ${e.event_name}? Guests will see “Guestlist closed”.`)) return
    await api.adminCloseEvent(e.event_id, session.token)
    refetchEvents()
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="font-display text-2xl font-bold">Events</h1>
        <p className="text-sm text-muted-foreground">Create and manage your nights.</p>
      </div>

      <Panel
        title="Your events"
        description={`${events.length} total`}
        bodyClassName="p-0"
        action={
          <Button size="sm" onClick={() => setCreating(true)}>
            + New event
          </Button>
        }
      >
        <ul className="divide-y divide-border">
          {events.map((e) => (
            <li key={e.event_id} className="px-5 py-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                <div className="flex items-center gap-2">
                  <h2 className="font-semibold">{e.event_name}</h2>
                  <StatusBadge e={e} />
                  <span className="text-xs text-muted-foreground">{e.event_id}</span>
                </div>
                <p className="mt-1 text-sm text-muted-foreground">
                  {formatDateTime(e.date)} · {e.venue}
                </p>
                <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                  <span>Reg closes {formatDateTime(e.reg_close)}</span>
                  <span>Entry closes {formatDateTime(e.entry_close)}</span>
                </div>
                <div className="mt-2 flex gap-4 text-sm">
                  <span>
                    <span className="font-semibold text-foreground">{e.registered}</span>{' '}
                    <span className="text-muted-foreground">registered</span>
                  </span>
                  <span>
                    <span className="font-semibold text-foreground">{e.inside}</span>{' '}
                    <span className="text-muted-foreground">/ {e.capacity} in</span>
                  </span>
                </div>
              </div>
              <div className="flex gap-2">
                <IconButton icon={Pencil} label={`Edit ${e.event_name}`} onClick={() => setEditing(e)} />
                {e.status !== 'closed' && (
                  <IconButton icon={Lock} label={`Close registration for ${e.event_name}`} onClick={() => close(e)} />
                )}
                <IconButton
                  icon={Trash2}
                  label={`Delete ${e.event_name}`}
                  tone="danger"
                  onClick={() => setDeleting(e)}
                />
                </div>
              </div>
            </li>
          ))}
          {events.length === 0 && (
            <li className="px-5 py-10 text-center text-sm text-muted-foreground">No events yet.</li>
          )}
        </ul>
      </Panel>

      {(creating || editing) && (
        <EventForm
          event={editing}
          onClose={() => {
            setCreating(false)
            setEditing(null)
          }}
          onSaved={() => {
            setCreating(false)
            setEditing(null)
            refetchEvents()
          }}
        />
      )}
      {deleting && (
        <ConfirmDelete
          title="Delete night"
          what={`${deleting.event_name} (${deleting.event_id})`}
          detail="Its PR roster and every link to it go with it. A night that already has registrations cannot be deleted; close it instead, which keeps the guestlist and the payouts."
          onConfirm={() => api.adminDeleteEvent(deleting.event_id, session.token)}
          onClose={() => setDeleting(null)}
          onDeleted={() => {
            setDeleting(null)
            refetchEvents()
          }}
        />
      )}
    </div>
  )
}

function EventForm({
  event,
  onClose,
  onSaved,
}: {
  event: AdminEventRow | null
  onClose: () => void
  onSaved: () => void
}) {
  const { session } = useAdminCtx()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [form, setForm] = useState<EventInput>(() => ({
    event_name: event?.event_name ?? '',
    venue: event?.venue ?? '',
    date: event?.date ?? new Date(Date.now() + 86400000).toISOString(),
    reg_close: event?.reg_close ?? new Date(Date.now() + 82800000).toISOString(),
    entry_close: event?.entry_close ?? new Date(Date.now() + 90000000).toISOString(),
    capacity: event?.capacity ?? 300,
    description: event?.description ?? '',
    max_group: event?.max_group ?? 10,
    poster_url: event?.poster_url ?? '',
  }))

  const set = <K extends keyof EventInput>(k: K, v: EventInput[K]) => setForm((f) => ({ ...f, [k]: v }))

  const save = async () => {
    setError('')
    if (form.event_name.trim().length < 2) return setError('Give the event a name.')
    setBusy(true)
    try {
      if (event) await api.adminUpdateEvent(event.event_id, form, session.token)
      else await api.adminCreateEvent(form, session.token)
      onSaved()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save.')
      setBusy(false)
    }
  }

  const dt = (k: 'date' | 'reg_close' | 'entry_close') => ({
    value: toLocalInput(form[k]),
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => set(k, fromLocalInput(e.target.value)),
  })

  return (
    <Modal
      title={event ? 'Edit event' : 'New event'}
      onClose={onClose}
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={save} loading={busy}>
            {event ? 'Save changes' : 'Create event'}
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        {error && <Card className="border-danger/40 bg-danger/10 p-2.5 text-sm text-danger">{error}</Card>}
        <Field label="Event name" htmlFor="ev-name">
          <Input id="ev-name" value={form.event_name} onChange={(e) => set('event_name', e.target.value)} />
        </Field>
        <Field label="Venue / city" htmlFor="ev-venue">
          <Input id="ev-venue" value={form.venue} onChange={(e) => set('venue', e.target.value)} />
        </Field>
        <Field label="Date & doors" htmlFor="ev-date">
          <Input id="ev-date" type="datetime-local" {...dt('date')} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Registration closes" htmlFor="ev-reg">
            <Input id="ev-reg" type="datetime-local" {...dt('reg_close')} />
          </Field>
          <Field label="Entry (pass) closes" htmlFor="ev-entry">
            <Input id="ev-entry" type="datetime-local" {...dt('entry_close')} />
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Capacity" htmlFor="ev-cap">
            <Input id="ev-cap" inputMode="numeric" value={String(form.capacity)} onChange={(e) => set('capacity', Number(e.target.value.replace(/\D/g, '')) || 0)} />
          </Field>
          <Field label="Max group" htmlFor="ev-mg">
            <Input id="ev-mg" inputMode="numeric" value={String(form.max_group)} onChange={(e) => set('max_group', Number(e.target.value.replace(/\D/g, '')) || 0)} />
          </Field>
        </div>
        <Field label="Description" htmlFor="ev-desc">
          <textarea
            id="ev-desc"
            value={form.description}
            onChange={(e) => set('description', e.target.value)}
            rows={3}
            className="w-full rounded-lg border border-border bg-input px-3.5 py-2.5 text-[15px] focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </Field>
        <Field label="Poster image URL (optional)" htmlFor="ev-poster" hint="Leave blank for the branded placeholder.">
          <Input id="ev-poster" value={form.poster_url} onChange={(e) => set('poster_url', e.target.value)} placeholder="/posters/…" />
        </Field>
      </div>
    </Modal>
  )
}
