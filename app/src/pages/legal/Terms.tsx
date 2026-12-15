import { LegalPage, type LegalSection } from './LegalLayout'
import { LEGAL } from '@/lib/legal'

const sections: LegalSection[] = [
  {
    id: 'acceptance',
    heading: 'Acceptance',
    body: (
      <p>
        These Terms govern your use of the {LEGAL.brand} guestlist and your entry to our events. By
        registering for a guestlist or using an entry pass, you agree to them. If you do not agree, please
        do not register.
      </p>
    ),
  },
  {
    id: 'eligibility',
    heading: 'Eligibility',
    body: (
      <p>
        Our events are strictly for guests <strong>18 years and older</strong>. Valid government photo ID
        may be required at the door. We may refuse entry where age or identity cannot be verified.
      </p>
    ),
  },
  {
    id: 'the-pass',
    heading: 'Your entry pass',
    body: (
      <>
        <p>
          When you register you receive a <strong>QR entry pass</strong> for your whole group. Please note:
        </p>
        <ul className="list-disc space-y-1 pl-5">
          <li>One pass covers the group you registered; it is <strong>personal and non-transferable</strong>.</li>
          <li>The pass may be checked in <strong>part</strong>, e.g. some of your group now and the rest later, and stops working once your whole group is inside.</li>
          <li>A pass is valid only until the event's entry cut-off time.</li>
          <li>Reselling or sharing a pass for profit is not allowed and voids it.</li>
        </ul>
      </>
    ),
  },
  {
    id: 'admission',
    heading: 'Admission & right of entry',
    body: (
      <>
        <p>
          A guestlist registration is an invitation to attend, <strong>not a guarantee of entry</strong>.
          Admission is always at the management's discretion and subject to:
        </p>
        <ul className="list-disc space-y-1 pl-5">
          <li>Venue <strong>capacity</strong> on the night;</li>
          <li>Dress code, age and ID checks;</li>
          <li>Guests being in a fit state to enter and behaving lawfully.</li>
        </ul>
        <p>We reserve the right of admission and may refuse or revoke entry without refund.</p>
      </>
    ),
  },
  {
    id: 'cover',
    heading: 'Cover charge',
    body: (
      <p>
        Entry may carry a <strong>cover charge</strong>. Our usual policy is that couples and ladies enter
        free while single male ("stag") guests pay a cover at the door, collected in person. Rates and
        policy can change per event and are confirmed at the door. Cover charges are non-refundable once
        admitted.
      </p>
    ),
  },
  {
    id: 'conduct',
    heading: 'Conduct',
    body: (
      <p>
        Guests must follow venue rules and staff instructions and must not behave in a manner that is
        unsafe, unlawful or disruptive. We may remove, without refund, anyone who does not, and refuse
        future entry.
      </p>
    ),
  },
  {
    id: 'liability',
    heading: 'Liability',
    body: (
      <p>
        To the extent permitted by law, {LEGAL.entity} is not liable for loss of enjoyment, denied entry
        due to capacity or conduct, or loss of personal belongings. Nothing in these Terms limits
        liability that cannot be limited by law.
      </p>
    ),
  },
  {
    id: 'governing-law',
    heading: 'Governing law',
    body: (
      <p>
        These Terms are governed by the laws of India, and the courts at {LEGAL.jurisdiction} have
        exclusive jurisdiction over any dispute.
      </p>
    ),
  },
  {
    id: 'contact',
    heading: 'Contact',
    body: (
      <p>
        Questions about these Terms? Email{' '}
        <a href={`mailto:${LEGAL.supportEmail}`}>{LEGAL.supportEmail}</a>.
      </p>
    ),
  },
]

export function Terms() {
  return (
    <LegalPage
      title="Terms & Conditions"
      lede="The rules for registering on our guestlist, your entry pass, and admission to our events."
      sections={sections}
    />
  )
}
