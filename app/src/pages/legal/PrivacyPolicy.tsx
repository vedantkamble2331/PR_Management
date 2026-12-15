import { LegalPage, type LegalSection } from './LegalLayout'
import { LEGAL } from '@/lib/legal'

const sections: LegalSection[] = [
  {
    id: 'who-we-are',
    heading: 'Who we are',
    body: (
      <>
        <p>
          {LEGAL.brand} is operated by <strong>{LEGAL.entity}</strong> ("we", "us"). For the personal
          data described here, we are the <strong>Data Fiduciary</strong> under India's Digital Personal
          Data Protection Act, 2023 (the "DPDP Act").
        </p>
        <p>
          Registered address: {LEGAL.address}. Questions about your data? Write to{' '}
          <a href={`mailto:${LEGAL.privacyEmail}`}>{LEGAL.privacyEmail}</a>.
        </p>
      </>
    ),
  },
  {
    id: 'what-we-collect',
    heading: 'What we collect',
    body: (
      <>
        <p>When you join a guestlist, we collect only what entry requires:</p>
        <ul className="list-disc space-y-1 pl-5">
          <li>Your <strong>name</strong> and <strong>mobile number</strong>.</li>
          <li>Your <strong>group make-up</strong> (number of couples, stags and ladies).</li>
          <li>The <strong>PR / invite link</strong> you registered through.</li>
          <li>
            <strong>Entry details</strong> recorded at the door: check-in time, how many of your group
            entered, and any cover charge collected.
          </li>
        </ul>
        <p>
          We do <strong>not</strong> collect card or bank details. Any cover charge is handled in person
          at the door. We do not knowingly collect data from anyone under 18.
        </p>
      </>
    ),
  },
  {
    id: 'why',
    heading: 'Why we use it, and your consent',
    body: (
      <>
        <p>
          We process your data on the basis of your <strong>consent</strong>, given when you tick the box
          at registration, solely to:
        </p>
        <ul className="list-disc space-y-1 pl-5">
          <li>Manage the guestlist and verify you at the door;</li>
          <li>Track venue capacity and entry on the night;</li>
          <li>Attribute your registration to the inviting PR and calculate their payout;</li>
          <li>Keep a record of cover charges collected for accounting.</li>
        </ul>
        <p>You may withdraw your consent at any time (see "Your rights").</p>
      </>
    ),
  },
  {
    id: 'sharing',
    heading: 'Who can see it',
    body: (
      <>
        <p>Access is strictly limited:</p>
        <ul className="list-disc space-y-1 pl-5">
          <li>Our <strong>door and management staff</strong>, to run the event.</li>
          <li>
            The <strong>PR who invited you</strong> sees only their own guests, with your phone number{' '}
            <strong>masked</strong> (last 4 digits only).
          </li>
          <li>
            Our hosting and database provider (<strong>Supabase</strong>) acts as a Data Processor and
            stores the data securely on our behalf.
          </li>
        </ul>
        <p>
          We never sell your data or share it for advertising. Access is enforced at the database level
          with row-level security.
        </p>
      </>
    ),
  },
  {
    id: 'retention',
    heading: 'How long we keep it',
    body: (
      <p>
        We keep guestlist data for about <strong>{LEGAL.retention}</strong> after an event, for
        reconciliation and PR payouts, and then delete or anonymise it, unless a longer period is
        required by law. You can ask us to erase it sooner.
      </p>
    ),
  },
  {
    id: 'your-rights',
    heading: 'Your rights',
    body: (
      <>
        <p>Under the DPDP Act you may:</p>
        <ul className="list-disc space-y-1 pl-5">
          <li>Access a summary of the personal data we hold about you;</li>
          <li>Ask us to correct or complete inaccurate data;</li>
          <li>Ask us to erase your data, or withdraw your consent;</li>
          <li>Nominate another person to exercise these rights on your behalf;</li>
          <li>Raise a grievance with us, and escalate to the Data Protection Board of India.</li>
        </ul>
        <p>
          To exercise any of these, email <a href={`mailto:${LEGAL.privacyEmail}`}>{LEGAL.privacyEmail}</a>.
          We respond within the timelines required by law.
        </p>
      </>
    ),
  },
  {
    id: 'security',
    heading: 'How we protect it',
    body: (
      <p>
        Data is encrypted in transit, stored in a database that denies all direct access by default, and
        reachable only through authenticated, role-checked operations. Door, admin and PR sign-ins use
        short-lived sessions. No system is perfectly secure, but we take reasonable safeguards seriously.
      </p>
    ),
  },
  {
    id: 'grievance',
    heading: 'Grievance Officer',
    body: (
      <p>
        In line with the DPDP Act, our Grievance Officer is <strong>{LEGAL.grievanceOfficer}</strong>,
        reachable at <a href={`mailto:${LEGAL.grievanceEmail}`}>{LEGAL.grievanceEmail}</a>
        {LEGAL.phone ? <> or {LEGAL.phone}</> : null}.
      </p>
    ),
  },
  {
    id: 'changes',
    heading: 'Changes to this policy',
    body: (
      <p>
        We may update this policy as the service or the law changes. We'll revise the "Effective" date
        above, and material changes will be highlighted where you register.
      </p>
    ),
  },
]

export function PrivacyPolicy() {
  return (
    <LegalPage
      title="Privacy Policy"
      lede="How we collect, use and protect your personal data when you join a guestlist, and the rights you have over it."
      sections={sections}
    />
  )
}
