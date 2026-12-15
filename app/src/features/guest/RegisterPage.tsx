import { useEffect, useMemo, useState } from 'react'
import { useParams, useSearchParams, useNavigate, Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { motion } from 'framer-motion'
import { Mars, Venus } from 'lucide-react'
import { CoupleIcon } from '@/components/ui/GenderIcons'
import { api } from '@/api'
import { GuestShell } from '@/components/GuestShell'
import { Button } from '@/components/ui/Button'
import { Input, Field } from '@/components/ui/Input'
import { Card } from '@/components/ui/Card'
import { Stepper } from '@/components/ui/Stepper'
import { Badge } from '@/components/ui/Badge'
import { FullPageSpinner } from '@/components/ui/Spinner'
import { peopleLabel } from '@/lib/breakdown'
import { titleCaseCode } from '@/lib/text'

function makeSchema(maxGroup: number) {
  return z
    .object({
      first_name: z.string().trim().min(2, 'Please enter your first name.'),
      last_name: z.string().trim().min(1, 'Please enter your last name.'),
      phone: z.string().refine((v) => v.replace(/\D/g, '').length === 10, 'Enter your 10-digit mobile number.'),
      couples: z.number().int().min(0),
      stags: z.number().int().min(0),
      ladies: z.number().int().min(0),
      consent: z.boolean(),
    })
    .refine((d) => d.consent, { message: 'Please tick the consent box to continue.', path: ['consent'] })
    .refine((d) => d.couples * 2 + d.stags + d.ladies >= 1, {
      message: 'Add at least one person to your group.',
      path: ['group'],
    })
    .refine((d) => d.couples * 2 + d.stags + d.ladies <= maxGroup, {
      message: `Groups are limited to ${maxGroup} people for this event.`,
      path: ['group'],
    })
}

type FormValues = {
  first_name: string
  last_name: string
  phone: string
  couples: number
  stags: number
  ladies: number
  consent: boolean
}

const container = {
  hidden: {},
  show: { transition: { staggerChildren: 0.06, delayChildren: 0.05 } },
}
const item = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0, transition: { type: 'spring' as const, stiffness: 260, damping: 24 } },
}

export function RegisterPage() {
  const { eventId = '' } = useParams()
  const [params] = useSearchParams()
  const pr = params.get('pr') ?? ''
  const navigate = useNavigate()
  const [submitError, setSubmitError] = useState('')

  const { data: event, isLoading, isError } = useQuery({
    queryKey: ['event', eventId],
    queryFn: () => api.getEvent(eventId),
  })

  const schema = useMemo(() => makeSchema(event?.max_group ?? 10), [event?.max_group])

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { first_name: '', last_name: '', phone: '', couples: 0, stags: 0, ladies: 0, consent: false },
    mode: 'onTouched',
  })

  const couples = watch('couples')
  const stags = watch('stags')
  const ladies = watch('ladies')
  const phone = watch('phone')
  const groupSize = couples * 2 + stags + ladies
  // @ts-expect-error — 'group' is a schema-level refine path, not a field
  const groupError: string | undefined = errors.group?.message

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [])

  if (isLoading) {
    return (
      <GuestShell>
        <FullPageSpinner label="Loading…" />
      </GuestShell>
    )
  }

  if (isError || !event) {
    return (
      <GuestShell>
        <Card className="mt-10 p-6 text-center">
          <p className="text-lg font-semibold">We couldn't find this event</p>
          <p className="mt-2 text-sm text-muted-foreground">Ask your PR for a fresh invite link.</p>
        </Card>
      </GuestShell>
    )
  }

  if (!event.reg_open) {
    return (
      <GuestShell clubName={event.club_name}>
        <div className="mt-6">
          <h1 className="font-display text-2xl font-bold">{event.event_name}</h1>
          <Card className="mt-5 border-danger/40 bg-danger/10 p-6 text-center">
            <p className="text-lg font-semibold text-danger">Guestlist closed</p>
            <p className="mt-2 text-sm text-danger/80">
              Registration for this event has ended. Check with your PR about entry at the door.
            </p>
          </Card>
          <Button variant="outline" fullWidth className="mt-5" onClick={() => navigate(`/e/${eventId}?pr=${pr}`)}>
            Back to event
          </Button>
        </div>
      </GuestShell>
    )
  }

  const onSubmit = handleSubmit(async (values) => {
    setSubmitError('')
    try {
      const pass = await api.register({
        event: eventId,
        pr: pr || 'DIRECT',
        name: `${values.first_name.trim()} ${values.last_name.trim()}`,
        phone: `+91${values.phone.replace(/\D/g, '')}`,
        breakdown: { couples: values.couples, stags: values.stags, ladies: values.ladies },
        consent: true,
      })
      // replace: the form is spent once a pass exists, so Back skips it and
      // lands on whatever came before (the homepage, for landing traffic).
      navigate(`/pass?t=${encodeURIComponent(pass.token)}`, { replace: true })
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Something went wrong. Please try again.')
    }
  })

  return (
    <GuestShell clubName={event.club_name}>
      <motion.div
        className="mb-4"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
      >
        {pr && (
          <Badge tone="primary" className="mb-2">
            Invited by {titleCaseCode(pr)}
          </Badge>
        )}
        <h1 className="font-display text-3xl font-bold leading-tight text-afterglow">Join the guestlist</h1>
      </motion.div>


      <motion.form
        onSubmit={onSubmit}
        noValidate
        className="space-y-5"
        variants={container}
        initial="hidden"
        animate="show"
      >
        <motion.div variants={item} className="grid grid-cols-2 gap-3">
          <Field label="First name" htmlFor="first_name" error={errors.first_name?.message}>
            <Input id="first_name" autoComplete="given-name" invalid={!!errors.first_name} {...register('first_name')} />
          </Field>
          <Field label="Last name" htmlFor="last_name" error={errors.last_name?.message}>
            <Input id="last_name" autoComplete="family-name" invalid={!!errors.last_name} {...register('last_name')} />
          </Field>
        </motion.div>

        <motion.div variants={item}>
          <Field
            label="Mobile number"
            htmlFor="phone"
            // Clear of the +91 prefix, which sits inside the same bordered box.
            labelLeft="4.6rem"
            error={errors.phone?.message}
          >
            <div
              className={`flex overflow-hidden rounded-lg border bg-input transition focus-within:ring-2 focus-within:ring-ring ${
                errors.phone ? 'border-danger focus-within:ring-danger' : 'border-border'
              }`}
            >
              <span className="flex select-none items-center gap-1 border-r border-border bg-surface-2 px-3.5 text-[16px] font-medium text-muted-foreground">
                +91
              </span>
              <input
                id="phone"
                type="tel"
                inputMode="numeric"
                autoComplete="tel-national"
                placeholder="98765 43210"
                value={phone}
                maxLength={11}
                onChange={(e) =>
                  setValue('phone', e.target.value.replace(/\D/g, '').slice(0, 10), { shouldValidate: true })
                }
                className="h-12 flex-1 bg-transparent px-3.5 text-[16px] text-foreground placeholder:text-muted-foreground/60 focus:outline-none"
              />
            </div>
          </Field>
        </motion.div>

        <motion.div variants={item} className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="block text-sm font-medium text-muted-foreground">Who's in your group?</label>
            <motion.span
              key={groupSize}
              initial={{ scale: 0.8, opacity: 0.4 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 400, damping: 18 }}
              className="text-xs font-medium text-primary"
            >
              {peopleLabel(groupSize)}
            </motion.span>
          </div>
          <div className="space-y-2">
            <Stepper
              label="Couples"
              sublabel="2 people each"
              icon={<CoupleIcon className="h-5 w-5" />}
              value={couples}
              onChange={(v) => setValue('couples', v, { shouldValidate: true })}
              max={Math.floor(event.max_group / 2)}
            />
            <Stepper
              label="Male stags"
              sublabel="1 person each"
              icon={<Mars className="h-5 w-5" />}
              value={stags}
              onChange={(v) => setValue('stags', v, { shouldValidate: true })}
              max={event.max_group}
            />
            <Stepper
              label="Ladies"
              sublabel="1 person each"
              icon={<Venus className="h-5 w-5" />}
              value={ladies}
              onChange={(v) => setValue('ladies', v, { shouldValidate: true })}
              max={event.max_group}
            />
          </div>
          {groupError && (
            <p className="text-xs text-danger" role="alert">
              {groupError}
            </p>
          )}
        </motion.div>

        <motion.label
          variants={item}
          className="flex items-start gap-3 rounded-lg border border-border bg-surface/50 p-3.5"
        >
          <input type="checkbox" className="mt-0.5 h-5 w-5 flex-none accent-primary" {...register('consent')} />
          <span className="text-sm leading-snug text-foreground/90">
            I agree that {event.club_name} can store my name and phone number for this event's guestlist,
            as described in the{' '}
            <Link to="/legal/privacy" className="text-accent underline" target="_blank" rel="noreferrer">
              Privacy Policy
            </Link>{' '}
            and{' '}
            <Link to="/legal/terms" className="text-accent underline" target="_blank" rel="noreferrer">
              Terms
            </Link>
            .
          </span>
        </motion.label>
        {errors.consent && (
          <p className="-mt-3 text-xs text-danger" role="alert">
            {errors.consent.message}
          </p>
        )}

        {submitError && (
          <Card className="border-danger/40 bg-danger/10 p-3 text-sm text-danger">{submitError}</Card>
        )}

        <motion.div variants={item}>
          <Button type="submit" size="lg" fullWidth loading={isSubmitting} disabled={groupSize < 1}>
            {isSubmitting ? 'Adding you…' : 'Get my entry pass'}
          </Button>
        </motion.div>
      </motion.form>
    </GuestShell>
  )
}
