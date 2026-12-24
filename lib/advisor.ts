import { getCard } from './catalog'
import { isActionable, type Line } from './ledger'
import type { Card, CardSettings, Category } from './types'

/** Words that place a purchase in a category. Longer matches win, so "whole foods" beats "food". */
const KEYWORDS: Record<Exclude<Category, 'other'>, string[]> = {
  dining: ['restaurant', 'dinner', 'lunch', 'breakfast', 'brunch', 'cafe', 'coffee', 'pizza', 'sushi', 'burger', 'burgers', 'taco', 'tacos',
    'bar', 'drinks', 'takeout', 'food', 'starbucks', 'chipotle', 'mcdonalds', 'dunkin', 'resy', 'opentable', 'doordash', 'grubhub',
    'uber eats', 'cheesecake factory', 'five guys', 'eating out', 'dining'],
  groceries: ['grocery', 'groceries', 'supermarket', 'whole foods', 'trader joes', 'kroger', 'safeway', 'publix', 'aldi', 'wegmans', 'h-e-b', 'instacart', 'food shopping'],
  flights: ['flight', 'flights', 'airfare', 'airline', 'plane ticket', 'plane tickets', 'delta', 'united', 'southwest', 'jetblue', 'american airlines', 'fly'],
  hotels: ['hotel', 'hotels', 'motel', 'resort', 'marriott', 'hilton', 'hyatt', 'airbnb', 'vrbo', 'hotel stay', 'vacation', 'trip'],
  transit: ['uber', 'lyft', 'taxi', 'cab', 'train', 'subway', 'bus', 'amtrak', 'parking', 'toll', 'rideshare', 'metro'],
  gas: ['gas', 'fuel', 'gas station', 'ev charging', 'charging', 'shell', 'chevron', 'exxon', 'mobil', 'bp', 'filling up', 'tesla supercharger'],
  streaming: ['netflix', 'spotify', 'hulu', 'disney+', 'disney plus', 'hbo', 'hbo max', 'apple tv', 'peacock', 'paramount+', 'youtube premium', 'youtube tv', 'streaming'],
  drugstores: ['pharmacy', 'drugstore', 'walgreens', 'cvs', 'rite aid', 'prescription'],
  entertainment: ['concert', 'concert tickets', 'movie', 'movies', 'theater', 'theatre', 'ticket', 'tickets', 'festival', 'museum', 'zoo', 'game tickets', 'stubhub', 'ticketmaster', 'show'],
  online: ['amazon', 'ebay', 'etsy', 'online', 'online order', 'website', 'shein', 'temu'],
  home: ['home depot', 'lowes', 'ikea', 'furniture', 'hardware', 'paint', 'home improvement'],
}

const normalize = (text: string) => ` ${text.toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9+\- ]+/g, ' ').replace(/\s+/g, ' ')} `

export function mentions(text: string, word: string): boolean {
  return normalize(text).includes(normalize(word))
}

/** Whole-word matching: "Vegas" isn't gas, and "barber" isn't a bar. */
export function detectCategory(text: string): Category {
  let best: { category: Category; length: number } = { category: 'other', length: 0 }
  for (const [category, words] of Object.entries(KEYWORDS) as [Category, string[]][]) {
    for (const word of words) {
      if (word.length > best.length && mentions(text, word)) best = { category, length: word.length }
    }
  }
  return best.category
}

export interface Pick {
  card: Card
  rate: number
  unit: 'points' | 'cash'
  /** Cash value of the rewards per $100 spent. */
  percent: number
  condition?: string
  footnote?: string
  rewards: number
  /** Credits on this card that this exact merchant triggers. */
  credits: { line: Line; covers: number }[]
  /** Credits in the same category that only work at certain places. */
  maybe: Line[]
  total: number
  needsChoice: boolean
}

export interface AdvisorInput {
  category: Category
  amount: number
  text?: string
  lines: Line[]
  cardIds: string[]
  settings: CardSettings
  /** What one point is worth, in cents. */
  pointValue: number
}

function rateFor(card: Card, category: Category, settings: CardSettings) {
  let best = { rate: card.earn.base, condition: card.earn.baseNote as string | undefined }
  for (const r of card.earn.rates) {
    if (r.category === category && r.rate > best.rate) best = { rate: r.rate, condition: r.condition }
  }
  const chosen = card.choice?.options.find(o => o.value === settings[card.id]?.selected_category)
  if (card.choice && chosen?.categories.includes(category) && card.choice.rate > best.rate) {
    best = { rate: card.choice.rate, condition: `Your chosen category: ${chosen.label}` }
  }
  return { ...best, needsChoice: Boolean(card.choice && !chosen) }
}

/** Ranks the wallet for one purchase by what comes back: rewards plus any credit it uses up. */
export function rankCards({ category, amount, text = '', lines, cardIds, settings, pointValue }: AdvisorInput): Pick[] {
  const picks = cardIds.flatMap(id => {
    const card = getCard(id)
    if (!card) return []
    const { rate, condition, needsChoice } = rateFor(card, category, settings)
    const percent = card.earn.unit === 'points' ? rate * pointValue : rate

    let uncovered = amount
    const credits: Pick['credits'] = []
    const maybe: Line[] = []
    for (const line of lines) {
      if (line.card.id !== id || !isActionable(line.now) || line.now.left <= 0) continue
      if (text && line.benefit.merchants?.some(m => mentions(text, m))) {
        const covers = Math.min(uncovered, line.now.left)
        if (covers > 0) credits.push({ line, covers })
        uncovered -= covers
      } else if (line.benefit.categories?.includes(category)) {
        maybe.push(line)
      }
    }
    const rewards = Math.round(amount * percent) / 100
    const total = rewards + credits.reduce((s, c) => s + c.covers, 0)
    return [{ card, rate, unit: card.earn.unit, percent, condition, footnote: card.earn.footnote, rewards, credits, maybe, total, needsChoice }]
  })
  return picks.sort((a, b) => b.total - a.total || b.percent - a.percent || a.card.fee - b.card.fee)
}

export function rateLabel(p: Pick): string {
  return p.unit === 'points' ? `${p.rate}x points` : `${p.rate}% back`
}
