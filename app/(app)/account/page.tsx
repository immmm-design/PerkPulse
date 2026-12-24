import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { DeleteAccount, SignOut } from '@/components/AccountActions'
import { accountsEnabled } from '@/lib/env'
import { getViewer } from '@/lib/viewer'

export const metadata: Metadata = { title: 'Account' }

export default async function AccountPage() {
  const viewer = await getViewer()
  if (!viewer) redirect('/login')

  if (viewer.mode === 'demo') {
    return (
      <div className="page-pad max-w-[720px] py-8">
        <h1 className="title">You’re in the demo</h1>
        <p className="mt-2 text-[17px] text-ink-soft">
          The wallet is a sample with a year of made-up history. Your changes are saved in this browser and nothing is sent to a server.
          {' '}“Start over” at the top of the page brings the original back.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/dashboard" className="btn btn-ink">Back to overview</Link>
          {accountsEnabled && <a href="/demo/exit?to=/login" className="btn btn-line">Sign in with email</a>}
        </div>
      </div>
    )
  }

  return (
    <div className="page-pad max-w-[720px] space-y-9 py-8">
      <div>
        <h1 className="title">Account</h1>
        <p className="mb-5 mt-1 break-words text-ink-soft">Signed in as {viewer.email}</p>
        <div className="flex flex-wrap gap-3"><Link href="/billing" className="btn btn-line">Billing</Link><SignOut /></div>
      </div>
      <section className="border-t border-rule pt-7" aria-labelledby="delete">
        <h2 id="delete" className="heading">Delete account</h2>
        <p className="mb-4 mt-1 text-ink-soft">Cancels any subscription and erases your cards, credits and history. This can’t be undone.</p>
        <DeleteAccount email={viewer.email} />
      </section>
    </div>
  )
}
