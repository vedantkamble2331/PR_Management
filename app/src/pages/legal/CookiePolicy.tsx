import { LegalPage, type LegalSection } from './LegalLayout'
import { LEGAL } from '@/lib/legal'

const sections: LegalSection[] = [
  {
    id: 'about',
    heading: 'About this policy',
    body: (
      <p>
        This policy explains the cookies and similar browser storage {LEGAL.brand} uses. We keep it
        deliberately minimal. We use storage to make the app <strong>work</strong>, not to track you.
      </p>
    ),
  },
  {
    id: 'what-we-use',
    heading: 'What we use',
    body: (
      <>
        <p>We use only <strong>strictly necessary</strong> browser storage:</p>
        <ul className="list-disc space-y-1 pl-5">
          <li>
            <strong>Session storage</strong> keeps door, admin and PR users signed in for the length of
            a visit. Cleared when the tab closes.
          </li>
          <li>
            <strong>Live-sync storage</strong> lets open screens share live entry counts across tabs on
            the same device, so numbers stay in step.
          </li>
          <li>
            <strong>Your cookie choice</strong> remembers the preference you set in the consent banner so
            we don't ask again.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: 'what-we-dont',
    heading: 'What we don’t use',
    body: (
      <p>
        We do <strong>not</strong> use advertising cookies, cross-site trackers, or third-party analytics
        that profile you. We do not sell data to advertisers. If we ever add optional analytics, we will
        ask for your consent first and list it here.
      </p>
    ),
  },
  {
    id: 'managing',
    heading: 'Managing storage',
    body: (
      <p>
        Because we store only what's essential, declining it would stop sign-in and live counts from
        working. You can clear this storage any time through your browser's settings, and you can review or
        change your choice from the consent banner.
      </p>
    ),
  },
  {
    id: 'changes',
    heading: 'Changes & contact',
    body: (
      <p>
        We'll update this policy if our use of storage changes, and revise the "Effective" date. Questions?
        Email <a href={`mailto:${LEGAL.privacyEmail}`}>{LEGAL.privacyEmail}</a>.
      </p>
    ),
  },
]

export function CookiePolicy() {
  return (
    <LegalPage
      title="Cookie Policy"
      lede="The small amount of browser storage we use to keep you signed in and keep live counts in sync, and nothing more."
      sections={sections}
    />
  )
}
