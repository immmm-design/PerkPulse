import { addDays, addMonths, endOfMonth, format, parseISO, startOfMonth, subMonths, subYears } from 'date-fns'
import { BENEFITS, getCard } from './catalog'
import { iso, periodFor, periodsBetween, readPeriod, type PeriodReading } from './periods'
import type { Benefit, Card, ISODate, Theme, UserCard, WalletData } from './types'

/** One credit on one card, with its current window and its recent history. */
export interface Line {
  benefit: Benefit
  card: Card
  userCard: UserCard
  /** Null for offers that never reset. */
  now: PeriodReading | null
  /** Windows inside the timeline range, oldest first. */
  timeline: PeriodReading[]
}

export interface CardSummary {
  card: Card
  userCard: UserCard
  captured: number
  missed: number
  left: number
}

export interface Ledger {
  today: ISODate
  range: { from: ISODate; to: ISODate }
  lines: Line[]
  /** Lines with something still to use or do, soonest deadline first. */
  open: Line[]
  /** The soonest deadline that has money on it. */
  next: { date: ISODate; daysLeft: number; total: number; lines: Line[] } | null
  /** Trailing twelve months. */
  year: { captured: number; missed: number; fees: number }
  cards: CardSummary[]
}

const MONTHS_BACK = 8
const MONTHS_AHEAD = 3

export const isActionable = (r: PeriodReading | null): r is PeriodReading =>
  r !== null && (r.state === 'open' || r.state === 'expiring')

export function renewalMonth(wallet: WalletData, cardId: string): number | null {
  const n = Number(wallet.settings[cardId]?.renewal_month)
  return n >= 1 && n <= 12 ? n : null
}

/** Soonest deadline first, then the larger amount. */
export function byUrgency(a: Line, b: Line): number {
  return (a.now?.daysLeft ?? Infinity) - (b.now?.daysLeft ?? Infinity) || (b.now?.left ?? 0) - (a.now?.left ?? 0)
}

export function buildLedger(wallet: WalletData, today: ISODate): Ledger {
  const now = parseISO(today)
  const range = {
    from: iso(startOfMonth(subMonths(now, MONTHS_BACK))),
    to: iso(endOfMonth(addMonths(now, MONTHS_AHEAD))),
  }
  const yearAgo = iso(subYears(now, 1))
  const catalog = [...BENEFITS, ...wallet.custom]

  const lines: Line[] = []
  const cards: CardSummary[] = []

  for (const userCard of wallet.cards) {
    const card = getCard(userCard.cardId)
    if (!card || !userCard.active) continue
    const renews = renewalMonth(wallet, card.id) ?? 1
    const summary: CardSummary = { card, userCard, captured: 0, missed: 0, left: 0 }

    for (const benefit of catalog.filter(b => b.cardId === card.id)) {
      const read = (p: { start: ISODate; end: ISODate }) => readPeriod(benefit, p, wallet.usage, today, userCard.addedAt)
      const current = periodFor(benefit, today, renews)
      const reading = current ? read(current) : null

      // An ended one-off stays on the timeline but is no longer something to act on.
      lines.push({
        benefit, card, userCard, now: reading,
        timeline: periodsBetween(benefit, range.from, range.to, renews).map(read),
      })

      for (const p of periodsBetween(benefit, yearAgo, today, renews).map(read)) {
        // The oldest window can straddle the cut-off, so only count what was used after it.
        const recent = wallet.usage.reduce((sum, u) =>
          u.benefitId === benefit.id && u.date > yearAgo && u.date >= p.start && u.date <= p.end ? sum + u.amount : sum, 0)
        summary.captured += Math.min(p.used, recent)
        if (p.state === 'missed' || p.state === 'partial') summary.missed += p.left
      }
      if (isActionable(reading)) summary.left += reading.left
    }
    cards.push(summary)
  }

  const open = lines.filter(l => isActionable(l.now)).sort(byUrgency)
  const soonest = open.find(l => l.now!.left > 0)?.now
  const due = soonest ? open.filter(l => l.now!.end === soonest.end && l.now!.left > 0) : []

  return {
    today, range, lines, open, cards,
    next: soonest
      ? { date: soonest.end, daysLeft: soonest.daysLeft, lines: due, total: due.reduce((s, l) => s + l.now!.left, 0) }
      : null,
    year: {
      captured: cards.reduce((s, c) => s + c.captured, 0),
      missed: cards.reduce((s, c) => s + c.missed, 0),
      fees: cards.reduce((s, c) => s + c.card.fee, 0),
    },
  }
}

// ── Plan ────────────────────────────────────────────────────────────────────

export interface PlanStep {
  title: string
  detail: string
  benefitIds: string[]
  total: number
  daysLeft: number
}

const STEP_TITLE: Record<Theme, string> = {
  dining: 'Eat out once',
  rides: 'Take a ride or order in',
  travel: 'Book your next trip',
  subscriptions: 'Move a subscription over',
  tickets: 'Buy tickets to something',
  shopping: 'Buy something you already need',
  wellness: 'Use your gym credit',
  task: 'Take two minutes in the app',
  other: 'Use what’s left',
}

/** Groups open credits into as few errands as possible, soonest deadline first. */
export function buildPlan(ledger: Ledger, limit = 4): PlanStep[] {
  const groups = new Map<Theme, Line[]>()
  for (const line of ledger.open) {
    const { theme } = line.benefit
    groups.set(theme, [...(groups.get(theme) ?? []), line])
  }
  return [...groups].map(([theme, lines]) => ({
    title: STEP_TITLE[theme],
    detail: listOf(lines.map(l => `${l.card.short} ${lowerFirst(l.benefit.name)}`)),
    benefitIds: lines.map(l => l.benefit.id),
    total: lines.reduce((s, l) => s + l.now!.left, 0),
    daysLeft: Math.min(...lines.map(l => l.now!.daysLeft)),
  })).sort((a, b) => a.daysLeft - b.daysLeft || b.total - a.total).slice(0, limit)
}

// ── Formatting ──────────────────────────────────────────────────────────────

/** "Dining credit" -> "dining credit", but leaves brand names ("Resy", "CLEAR+", "Uber Cash") alone. */
function lowerFirst(name: string): string {
  return /^(Dining|Hotel|Travel|Digital|Airline|Activate|Review)\b/.test(name) ? name[0].toLowerCase() + name.slice(1) : name
}

export function listOf(items: string[]): string {
  if (items.length < 2) return items[0] ?? ''
  return `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`
}

export function money(n: number): string {
  const whole = Number.isInteger(n)
  return n.toLocaleString('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: whole ? 0 : 2, maximumFractionDigits: whole ? 0 : 2 })
}

export function daysText(n: number): string {
  if (n < 0) return 'Ended'
  if (n === 0) return 'Ends today'
  return n === 1 ? '1 day left' : `${n} days left`
}

export const longDate = (d: ISODate) => format(parseISO(d), 'MMMM d')
/** The day after a window closes, when the next one opens. */
export const resetDay = (end: ISODate) => format(addDays(parseISO(end), 1), 'MMM d')
export const shortDate = (d: ISODate) => format(parseISO(d), 'MMM d')
