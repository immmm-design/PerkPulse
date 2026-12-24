import { addDays, addMonths, differenceInCalendarDays, parseISO, startOfMonth, subMonths } from 'date-fns'
import { BENEFITS } from './catalog'
import { amountIn, iso, periodsBetween } from './periods'
import type { ISODate, UsageEntry, WalletData } from './types'

/**
 * Share of each window that gets used, newest first: index 0 is the current window.
 * Patterns repeat, so the sample wallet looks lived-in on any date.
 */
const HABITS: Record<string, number[]> = {
  amex_uber_monthly:       [0, 1, 1, 1, 0.82, 1, 1, 0, 1, 1, 1, 1, 1],
  amex_dining_monthly:     [1, 1, 0, 1, 1, 1, 0, 1, 1, 0, 1, 1, 1],
  amex_dunkin_monthly:     [0, 0.7, 0, 1, 0, 0, 1, 0, 0.7, 1, 0, 0, 1],
  amex_resy_semiannual:    [0.56, 1, 1],
  amex_bcp_disney_monthly: [1],
  csr_travel_annual:       [1],
  csr_edit_annual:         [0.5, 1],
  csr_dining_semiannual:   [0.62, 1, 0],
  csr_stubhub_semiannual:  [0, 1, 0.4],
  chase_freedom_flex_quarterly: [0, 1, 1, 0, 1],
}

const CARD_IDS = ['amex_gold', 'chase_sapphire_reserve', 'amex_blue_cash_preferred', 'chase_freedom_flex']

/** A sample wallet with a year of history that ends today, whatever today is. */
export function demoWallet(today: ISODate): WalletData {
  const now = parseISO(today)
  const since = iso(startOfMonth(subMonths(now, 13)))
  const renews = addMonths(now, -5).getMonth() + 1
  const usage: UsageEntry[] = []

  for (const benefit of BENEFITS.filter(b => HABITS[b.id])) {
    const habit = HABITS[benefit.id]
    const month = benefit.cardId === 'chase_sapphire_reserve' ? renews : 1
    periodsBetween(benefit, since, today, month).reverse().forEach((period, i) => {
      const share = habit[i % habit.length]
      if (share === 0) return
      const amount = Math.round((amountIn(benefit, period) ?? 0) * share)
      // Spread purchases through the window, but never in the future.
      const last = period.end < today ? period.end : today
      const span = differenceInCalendarDays(parseISO(last), parseISO(period.start))
      const date = iso(addDays(parseISO(period.start), Math.round(span * (0.25 + ((i * 7) % 5) * 0.12))))
      usage.push({ id: `demo_${benefit.id}_${period.start}`, benefitId: benefit.id, cardId: benefit.cardId, date, amount })
    })
  }

  return {
    cards: CARD_IDS.map(cardId => ({ id: `demo_${cardId}`, cardId, active: true, addedAt: since })),
    usage,
    settings: { chase_sapphire_reserve: { renewal_month: String(renews) } },
    custom: [],
  }
}
