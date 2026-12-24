'use client'

import { CalendarDays, CircleUserRound, CreditCard, LayoutDashboard, ListChecks, Wallet } from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import Logo from './Logo'
import { useWallet } from './WalletProvider'

const TABS = [
  { href: '/dashboard', label: 'Overview',   icon: LayoutDashboard },
  { href: '/benefits',  label: 'Credits',    icon: ListChecks },
  { href: '/reminders', label: 'Deadlines',  icon: CalendarDays },
  { href: '/advisor',   label: 'Which card', icon: CreditCard },
  { href: '/cards',     label: 'Wallet',     icon: Wallet },
]

export function AppHeader() {
  const pathname = usePathname()
  const { demo } = useWallet()
  return (
    <header className="sticky top-0 z-30 border-b border-rule bg-white pt-[env(safe-area-inset-top)]">
      <div className="page-pad flex h-16 items-center justify-between gap-6">
        <Link href="/dashboard" aria-label="PerkPulse overview" className="flex items-center py-2"><Logo /></Link>
        <nav aria-label="Main" className="hidden h-full flex-1 gap-1 md:flex">
          {TABS.map(t => (
            <Link
              key={t.href} href={t.href} aria-current={pathname === t.href ? 'page' : undefined}
              className={`flex items-center border-b-[3px] px-3 pt-[3px] text-[15px] ${pathname === t.href ? 'border-ink font-semibold' : 'border-transparent text-ink-soft hover:text-ink'}`}
            >{t.label}</Link>
          ))}
        </nav>
        <Link href="/account" aria-current={pathname === '/account' ? 'page' : undefined} className="btn btn-quiet -mr-2 no-underline">
          <CircleUserRound size={20} strokeWidth={1.75} aria-hidden />
          <span className="max-sm:sr-only">{demo ? 'Demo' : 'Account'}</span>
        </Link>
      </div>
    </header>
  )
}

export function BottomNav() {
  const pathname = usePathname()
  return (
    <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-30 border-t border-rule bg-white pb-[env(safe-area-inset-bottom)] md:hidden">
      <ul className="grid grid-cols-5">
        {TABS.map(({ href, label, icon: Icon }) => {
          const here = pathname === href
          return (
            <li key={href}>
              <Link href={href} aria-current={here ? 'page' : undefined}
                className={`narrow flex h-16 flex-col items-center justify-center gap-1 text-[13px] ${here ? 'font-semibold text-ink' : 'text-ink-soft'}`}>
                <span className={`rounded-full px-4 py-0.5 ${here ? 'bg-mint' : ''}`}><Icon size={21} strokeWidth={here ? 2.1 : 1.75} aria-hidden /></span>
                {label}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}

export function DemoBar() {
  const { demo, resetDemo } = useWallet()
  if (!demo) return null
  return (
    <aside aria-label="Demo" className="bg-ink text-white">
      <div className="page-pad flex min-h-[44px] items-center justify-between gap-x-6 text-[14px]">
        <p>Sample wallet<span className="max-sm:hidden">. Change anything you like, it stays in this browser.</span></p>
        <div className="flex gap-5">
          <button type="button" onClick={resetDemo} className="min-h-[44px] underline underline-offset-4">Start over</button>
          {/* A route handler that clears a cookie, so a full page load and no prefetch. */}
          <a href="/demo/exit" className="flex min-h-[44px] items-center underline underline-offset-4">Leave demo</a>
        </div>
      </div>
    </aside>
  )
}
