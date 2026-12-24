import { addDays, differenceInCalendarDays, format, max, min, parseISO } from 'date-fns'
import type { Benefit, Cadence, ISODate, UsageEntry } from './types'

/** A credit counts as expiring once this many days (or fewer) are left. */
export const EXPIRING_DAYS = 10

const SPAN_MONTHS: Partial<Record<Cadence, number>> = {
  monthly: 1, quarterly: 3, semiannual: 6, annual: 12, anniversary: 12,
}

export interface Period {
  start: ISODate
  end: ISODate
}

export type PeriodState =
  | 'captured'   // fully used
  | 'open'       // running, with value left
  | 'expiring'   // running, with value left and almost out of time
  | 'partial'    // over, some value lost
  | 'missed'     // over, all value lost
  | 'upcoming'   // hasn't started
  | 'untracked'  // over before the card was added, so we can't say

export interface PeriodReading extends Period {
  state: PeriodState
  /** Null for tasks and offers, which have no dollar value. */
  amount: number | null
  used: number
  left: number
  daysLeft: number
}

export const iso = (d: Date): ISODate => format(d, 'yyyy-MM-dd')

/**
 * The reset window that contains `on`.
 *
 * Every repeating cadence is the same problem: windows of N months, counted from an
 * offset. Only `anniversary` has a non-zero offset, the card's renewal month (1-12).
 */
export function periodFor(benefit: Benefit, on: ISODate, renewalMonth = 1): Period | null {
  if (benefit.cadence === 'once') {
    return benefit.endsOn ? { start: benefit.startsOn ?? benefit.endsOn, end: benefit.endsOn } : null
  }
  const span = SPAN_MONTHS[benefit.cadence]
  if (!span) return null

  const date = parseISO(on)
  const offset = benefit.cadence === 'anniversary' ? renewalMonth - 1 : 0
  const startMonth = Math.floor((date.getMonth() - offset) / span) * span + offset
  return {
    start: iso(new Date(date.getFullYear(), startMonth, 1)),
    end: iso(new Date(date.getFullYear(), startMonth + span, 0)),
  }
}

/** Every reset window that overlaps `from`..`to`, oldest first. */
export function periodsBetween(benefit: Benefit, from: ISODate, to: ISODate, renewalMonth = 1): Period[] {
  if (benefit.cadence === 'once') {
    const only = periodFor(benefit, from, renewalMonth)
    return only && only.end >= from && only.start <= to ? [only] : []
  }
  const periods: Period[] = []
  let period = periodFor(benefit, from, renewalMonth)
  while (period && period.start <= to) {
    periods.push(period)
    period = periodFor(benefit, iso(addDays(parseISO(period.end), 1)), renewalMonth)
  }
  return periods
}

/** What the credit is worth in this window, including any one-month bonus that falls inside it. */
export function amountIn(benefit: Benefit, period: Period): number | null {
  if (benefit.amount === null) return null
  if (!benefit.bonus) return benefit.amount
  const start = parseISO(period.start)
  const span = SPAN_MONTHS[benefit.cadence] ?? 1
  const monthsIn = (benefit.bonus.month - 1 - start.getMonth() + 12) % 12
  return benefit.amount + (monthsIn < span ? benefit.bonus.amount : 0)
}

const cents = (n: number) => Math.round(n * 100) / 100

export function readPeriod(
  benefit: Benefit, period: Period, usage: UsageEntry[], today: ISODate, trackedSince: ISODate,
): PeriodReading {
  const entries = usage.filter(u => u.benefitId === benefit.id && u.date >= period.start && u.date <= period.end)
  const amount = amountIn(benefit, period)
  const logged = cents(entries.reduce((sum, u) => sum + u.amount, 0))
  const used = amount === null ? 0 : Math.min(logged, amount)
  const done = amount === null ? entries.length > 0 : used >= amount
  const daysLeft = differenceInCalendarDays(parseISO(period.end), parseISO(today))

  let state: PeriodState
  if (done) state = 'captured'
  else if (period.start > today) state = 'upcoming'
  else if (daysLeft >= 0) state = daysLeft <= EXPIRING_DAYS ? 'expiring' : 'open'
  else if (period.end < trackedSince) state = 'untracked'
  else state = used > 0 ? 'partial' : 'missed'

  return { ...period, state, amount, used, left: amount === null ? 0 : cents(amount - used), daysLeft }
}

/** Where a window sits inside a date range, as percentages. Used to draw the timeline. */
export function placeIn(period: Period, from: ISODate, to: ISODate): { left: number; width: number } {
  const start = parseISO(from)
  const total = differenceInCalendarDays(parseISO(to), start) + 1
  const a = max([start, parseISO(period.start)])
  const b = min([parseISO(to), parseISO(period.end)])
  return {
    left: (differenceInCalendarDays(a, start) / total) * 100,
    width: ((differenceInCalendarDays(b, a) + 1) / total) * 100,
  }
}
