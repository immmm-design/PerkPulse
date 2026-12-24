import { describe, expect, it } from 'vitest'
import { toICS } from '@/lib/ics'
import { buildLedger } from '@/lib/ledger'
import { holds, wallet } from './helpers'

const ledger = buildLedger(wallet({
  cards: [holds('amex_gold'), holds('chase_sapphire_reserve')], settings: { chase_sapphire_reserve: { renewal_month: '4' } },
}), '2026-05-10')
const ics = toICS(ledger.open, new Date('2026-05-10T12:00:00Z'))

describe('toICS', () => {
  it('repeats each deadline on the last day of its window', () => {
    expect(ics).toContain('DTSTART;VALUE=DATE:20260531\r\nDTEND;VALUE=DATE:20260601\r\nRRULE:FREQ=MONTHLY;BYMONTHDAY=-1')
    expect(ics).toContain('DTSTART;VALUE=DATE:20270331\r\nDTEND;VALUE=DATE:20270401\r\nRRULE:FREQ=YEARLY;BYMONTH=3;BYMONTHDAY=-1')
  })

  it('keeps every line within 75 octets', () => {
    for (const line of ics.split('\r\n')) expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75)
  })

  it('escapes commas', () => {
    expect(ics.replace(/\r\n /g, '')).toContain('Grubhub\\, The Cheesecake Factory')
  })
})
