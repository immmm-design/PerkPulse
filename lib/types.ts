/** Calendar date in the user's own time zone, `yyyy-MM-dd`. Never a UTC timestamp. */
export type ISODate = string

export type Category =
  | 'dining' | 'groceries' | 'flights' | 'hotels' | 'transit' | 'gas'
  | 'streaming' | 'drugstores' | 'entertainment' | 'online' | 'home' | 'other'

/**
 * How often a credit resets.
 * `annual` follows the calendar year, `anniversary` follows the card's renewal month,
 * `once` runs to a fixed end date, and `ongoing` never expires.
 */
export type Cadence =
  | 'monthly' | 'quarterly' | 'semiannual' | 'annual' | 'anniversary' | 'once' | 'ongoing'

export type Theme =
  | 'dining' | 'rides' | 'travel' | 'subscriptions' | 'tickets' | 'shopping' | 'wellness' | 'task' | 'other'

export interface EarnRate {
  category: Category
  rate: number
  /** Shown whenever this rate is quoted, e.g. "Booked through Chase Travel". */
  condition?: string
}

export interface CardArtSpec {
  base: string
  line: string
  text: string
  pattern: 'rosette' | 'waves' | 'weave'
  petals: number
  depth: number
  x: number
  y: number
}

export interface Card {
  id: string
  issuer: string
  name: string
  short: string
  fee: number
  earn: { unit: 'points' | 'cash'; base: number; baseNote?: string; rates: EarnRate[]; footnote?: string }
  /** Cards where the owner picks their own bonus category. */
  choice?: { rate: number; options: { value: string; label: string; categories: Category[] }[] }
  art: CardArtSpec
  /** Month the fee, credits and rates were last checked against a published source. */
  checked?: string
}

export interface Benefit {
  id: string
  cardId: string
  name: string
  /** `credit` has a dollar value, `task` is something to do each period, `offers` is a rotating list. */
  kind: 'credit' | 'task' | 'offers'
  amount: number | null
  /** Extra value in one calendar month (1-12). */
  bonus?: { month: number; amount: number }
  cadence: Cadence
  startsOn?: ISODate
  endsOn?: ISODate
  where: string
  enroll: boolean
  theme: Theme
  note: string
  /** Lower-case words that identify the merchant in free text. */
  merchants?: string[]
  categories?: Category[]
  custom?: boolean
}

export interface UserCard {
  id: string
  cardId: string
  nickname?: string
  active: boolean
  addedAt: ISODate
}

export interface UsageEntry {
  id: string
  benefitId: string
  cardId: string
  date: ISODate
  amount: number
  note?: string
}

/** cardId -> key -> value. Keys in use: `renewal_month` (1-12) and `selected_category`. */
export type CardSettings = Record<string, Record<string, string>>

export interface WalletData {
  cards: UserCard[]
  usage: UsageEntry[]
  settings: CardSettings
  custom: Benefit[]
}

export const EMPTY_WALLET: WalletData = { cards: [], usage: [], settings: {}, custom: [] }
