import { describe, expect, it } from 'vitest'
import { LocalStore } from '@/lib/store'
import { used } from './helpers'

function memory() {
  const m = new Map<string, string>()
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) }
}

describe('LocalStore', () => {
  it('starts with the sample wallet and keeps changes', async () => {
    const storage = memory()
    const store = new LocalStore('2026-05-10', storage)
    expect((await store.load()).cards).toHaveLength(4)

    await store.addUsage(used('amex_uber_monthly', '2026-05-10', 10))
    await store.deleteCard('demo_chase_freedom_flex')
    await store.setSetting('amex_gold', 'renewal_month', '3')

    const again = await new LocalStore('2026-05-11', storage).load()
    expect(again.cards).toHaveLength(3)
    expect(again.usage.some(u => u.benefitId === 'amex_uber_monthly' && u.date === '2026-05-10')).toBe(true)
    expect(again.settings.amex_gold.renewal_month).toBe('3')
  })

  it('removes an entry for good', async () => {
    const storage = memory()
    const store = new LocalStore('2026-05-10', storage)
    const entry = used('amex_uber_monthly', '2026-05-10', 10)
    await store.addUsage(entry)
    await store.deleteUsage(entry.id)
    expect((await store.load()).usage.some(u => u.id === entry.id)).toBe(false)
  })

  it('starts fresh in a new month and survives bad data', async () => {
    const storage = memory()
    await new LocalStore('2026-05-31', storage).deleteCard('demo_amex_gold')
    expect((await new LocalStore('2026-06-01', storage).load()).cards).toHaveLength(4)
    storage.setItem('perkpulse_demo_v2', '{oops')
    expect((await new LocalStore('2026-06-01', storage).load()).cards).toHaveLength(4)
  })
})
