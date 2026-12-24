import { describe, expect, it } from 'vitest'
import { demoWallet } from '@/lib/demo'
import { buildLedger, buildPlan, daysText, listOf, money } from '@/lib/ledger'
import { benefit, holds, used, wallet } from './helpers'

describe('buildLedger', () => {
  it('gives an annual credit the whole year, not the current month', () => {
    const l = buildLedger(wallet({ cards: [holds('chase_sapphire_reserve')] }), '2026-05-10')
    expect(l.lines.find(x => x.benefit.id === 'csr_edit_annual')!.now!.end).toBe('2026-12-31')
  })

  it('uses the renewal month for cardmember-year credits', () => {
    const l = buildLedger(wallet({
      cards: [holds('chase_sapphire_reserve')], settings: { chase_sapphire_reserve: { renewal_month: '4' } },
    }), '2026-05-10')
    expect(l.lines.find(x => x.benefit.id === 'csr_travel_annual')!.now!.end).toBe('2027-03-31')
  })

  it('totals only the soonest deadline', () => {
    const l = buildLedger(wallet({ cards: [holds('amex_gold')], usage: [used('amex_uber_monthly', '2026-05-02', 10)] }), '2026-05-10')
    expect(l.next).toMatchObject({ date: '2026-05-31', daysLeft: 21, total: 17 })
  })

  it('leaves out paused cards', () => {
    expect(buildLedger(wallet({ cards: [{ ...holds('amex_gold'), active: false }] }), '2026-05-10').lines).toHaveLength(0)
  })

  it('counts captured and missed value over the trailing year', () => {
    const l = buildLedger(wallet({
      cards: [holds('amex_blue_cash_preferred', '2026-03-01')],
      usage: [used('amex_bcp_disney_monthly', '2026-03-05', 10), used('amex_bcp_disney_monthly', '2026-04-05', 4)],
    }), '2026-06-15')
    // March used, April $6 short, May missed. Months before March were never tracked.
    expect(l.year).toEqual({ captured: 14, missed: 16, fees: 95 })
  })

  it('does not count use from before the trailing year', () => {
    const l = buildLedger(wallet({
      cards: [holds('chase_sapphire_reserve')], usage: [used('csr_edit_annual', '2025-02-01', 250), used('csr_edit_annual', '2025-08-01', 250)],
    }), '2026-06-15')
    expect(l.year.captured).toBe(250)
  })

  it('shows twelve months on the timeline', () => {
    const { range } = buildLedger(wallet(), '2026-01-31')
    expect(range).toEqual({ from: '2025-05-01', to: '2026-04-30' })
  })

  it('tracks custom one-time credits, then lets them go', () => {
    const w = wallet({ cards: [holds('amex_gold')], custom: [benefit({ id: 'c1', custom: true, cadence: 'once', amount: 20, startsOn: '2026-05-01', endsOn: '2026-05-20' })] })
    expect(buildLedger(w, '2026-05-10').open.some(x => x.benefit.id === 'c1')).toBe(true)
    expect(buildLedger(w, '2026-05-21').open.some(x => x.benefit.id === 'c1')).toBe(false)
  })
})

describe('buildPlan', () => {
  it('puts every open dining credit into one errand', () => {
    const plan = buildPlan(buildLedger(wallet({ cards: [holds('amex_gold')] }), '2026-05-10'))
    const dining = plan.find(s => s.title === 'Eat out once')!
    expect(dining.benefitIds).toEqual(['amex_dining_monthly', 'amex_dunkin_monthly', 'amex_resy_semiannual'])
    expect(dining.total).toBe(67)
    expect(dining.daysLeft).toBe(21)
  })
})

describe('demoWallet', () => {
  // Every day of a leap year and the year after: the demo must look alive whenever someone opens it.
  const days = Array.from({ length: 731 }, (_, i) => new Date(Date.UTC(2028, 0, 1 + i)).toISOString().slice(0, 10))

  it('is never empty, never in the future, and always has something due', () => {
    for (const today of days) {
      const w = demoWallet(today)
      const l = buildLedger(w, today)
      expect(w.usage.every(u => u.date <= today), today).toBe(true)
      expect(l.next, today).not.toBeNull()
      expect(l.next!.total, today).toBeGreaterThan(0)
      expect(l.year.captured, today).toBeGreaterThan(700)
      expect(l.year.missed, today).toBeGreaterThan(50)
      expect(l.lines.flatMap(x => x.timeline).some(p => p.state === 'untracked'), today).toBe(false)
    }
  })
})

describe('formatting', () => {
  it('reads naturally', () => {
    expect([money(7), money(7.5), money(1250)]).toEqual(['$7', '$7.50', '$1,250'])
    expect([daysText(0), daysText(1), daysText(9)]).toEqual(['Ends today', '1 day left', '9 days left'])
    expect([listOf([]), listOf(['a']), listOf(['a', 'b']), listOf(['a', 'b', 'c'])]).toEqual(['', 'a', 'a and b', 'a, b and c'])
  })
})
