import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import LoginForm from '@/components/LoginForm'
import SiteShell, { DemoLink } from '@/components/SiteShell'
import { accountsEnabled } from '@/lib/env'
import { getViewer } from '@/lib/viewer'

export const metadata: Metadata = { title: 'Sign in' }

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  if ((await getViewer())?.mode === 'account') redirect('/dashboard')
  const linkFailed = (await searchParams).error === 'link'

  return (
    <SiteShell>
      <div className="page-pad max-w-[480px] py-14 sm:py-20">
        {accountsEnabled ? <LoginForm linkFailed={linkFailed} /> : (
          <>
            <h1 className="title">Accounts are off on this site</h1>
            <p className="mt-2 text-[17px] text-ink-soft">The demo has every feature and doesn’t need one.</p>
          </>
        )}
        <div className="mt-8 border-t border-rule pt-6">
          {accountsEnabled && <p className="mb-3 text-ink-soft">Just looking? Try it with a sample wallet.</p>}
          <DemoLink className="btn btn-line">Open the demo</DemoLink>
        </div>
      </div>
    </SiteShell>
  )
}
