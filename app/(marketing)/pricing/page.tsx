import type { Metadata } from 'next'
import Link from 'next/link'
import Plan from '@/components/Plan'
import { DemoLink } from '@/components/SiteShell'
import { accountsEnabled } from '@/lib/env'

export const metadata: Metadata = { title: 'Pricing', description: 'What PerkPulse costs, and how to try it for free.' }

export default function PricingPage() {
  // Without accounts there's nothing to buy, so don't advertise a plan.
  if (!accountsEnabled) {
    return (
      <div className="page-pad max-w-[720px] py-12 sm:py-16">
        <h1 className="title">The demo is free</h1>
        <p className="mb-6 mt-2 text-[17px] text-ink-soft">Accounts and subscriptions are turned off on this site. In the demo you can try every screen, and your changes are saved in this browser.</p>
        <DemoLink>Open the demo</DemoLink>
      </div>
    )
  }

  return (
    <div className="page-pad max-w-[720px] py-12 sm:py-16">
      <h1 className="title">Free for 30 days, then $1.99 a month</h1>
      <p className="mb-8 mt-2 text-[17px] text-ink-soft">The demo is free and doesn’t need an account. An account keeps your own wallet.</p>
      <Plan>
        <div className="flex flex-wrap gap-3">
          <Link href="/login" className="btn btn-ink">Start free</Link>
          <DemoLink className="btn btn-line">Open the demo</DemoLink>
        </div>
      </Plan>
      <h2 className="heading mt-12">What happens after 30 days?</h2>
      <p className="mt-1 text-ink-soft">Your wallet locks until you subscribe. Nothing is deleted and you aren’t charged, because the trial doesn’t take a payment card.</p>
      <h2 className="heading mt-7">Can I cancel?</h2>
      <p className="mt-1 text-ink-soft">Yes, from Billing. You keep access until the end of the month you paid for.</p>
    </div>
  )
}
