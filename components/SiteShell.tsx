import Link from 'next/link'
import type { ReactNode } from 'react'
import { accountsEnabled } from '@/lib/env'
import Logo from './Logo'

const REPO = 'https://github.com/immmm-design/PerkPulse'

/** A route handler that sets a cookie, so it needs a plain link: a full load and no prefetch. */
export function DemoLink({ children, className = 'btn btn-ink' }: { children: ReactNode; className?: string }) {
  return <a href="/demo" className={className}>{children}</a>
}

export default function SiteShell({ children }: { children: ReactNode }) {
  return (
    <>
      <header className="border-b border-rule bg-white pt-[env(safe-area-inset-top)]">
        <div className="page-pad flex h-[68px] items-center justify-between gap-4">
          <Link href="/" aria-label="PerkPulse home" className="flex items-center py-2"><Logo /></Link>
          <nav aria-label="Main" className="flex items-center gap-1 sm:gap-3">
            {accountsEnabled && <Link href="/pricing" className="btn btn-quiet no-underline max-sm:hidden">Pricing</Link>}
            {accountsEnabled && <Link href="/login" className="btn btn-quiet no-underline">Sign in</Link>}
            <DemoLink>Open the demo</DemoLink>
          </nav>
        </div>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="border-t border-rule bg-white">
        <div className="page-pad flex flex-col gap-5 py-9 text-[15px] text-ink-soft md:flex-row md:items-start md:justify-between">
          <p className="max-w-[56ch]">
            PerkPulse isn’t affiliated with any card issuer. Issuers change credits without much notice, so check the terms in your card’s app before you count on one.
          </p>
          <nav aria-label="Footer" className="flex flex-wrap gap-x-6">
            {accountsEnabled && <Link href="/pricing" className="flex min-h-[44px] items-center hover:text-ink">Pricing</Link>}
            <Link href="/privacy" className="flex min-h-[44px] items-center hover:text-ink">Privacy</Link>
            <Link href="/terms" className="flex min-h-[44px] items-center hover:text-ink">Terms</Link>
            <a href={REPO} className="flex min-h-[44px] items-center hover:text-ink">Source code</a>
          </nav>
        </div>
      </footer>
    </>
  )
}
