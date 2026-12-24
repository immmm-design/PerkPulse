'use client'

import { useMemo, useState } from 'react'
import { demoWallet } from '@/lib/demo'
import { buildLedger, daysText, longDate, money, type Line } from '@/lib/ledger'
import type { UsageEntry } from '@/lib/types'
import { useToday } from '@/lib/useToday'
import Timeline from '../Timeline'

const SHOWN = ['amex_uber_monthly', 'amex_dunkin_monthly', 'amex_resy_semiannual', 'csr_travel_annual', 'csr_dining_semiannual', 'csr_stubhub_semiannual']

/** The real timeline component on the sample wallet, cut down to a few credits. */
export default function HeroTimeline() {
  const today = useToday()
  const [used, setUsed] = useState<UsageEntry[]>([])

  const ledger = useMemo(() => {
    if (!today) return null
    const wallet = demoWallet(today)
    const full = buildLedger({ ...wallet, usage: [...wallet.usage, ...used] }, today)
    const keep = (l: Line) => SHOWN.includes(l.benefit.id)
    const open = full.open.filter(l => keep(l) && l.now!.left > 0)
    const end = open[0]?.now?.end
    const due = open.filter(l => l.now!.end === end)
    return {
      ...full, open, lines: full.lines.filter(keep),
      next: end ? { date: end, daysLeft: due[0].now!.daysLeft, lines: due, total: due.reduce((s, l) => s + l.now!.left, 0) } : null,
    }
  }, [today, used])

  return (
    <div className="panel min-h-[600px] p-4 shadow-[0_24px_48px_-28px_rgb(15_42_33/0.45)] sm:p-6 md:min-h-[452px]">
      {ledger && (
        <>
          <p className="wide num text-[19px] font-semibold sm:text-[21px]" role="status">
            {ledger.next
              ? <>{money(ledger.next.total)} to use by {longDate(ledger.next.date)}. <span className="whitespace-nowrap">{daysText(ledger.next.daysLeft)}.</span></>
              : 'Everything’s used.'}
          </p>
          <Timeline ledger={ledger} onUse={line => setUsed(u => [...u, {
            id: `hero_${u.length}`, benefitId: line.benefit.id, cardId: line.card.id, date: ledger.today, amount: line.now!.left,
          }])} />
        </>
      )}
    </div>
  )
}
