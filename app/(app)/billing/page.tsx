import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import BillingButton from '@/components/BillingButton'
import WaitForPayment from '@/components/WaitForPayment'
import { hasAccess, trialDaysLeft, type SubscriptionRecord } from '@/lib/membership'
import { getSubscription } from '@/lib/subscription'
import { getViewer } from '@/lib/viewer'

export const metadata: Metadata = { title: 'Billing' }

const date = (iso: string | null) => iso ? new Date(iso).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' }) : 'soon'

function describe(sub: SubscriptionRecord | null, now: Date): [string, string] {
  switch (sub?.subscription_status) {
    case 'active': return sub.cancel_at_period_end
      ? ['Canceled', `You have access until ${date(sub.current_period_end)}.`]
      : ['Active', `$1.99 a month. Renews ${date(sub.current_period_end)}.`]
    case 'trialing': {
      const days = trialDaysLeft(sub, now)
      return days > 0 ? ['Free trial', `${days === 1 ? '1 day' : `${days} days`} left. It ends ${date(sub.trial_end)} and won’t charge you.`] : ['Trial ended', 'Subscribe to open your wallet again.']
    }
    case 'past_due': return ['Payment failed', 'Update your card to keep access.']
    case 'canceled': return hasAccess(sub, now) ? ['Canceled', `You have access until ${date(sub.current_period_end)}.`] : ['Ended', 'Subscribe to open your wallet again.']
    default: return ['No subscription', 'Subscribe to open your wallet.']
  }
}

export default async function BillingPage({ searchParams }: { searchParams: Promise<{ checkout?: string }> }) {
  const viewer = await getViewer()
  if (!viewer) redirect('/login')
  if (viewer.mode === 'demo') redirect('/upgrade')

  const now = new Date()
  const sub = await getSubscription(viewer.id)
  const [title, detail] = describe(sub, now)
  const paid = sub?.subscription_status === 'active'
  const justPaid = (await searchParams).checkout === 'success'

  return (
    <div className="page-pad max-w-[720px] py-8">
      <h1 className="title">Billing</h1>
      <div className="panel mt-6 p-5 sm:p-7">
        <h2 className="heading">{title}</h2>
        <p className="mb-5 mt-1 text-[17px] text-ink-soft">{detail}</p>
        {paid || sub?.subscription_status === 'past_due'
          ? <BillingButton to="portal">Manage in Stripe</BillingButton>
          : !justPaid && <Link href="/upgrade" className="btn btn-ink">See the plan</Link>}
        {justPaid && (paid ? <p role="status" className="mt-4 rounded-lg bg-mint-pale p-4">Payment received. Thank you!</p> : <WaitForPayment />)}
      </div>
    </div>
  )
}
