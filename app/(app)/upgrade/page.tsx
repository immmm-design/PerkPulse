import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import BillingButton from '@/components/BillingButton'
import Plan from '@/components/Plan'
import { accountsEnabled } from '@/lib/env'
import { hasAccess } from '@/lib/membership'
import { getSubscription } from '@/lib/subscription'
import { getViewer } from '@/lib/viewer'

export const metadata: Metadata = { title: 'Subscribe' }

export default async function UpgradePage() {
  const viewer = await getViewer()
  if (!viewer) redirect('/login')
  if (!accountsEnabled) redirect('/pricing')
  const sub = viewer.mode === 'account' ? await getSubscription(viewer.id) : null
  if (sub?.subscription_status === 'active') redirect('/billing')
  const locked = viewer.mode === 'account' && !hasAccess(sub, new Date())

  return (
    <div className="page-pad max-w-[720px] py-8">
      <h1 className="title">{locked ? 'Your trial has ended' : 'Keep your wallet after the trial'}</h1>
      <p className="mb-7 mt-2 text-[17px] text-ink-soft">{locked ? 'Your cards and history are saved. Subscribe to pick up where you left off.' : 'One plan with everything in it.'}</p>
      <Plan>
        {viewer.mode === 'demo'
          ? <><p className="mb-4">Checkout is turned off in the demo.</p><Link href="/dashboard" className="btn btn-line">Back to overview</Link></>
          : <BillingButton to="checkout">Subscribe</BillingButton>}
      </Plan>
    </div>
  )
}
