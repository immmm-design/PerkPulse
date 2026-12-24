import { Check } from 'lucide-react'
import type { ReactNode } from 'react'

const INCLUDED = [
  'Every credit and deadline for as many cards as you carry',
  'The best card for each purchase, counting open credits',
  'Calendar reminders a week before each deadline',
  'Your own credits and one-time offers',
  'Your wallet on every device you sign in on',
]

export default function Plan({ children }: { children: ReactNode }) {
  return (
    <div className="panel p-6 sm:p-8">
      <p><span className="wide num text-[44px] font-bold leading-none">$1.99</span> <span className="text-[17px] text-ink-soft">a month</span></p>
      <p className="mt-2 text-ink-soft">The first 30 days are free, with no payment card.</p>
      <ul className="my-6 space-y-2.5">
        {INCLUDED.map(i => <li key={i} className="flex gap-3"><Check size={20} className="mt-0.5 shrink-0" aria-hidden />{i}</li>)}
      </ul>
      {children}
    </div>
  )
}
