import Link from 'next/link'
import { redirect } from 'next/navigation'
import type { ReactNode } from 'react'
import WalletReady from '@/components/WalletReady'
import { hasAccess, trialDaysLeft } from '@/lib/membership'
import { getSubscription } from '@/lib/subscription'
import { getViewer } from '@/lib/viewer'

/** Everything that needs a trial or a subscription. Account and billing pages sit outside this group. */
export default async function MemberLayout({ children }: { children: ReactNode }) {
  const viewer = await getViewer()
  if (viewer?.mode !== 'account') return <WalletReady>{children}</WalletReady>

  const now = new Date()
  const sub = await getSubscription(viewer.id)
  if (!hasAccess(sub, now)) redirect('/upgrade')
  const days = trialDaysLeft(sub, now)

  return (
    <>
      {days > 0 && days <= 7 && (
        <p className="bg-stamp-pale py-2.5 text-center text-[15px]">
          Your trial ends in {days === 1 ? '1 day' : `${days} days`}. <Link href="/upgrade" className="link font-semibold">Keep PerkPulse for $1.99 a month</Link>
        </p>
      )}
      <WalletReady>{children}</WalletReady>
    </>
  )
}
