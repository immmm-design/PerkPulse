import { describe, expect, it } from 'vitest'
import { detectCategory, rankCards } from '@/lib/advisor'
import { buildLedger } from '@/lib/ledger'
import { holds, wallet } from './helpers'

describe('detectCategory', () => {
  it.each([
    ['dinner in Vegas', 'dining'],        // "gas" inside "Vegas"
    ['groceries at Whole Foods', 'groceries'], // "food" inside "Whole Foods"
    ['a trip to the barber', 'hotels'],   // "bar" inside "barber"
    ['seven bagels', 'other'],            // "ev" inside "seven"
    ['Uber to the airport', 'transit'],
    ['Uber Eats', 'dining'],
    ['Trader Joe’s run', 'groceries'],
    ['CVS', 'drugstores'],
    ['Disney+ subscription', 'streaming'],
    ['a dentist bill', 'other'],
  ])('%s → %s', (text, category) => expect(detectCategory(text)).toBe(category))
})

describe('rankCards', () => {
  const ids = ['amex_gold', 'citi_double_cash', 'boa_customized_cash', 'capital_one_venture_x']
  const run = (over: Partial<Parameters<typeof rankCards>[0]> = {}) =>
    rankCards({ category: 'other', amount: 100, lines: [], cardIds: ids, settings: {}, pointValue: 1, ...over })

  it('ranks by what comes back, so the purchase amount matters', () => {
    expect(run({ category: 'dining' })[0]).toMatchObject({ card: { id: 'amex_gold' }, rewards: 4 })
    expect(run()[0].rewards).toBe(2)
  })

  it('changes its answer with the value of a point', () => {
    const at = (pointValue: number) => run({ category: 'groceries', cardIds: ['amex_blue_cash_preferred', 'amex_gold'], pointValue })[0].card.id
    expect(at(1)).toBe('amex_blue_cash_preferred')
    expect(at(2)).toBe('amex_gold')
  })

  it('pays the choice-category rate only for the category that was picked', () => {
    const rate = (settings: Record<string, Record<string, string>>) =>
      run({ category: 'gas', cardIds: ['boa_customized_cash'], settings })[0]
    expect(rate({})).toMatchObject({ rate: 1, needsChoice: true })
    expect(rate({ boa_customized_cash: { selected_category: 'gas' } })).toMatchObject({ rate: 3, needsChoice: false })
    expect(rate({ boa_customized_cash: { selected_category: 'dining' } }).rate).toBe(1)
  })

  it('adds an unused credit when the merchant matches, up to the purchase', () => {
    const { lines } = buildLedger(wallet({ cards: [holds('amex_gold')] }), '2026-05-10')
    const [top] = run({ category: 'dining', text: 'Dunkin', amount: 5, lines })
    expect(top.credits.map(c => [c.line.benefit.id, c.covers])).toEqual([['amex_dunkin_monthly', 5]])
    expect(top.total).toBe(5.2)
  })

  it('only suggests place-specific credits when the merchant is unknown', () => {
    const { lines } = buildLedger(wallet({ cards: [holds('amex_gold')] }), '2026-05-10')
    const [top] = run({ category: 'dining', text: 'dinner', lines })
    expect(top.credits).toEqual([])
    expect(top.maybe.map(l => l.benefit.id)).toEqual(['amex_dining_monthly', 'amex_resy_semiannual'])
  })
})
