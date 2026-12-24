'use client'

import { useMemo, useState } from 'react'
import { rankCards, rateLabel } from '@/lib/advisor'
import { demoWallet } from '@/lib/demo'
import { buildLedger, money } from '@/lib/ledger'
import { useToday } from '@/lib/useToday'
import type { Category } from '@/lib/types'
import CardArt from '../CardArt'

const PURCHASES: { label: string; text: string; category: Category; amount: number }[] = [
  { label: 'Dinner at a Resy spot', text: 'resy dinner', category: 'dining', amount: 90 },
  { label: 'Weekly groceries', text: 'groceries', category: 'groceries', amount: 140 },
  { label: 'Concert tickets', text: 'stubhub concert', category: 'entertainment', amount: 180 },
  { label: 'Filling up', text: 'gas station', category: 'gas', amount: 55 },
]

export default function TryAdvisor() {
  const today = useToday()
  const [index, setIndex] = useState(0)
  const purchase = PURCHASES[index]
  const wallet = useMemo(() => (today ? demoWallet(today) : null), [today])
  const ledger = useMemo(() => (wallet && today ? buildLedger(wallet, today) : null), [wallet, today])
  const best = wallet && ledger ? rankCards({
    ...purchase, lines: ledger.lines, settings: wallet.settings, pointValue: 1, cardIds: ledger.cards.map(c => c.card.id),
  })[0] : null

  return (
    <div className="grid items-center gap-x-14 gap-y-7 md:grid-cols-[1fr_1.1fr]">
      <div role="group" aria-label="Pick a purchase" className="grid gap-2">
        {PURCHASES.map((p, i) => (
          <button key={p.label} type="button" aria-pressed={i === index} onClick={() => setIndex(i)}
            className={`num flex min-h-[56px] items-center justify-between rounded-lg border px-5 text-left text-[17px] ${i === index ? 'border-ink bg-ink font-semibold text-white' : 'border-ink/25 bg-white hover:border-ink'}`}>
            {p.label}<span>{money(p.amount)}</span>
          </button>
        ))}
      </div>
      <div className="min-h-[300px]" aria-live="polite">
        {best && (
          <>
            <CardArt card={best.card} className="max-w-[300px] shadow-[0_14px_28px_-14px_rgb(15_42_33/0.6)]" />
            <p className="wide mt-5 text-[24px] font-bold">Use {best.card.short}</p>
            <p className="num text-[17px]">
              {best.credits.map(c => `${money(c.covers)} from the ${c.line.benefit.name}, plus `)}{money(best.rewards)} in rewards at {rateLabel(best)}.
            </p>
          </>
        )}
      </div>
    </div>
  )
}
