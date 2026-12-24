import type { Metadata } from 'next'

export const metadata: Metadata = { title: 'Terms' }

export default function TermsPage() {
  return (
    <div className="legal page-pad max-w-[760px] py-12 sm:py-16">
      <h1>Terms</h1>
      <p>Last updated December 2026. By using PerkPulse you agree to these terms.</p>

      <h2>What PerkPulse is</h2>
      <p>PerkPulse helps you keep track of credit card credits and deadlines. It isn’t financial advice, and it isn’t affiliated with any card issuer.</p>

      <h2>Check before you count on a credit</h2>
      <ul>
        <li>Issuers change credits, rates and fees, and our list can be out of date.</li>
        <li>Your card’s own terms always win over what you see here.</li>
        <li>AI features can misread an offer. Compare the result with the original.</li>
        <li>We don’t promise that you’ll save money.</li>
      </ul>

      <h2>Subscription</h2>
      <p>An account is free for 30 days. After that it costs $1.99 a month, billed by Stripe, and renews until you cancel. You can cancel from Billing at any time and keep access until the end of the period you paid for.</p>

      <h2>Your account</h2>
      <p>Keep your email account secure, since it’s how you sign in. Don’t try to reach other people’s data, overload the service or use it to break the law. We can close accounts that do. You can delete yours at any time from the Account page.</p>

      <h2>Liability</h2>
      <p>PerkPulse is provided as is, without warranties. As far as the law allows, we aren’t responsible for missed credits or other losses from relying on it.</p>

      <h2>Changes</h2>
      <p>If these terms change, the date at the top changes too.</p>
    </div>
  )
}
