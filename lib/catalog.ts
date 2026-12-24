import type { Benefit, Card, Category } from './types'

export const CATEGORIES: { id: Category; label: string; example: string }[] = [
  { id: 'dining',        label: 'Dining',        example: 'Dinner out' },
  { id: 'groceries',     label: 'Groceries',     example: 'Weekly groceries' },
  { id: 'flights',       label: 'Flights',       example: 'A flight' },
  { id: 'hotels',        label: 'Hotels',        example: 'A hotel stay' },
  { id: 'transit',       label: 'Rides',         example: 'An Uber' },
  { id: 'gas',           label: 'Gas',           example: 'Filling up' },
  { id: 'streaming',     label: 'Streaming',     example: 'Netflix' },
  { id: 'entertainment', label: 'Tickets',       example: 'Concert tickets' },
  { id: 'online',        label: 'Online',        example: 'An Amazon order' },
  { id: 'drugstores',    label: 'Drugstore',     example: 'A CVS run' },
  { id: 'home',          label: 'Home',          example: 'Home Depot' },
  { id: 'other',         label: 'Anything else', example: 'A dentist bill' },
]

export const CARDS: Card[] = [
  {
    id: 'amex_gold', issuer: 'American Express', name: 'American Express Gold Card', short: 'Amex Gold',
    fee: 325, checked: '2026-12',
    earn: { unit: 'points', base: 1, rates: [
      { category: 'dining', rate: 4 },
      { category: 'groceries', rate: 4, condition: 'U.S. supermarkets, not warehouse clubs' },
      { category: 'flights', rate: 3, condition: 'Booked with the airline or Amex Travel' },
    ] },
    art: { base: '#C49A3A', line: '#6E4D0C', text: '#2B1D02', pattern: 'rosette', petals: 12, depth: 0.34, x: 0.74, y: 0.5 },
  },
  {
    id: 'amex_platinum', issuer: 'American Express', name: 'American Express Platinum Card', short: 'Amex Platinum',
    fee: 895, checked: '2026-12',
    earn: { unit: 'points', base: 1, rates: [
      { category: 'flights', rate: 5, condition: 'Booked with the airline or Amex Travel' },
      { category: 'hotels', rate: 5, condition: 'Prepaid through Amex Travel' },
    ] },
    art: { base: '#C3CACC', line: '#5C6B70', text: '#151E21', pattern: 'weave', petals: 9, depth: 0.42, x: 0.62, y: 0.42 },
  },
  {
    id: 'amex_blue_cash_preferred', issuer: 'American Express', name: 'Blue Cash Preferred Card', short: 'Blue Cash Preferred',
    fee: 95, checked: '2026-12',
    earn: { unit: 'cash', base: 1, rates: [
      { category: 'groceries', rate: 6, condition: 'U.S. supermarkets, up to $6,000 a year' },
      { category: 'streaming', rate: 6, condition: 'Select U.S. streaming services' },
      { category: 'gas', rate: 3, condition: 'U.S. gas stations' },
      { category: 'transit', rate: 3 },
    ] },
    art: { base: '#8FC4E4', line: '#15506F', text: '#06283B', pattern: 'waves', petals: 5, depth: 0.5, x: 0.5, y: 0.5 },
  },
  {
    id: 'chase_sapphire_preferred', issuer: 'Chase', name: 'Chase Sapphire Preferred', short: 'Sapphire Preferred',
    fee: 95, checked: '2026-12',
    earn: { unit: 'points', base: 1, rates: [
      { category: 'dining', rate: 3 },
      { category: 'gas', rate: 3 },
      { category: 'streaming', rate: 3, condition: 'Top streaming services' },
      { category: 'flights', rate: 5, condition: 'Booked through Chase Travel, otherwise 2x' },
      { category: 'hotels', rate: 5, condition: 'Booked through Chase Travel, otherwise 2x' },
      { category: 'transit', rate: 2 },
    ] },
    art: { base: '#1D4F9C', line: '#9CC3F5', text: '#F2F7FF', pattern: 'rosette', petals: 16, depth: 0.22, x: 0.82, y: 0.3 },
  },
  {
    id: 'chase_sapphire_reserve', issuer: 'Chase', name: 'Chase Sapphire Reserve', short: 'Sapphire Reserve',
    fee: 795, checked: '2026-12',
    earn: { unit: 'points', base: 1, rates: [
      { category: 'dining', rate: 3 },
      { category: 'flights', rate: 8, condition: 'Booked through Chase Travel, 4x direct' },
      { category: 'hotels', rate: 8, condition: 'Booked through Chase Travel, 4x direct' },
    ] },
    art: { base: '#14233F', line: '#7E9CCB', text: '#EEF3FB', pattern: 'weave', petals: 14, depth: 0.3, x: 0.78, y: 0.62 },
  },
  {
    id: 'chase_freedom_flex', issuer: 'Chase', name: 'Chase Freedom Flex', short: 'Freedom Flex',
    fee: 0,
    earn: { unit: 'cash', base: 1, footnote: '5% if this falls in the quarter’s bonus category and you activated it.', rates: [
      { category: 'dining', rate: 3 },
      { category: 'drugstores', rate: 3 },
      { category: 'flights', rate: 5, condition: 'Booked through Chase Travel' },
      { category: 'hotels', rate: 5, condition: 'Booked through Chase Travel' },
    ] },
    art: { base: '#1BA0B8', line: '#05434F', text: '#021F25', pattern: 'waves', petals: 8, depth: 0.7, x: 0.5, y: 0.5 },
  },
  {
    id: 'chase_freedom_unlimited', issuer: 'Chase', name: 'Chase Freedom Unlimited', short: 'Freedom Unlimited',
    fee: 0,
    earn: { unit: 'cash', base: 1.5, rates: [
      { category: 'dining', rate: 3 },
      { category: 'drugstores', rate: 3 },
      { category: 'flights', rate: 5, condition: 'Booked through Chase Travel' },
      { category: 'hotels', rate: 5, condition: 'Booked through Chase Travel' },
    ] },
    art: { base: '#2F6FD0', line: '#C4DAFB', text: '#F5F9FF', pattern: 'waves', petals: 3, depth: 0.85, x: 0.5, y: 0.5 },
  },
  {
    id: 'capital_one_savor', issuer: 'Capital One', name: 'Capital One Savor', short: 'Savor',
    fee: 0,
    earn: { unit: 'cash', base: 1, rates: [
      { category: 'dining', rate: 3 },
      { category: 'groceries', rate: 3, condition: 'Grocery stores, not superstores' },
      { category: 'entertainment', rate: 3 },
      { category: 'streaming', rate: 3 },
    ] },
    art: { base: '#A8482C', line: '#F3BE9F', text: '#FFF4EC', pattern: 'rosette', petals: 7, depth: 0.5, x: 0.7, y: 0.7 },
  },
  {
    id: 'capital_one_venture_x', issuer: 'Capital One', name: 'Capital One Venture X', short: 'Venture X',
    fee: 395, checked: '2026-12',
    earn: { unit: 'points', base: 2, rates: [
      { category: 'hotels', rate: 10, condition: 'Booked through Capital One Travel, otherwise 2x' },
      { category: 'flights', rate: 5, condition: 'Booked through Capital One Travel, otherwise 2x' },
    ] },
    art: { base: '#20262E', line: '#8A99AB', text: '#EFF3F7', pattern: 'rosette', petals: 24, depth: 0.16, x: 0.3, y: 0.55 },
  },
  {
    id: 'capital_one_quicksilver', issuer: 'Capital One', name: 'Capital One Quicksilver', short: 'Quicksilver',
    fee: 0,
    earn: { unit: 'cash', base: 1.5, rates: [
      { category: 'hotels', rate: 5, condition: 'Booked through Capital One Travel' },
    ] },
    art: { base: '#9FB0BD', line: '#3B4E5C', text: '#0E1A22', pattern: 'waves', petals: 6, depth: 0.35, x: 0.5, y: 0.5 },
  },
  {
    id: 'boa_customized_cash', issuer: 'Bank of America', name: 'Bank of America Customized Cash Rewards', short: 'Customized Cash',
    fee: 0,
    earn: { unit: 'cash', base: 1, rates: [{ category: 'groceries', rate: 2 }] },
    choice: { rate: 3, options: [
      { value: 'gas',              label: 'Gas and EV charging',   categories: ['gas'] },
      { value: 'online_shopping',  label: 'Online shopping',       categories: ['online', 'streaming'] },
      { value: 'dining',           label: 'Dining',                categories: ['dining'] },
      { value: 'travel',           label: 'Travel',                categories: ['flights', 'hotels', 'transit'] },
      { value: 'drug_stores',      label: 'Drugstores',            categories: ['drugstores'] },
      { value: 'home_improvement', label: 'Home improvement',      categories: ['home'] },
    ] },
    art: { base: '#B3263A', line: '#F6B9C1', text: '#FFF3F4', pattern: 'weave', petals: 6, depth: 0.55, x: 0.66, y: 0.45 },
  },
  {
    id: 'citi_custom_cash', issuer: 'Citi', name: 'Citi Custom Cash Card', short: 'Custom Cash',
    fee: 0,
    earn: { unit: 'cash', base: 1, rates: (['dining', 'groceries', 'gas', 'transit', 'streaming', 'drugstores', 'home', 'entertainment'] as Category[])
      .map(category => ({ category, rate: 5, condition: 'Only on your top category each month, up to $500' })) },
    art: { base: '#0C5C8A', line: '#8FD0EF', text: '#EFF9FE', pattern: 'rosette', petals: 5, depth: 0.6, x: 0.78, y: 0.44 },
  },
  {
    id: 'citi_double_cash', issuer: 'Citi', name: 'Citi Double Cash Card', short: 'Double Cash',
    fee: 0,
    earn: { unit: 'cash', base: 2, baseNote: '1% when you buy, 1% when you pay', rates: [] },
    art: { base: '#BFD9E6', line: '#1D6A91', text: '#06293B', pattern: 'weave', petals: 4, depth: 0.7, x: 0.7, y: 0.5 },
  },
  {
    id: 'discover_it', issuer: 'Discover', name: 'Discover it Cash Back', short: 'Discover it',
    fee: 0,
    earn: { unit: 'cash', base: 1, footnote: '5% if this falls in the quarter’s bonus category and you activated it.', rates: [] },
    art: { base: '#E88A3C', line: '#7A3404', text: '#331500', pattern: 'rosette', petals: 20, depth: 0.28, x: 0.24, y: 0.34 },
  },
  {
    id: 'wells_fargo_active_cash', issuer: 'Wells Fargo', name: 'Wells Fargo Active Cash Card', short: 'Active Cash',
    fee: 0, checked: '2026-12',
    earn: { unit: 'cash', base: 2, rates: [] },
    art: { base: '#8E1F2F', line: '#F0C46A', text: '#FFF6E6', pattern: 'waves', petals: 4, depth: 0.6, x: 0.5, y: 0.5 },
  },
  {
    id: 'apple_card', issuer: 'Apple', name: 'Apple Card', short: 'Apple Card',
    fee: 0,
    earn: { unit: 'cash', base: 2, baseNote: 'With Apple Pay, 1% with the physical card', rates: [] },
    art: { base: '#ECEFEE', line: '#8C9A98', text: '#1B2423', pattern: 'rosette', petals: 9, depth: 0.12, x: 0.72, y: 0.52 },
  },
]

const MONTHLY_ENROLL = { cadence: 'monthly', enroll: true, kind: 'credit' } as const

export const BENEFITS: Benefit[] = [
  // Amex Gold
  { id: 'amex_uber_monthly', cardId: 'amex_gold', name: 'Uber Cash', amount: 10, ...MONTHLY_ENROLL,
    where: 'U.S. Uber rides and Uber Eats', theme: 'rides', merchants: ['uber', 'uber eats'],
    note: 'Add the card to your Uber account first. The balance doesn’t roll over.' },
  { id: 'amex_dining_monthly', cardId: 'amex_gold', name: 'Dining credit', amount: 10, ...MONTHLY_ENROLL,
    where: 'Grubhub, The Cheesecake Factory, Five Guys and other partners', theme: 'dining',
    merchants: ['grubhub', 'cheesecake factory', 'five guys'], categories: ['dining'],
    note: 'Partners change, so check the current list in your Amex account.' },
  { id: 'amex_dunkin_monthly', cardId: 'amex_gold', name: 'Dunkin’ credit', amount: 7, ...MONTHLY_ENROLL,
    where: 'U.S. Dunkin’ locations', theme: 'dining', merchants: ['dunkin', 'dunkin donuts'],
    note: 'Reloading the Dunkin’ app counts as a purchase.' },
  { id: 'amex_resy_semiannual', cardId: 'amex_gold', name: 'Resy credit', kind: 'credit', amount: 50, cadence: 'semiannual',
    where: 'U.S. restaurants on Resy', enroll: true, theme: 'dining', merchants: ['resy'], categories: ['dining'],
    note: 'Pay at any restaurant that takes Resy bookings. You don’t need a reservation.' },

  // Amex Platinum
  { id: 'amex_plat_digital_monthly', cardId: 'amex_platinum', name: 'Digital entertainment credit', amount: 25, ...MONTHLY_ENROLL,
    where: 'Eligible streaming and news subscriptions', theme: 'subscriptions', categories: ['streaming'],
    merchants: ['disney+', 'hulu', 'peacock', 'new york times', 'wall street journal', 'paramount+', 'youtube premium'],
    note: 'Set an eligible subscription to bill this card once and it uses itself.' },
  { id: 'amex_plat_uber_monthly', cardId: 'amex_platinum', name: 'Uber Cash', amount: 15, bonus: { month: 12, amount: 20 }, ...MONTHLY_ENROLL,
    where: 'U.S. Uber rides and Uber Eats', theme: 'rides', merchants: ['uber', 'uber eats'],
    note: 'December adds an extra $20.' },
  { id: 'amex_plat_resy_quarterly', cardId: 'amex_platinum', name: 'Resy credit', kind: 'credit', amount: 100, cadence: 'quarterly',
    where: 'U.S. restaurants on Resy', enroll: true, theme: 'dining', merchants: ['resy'], categories: ['dining'],
    note: 'Up to $100 each quarter.' },
  { id: 'amex_plat_lululemon_quarterly', cardId: 'amex_platinum', name: 'lululemon credit', kind: 'credit', amount: 75, cadence: 'quarterly',
    where: 'U.S. lululemon stores and lululemon.com, not outlets', enroll: true, theme: 'shopping', merchants: ['lululemon'],
    note: 'Up to $75 each quarter.' },
  { id: 'amex_plat_hotel_semiannual', cardId: 'amex_platinum', name: 'Hotel credit', kind: 'credit', amount: 300, cadence: 'semiannual',
    where: 'Fine Hotels + Resorts or The Hotel Collection, prepaid through Amex Travel', enroll: false, theme: 'travel', categories: ['hotels'],
    note: 'The Hotel Collection needs a two-night stay.' },
  { id: 'amex_plat_airline_annual', cardId: 'amex_platinum', name: 'Airline fee credit', kind: 'credit', amount: 200, cadence: 'annual',
    where: 'Bags, seats and other fees on one airline you choose', enroll: true, theme: 'travel',
    note: 'Covers incidental fees, not tickets.' },
  { id: 'amex_plat_clear_annual', cardId: 'amex_platinum', name: 'CLEAR+ credit', kind: 'credit', amount: 219, cadence: 'annual',
    where: 'A CLEAR+ membership', enroll: false, theme: 'subscriptions', merchants: ['clear'],
    note: 'Renews automatically with the membership.' },
  { id: 'amex_plat_uberone_annual', cardId: 'amex_platinum', name: 'Uber One credit', kind: 'credit', amount: 120, cadence: 'annual',
    where: 'An auto-renewing Uber One membership', enroll: false, theme: 'subscriptions', merchants: ['uber one'],
    note: 'Covers either the monthly or the annual plan.' },
  { id: 'amex_plat_equinox_annual', cardId: 'amex_platinum', name: 'Equinox credit', kind: 'credit', amount: 300, cadence: 'annual',
    where: 'Equinox memberships', enroll: true, theme: 'wellness', merchants: ['equinox'],
    note: 'Includes the Equinox+ app subscription.' },

  // Blue Cash Preferred
  { id: 'amex_bcp_disney_monthly', cardId: 'amex_blue_cash_preferred', name: 'Disney streaming credit', amount: 10, ...MONTHLY_ENROLL,
    where: 'Disney+, Hulu or ESPN, billed directly', theme: 'subscriptions', merchants: ['disney+', 'disney plus', 'hulu', 'espn'],
    note: 'Set the subscription to bill this card and it uses itself.' },

  // Sapphire Reserve
  { id: 'csr_travel_annual', cardId: 'chase_sapphire_reserve', name: 'Travel credit', kind: 'credit', amount: 300, cadence: 'anniversary',
    where: 'Any travel purchase', enroll: false, theme: 'travel', categories: ['flights', 'hotels', 'transit'],
    note: 'Applied automatically to your first $300 of travel each cardmember year.' },
  { id: 'csr_edit_annual', cardId: 'chase_sapphire_reserve', name: 'The Edit credit', kind: 'credit', amount: 500, cadence: 'annual',
    where: 'Prepaid stays with The Edit, through Chase Travel', enroll: false, theme: 'travel', categories: ['hotels'],
    note: 'Up to $250 per booking, twice a year.' },
  { id: 'csr_dining_semiannual', cardId: 'chase_sapphire_reserve', name: 'Dining credit', kind: 'credit', amount: 150, cadence: 'semiannual',
    where: 'Sapphire Reserve Exclusive Tables restaurants', enroll: false, theme: 'dining', categories: ['dining'],
    note: 'Look up participating restaurants on OpenTable.' },
  { id: 'csr_stubhub_semiannual', cardId: 'chase_sapphire_reserve', name: 'StubHub credit', kind: 'credit', amount: 150, cadence: 'semiannual',
    where: 'StubHub and viagogo', enroll: true, theme: 'tickets', merchants: ['stubhub', 'viagogo'], categories: ['entertainment'],
    note: 'Up to $150 each half of the year.' },

  // Sapphire Preferred
  { id: 'chase_hotel_annual', cardId: 'chase_sapphire_preferred', name: 'Hotel credit', kind: 'credit', amount: 100, cadence: 'anniversary',
    where: 'Hotels booked through Chase Travel', enroll: false, theme: 'travel', categories: ['hotels'],
    note: 'No minimum stay.' },

  // Venture X
  { id: 'venture_x_travel_annual', cardId: 'capital_one_venture_x', name: 'Travel credit', kind: 'credit', amount: 300, cadence: 'anniversary',
    where: 'Bookings through Capital One Travel', enroll: false, theme: 'travel', categories: ['flights', 'hotels'],
    note: 'Comes off at checkout. You also get 10,000 miles each anniversary, automatically.' },

  // Things to do each period, with no fixed dollar value
  { id: 'chase_freedom_flex_quarterly', cardId: 'chase_freedom_flex', name: 'Activate 5% categories', kind: 'task', amount: null, cadence: 'quarterly',
    where: 'Chase app or website', enroll: true, theme: 'task',
    note: 'Without activating, bonus categories earn 1%. Covers up to $1,500 of spending a quarter.' },
  { id: 'discover_quarterly', cardId: 'discover_it', name: 'Activate 5% categories', kind: 'task', amount: null, cadence: 'quarterly',
    where: 'Discover app or website', enroll: true, theme: 'task',
    note: 'Without activating, bonus categories earn 1%. Covers up to $1,500 of spending a quarter.' },
  { id: 'boa_category_change', cardId: 'boa_customized_cash', name: 'Review your 3% category', kind: 'task', amount: null, cadence: 'monthly',
    where: 'Bank of America app or website', enroll: false, theme: 'task',
    note: 'You can switch it once a calendar month.' },

  // Rotating offer lists
  { id: 'capital_one_offers', cardId: 'capital_one_savor', name: 'Capital One Offers', kind: 'offers', amount: null, cadence: 'ongoing',
    where: 'Participating retailers', enroll: false, theme: 'shopping', note: 'Each offer has its own end date.' },
  { id: 'boa_bankamerideals', cardId: 'boa_customized_cash', name: 'BankAmeriDeals', kind: 'offers', amount: null, cadence: 'ongoing',
    where: 'Participating merchants', enroll: false, theme: 'shopping', note: 'Add a deal in the app before you pay.' },
]

const CARD_BY_ID = new Map(CARDS.map(c => [c.id, c]))

export function getCard(id: string): Card | undefined {
  return CARD_BY_ID.get(id)
}

export function benefitsFor(cardId: string): Benefit[] {
  return BENEFITS.filter(b => b.cardId === cardId)
}

export const categoryLabel = (id: Category) => CATEGORIES.find(c => c.id === id)?.label ?? 'Anything else'
