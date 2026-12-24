import type { Benefit, UsageEntry, WalletData } from '@/lib/types'

export const benefit = (over: Partial<Benefit> = {}): Benefit => ({
  id: 'b', cardId: 'amex_gold', name: 'Test credit', kind: 'credit', amount: 10, cadence: 'monthly',
  where: 'Anywhere', enroll: false, theme: 'other', note: '', ...over,
})

let n = 0
export const used = (benefitId: string, date: string, amount: number, cardId = 'amex_gold'): UsageEntry =>
  ({ id: `u${n++}`, benefitId, cardId, date, amount })

export const wallet = (over: Partial<WalletData> = {}): WalletData => ({ cards: [], usage: [], settings: {}, custom: [], ...over })

export const holds = (cardId: string, addedAt = '2020-01-01') => ({ id: `uc_${cardId}`, cardId, active: true, addedAt })
