import { describe, expect, it } from 'vitest'
import { amountIn, periodFor, periodsBetween, placeIn, readPeriod } from '@/lib/periods'
import { benefit, used } from './helpers'

describe('periodFor', () => {
  it.each([
    ['monthly',    '2026-02-10', '2026-02-01', '2026-02-28'],
    ['monthly',    '2028-02-10', '2028-02-01', '2028-02-29'],
    ['quarterly',  '2026-05-10', '2026-04-01', '2026-06-30'],
    ['quarterly',  '2026-12-31', '2026-10-01', '2026-12-31'],
    ['semiannual', '2026-06-30', '2026-01-01', '2026-06-30'],
    ['semiannual', '2026-07-01', '2026-07-01', '2026-12-31'],
    ['annual',     '2026-05-10', '2026-01-01', '2026-12-31'],
  ] as const)('%s on %s runs %s to %s', (cadence, on, start, end) => {
    expect(periodFor(benefit({ cadence }), on)).toEqual({ start, end })
  })

  it('counts an anniversary year from the renewal month', () => {
    const b = benefit({ cadence: 'anniversary' })
    expect(periodFor(b, '2026-09-15', 9)).toEqual({ start: '2026-09-01', end: '2027-08-31' })
    expect(periodFor(b, '2026-08-31', 9)).toEqual({ start: '2025-09-01', end: '2026-08-31' })
  })

  it('has no window for offers without a schedule', () => {
    expect(periodFor(benefit({ cadence: 'ongoing' }), '2026-05-10')).toBeNull()
  })
})

describe('periodsBetween', () => {
  it('returns back-to-back windows with no gaps', () => {
    const list = periodsBetween(benefit({ cadence: 'quarterly' }), '2025-11-15', '2026-07-02')
    expect(list.map(p => p.start)).toEqual(['2025-10-01', '2026-01-01', '2026-04-01', '2026-07-01'])
  })

  it('includes a one-time credit only when it overlaps the range', () => {
    const b = benefit({ cadence: 'once', startsOn: '2026-03-01', endsOn: '2026-06-30' })
    expect(periodsBetween(b, '2026-01-01', '2026-12-31')).toHaveLength(1)
    expect(periodsBetween(b, '2026-07-01', '2026-12-31')).toHaveLength(0)
  })
})

describe('amountIn', () => {
  it('adds a one-month bonus only to that month', () => {
    const b = benefit({ amount: 15, bonus: { month: 12, amount: 20 } })
    expect(amountIn(b, { start: '2026-11-01', end: '2026-11-30' })).toBe(15)
    expect(amountIn(b, { start: '2026-12-01', end: '2026-12-31' })).toBe(35)
  })
})

describe('readPeriod', () => {
  const march = { start: '2026-03-01', end: '2026-03-31' }
  const read = (today: string, usage = [] as ReturnType<typeof used>[], since = '2020-01-01') =>
    readPeriod(benefit(), march, usage, today, since)

  it('moves from upcoming to open to expiring to missed', () => {
    expect(read('2026-02-28').state).toBe('upcoming')
    expect(read('2026-03-01').state).toBe('open')
    expect(read('2026-03-20').state).toBe('open')
    expect(read('2026-03-21')).toMatchObject({ state: 'expiring', daysLeft: 10 })
    expect(read('2026-03-31')).toMatchObject({ state: 'expiring', daysLeft: 0 })
    expect(read('2026-04-01').state).toBe('missed')
  })

  it('adds up partial use without float drift', () => {
    const usage = [used('b', '2026-03-02', 3.3), used('b', '2026-03-03', 3.3), used('b', '2026-03-31', 3.4)]
    expect(read('2026-03-31', usage)).toMatchObject({ state: 'captured', used: 10, left: 0 })
  })

  it('never counts more than the credit is worth', () => {
    expect(read('2026-03-10', [used('b', '2026-03-02', 42)])).toMatchObject({ used: 10, left: 0 })
  })

  it('ignores use outside the window', () => {
    expect(read('2026-03-10', [used('b', '2026-02-28', 10), used('b', '2026-04-01', 10)]).used).toBe(0)
  })

  it('calls a past window partial when some of it was used', () => {
    expect(read('2026-04-02', [used('b', '2026-03-02', 4)])).toMatchObject({ state: 'partial', left: 6 })
  })

  it('does not blame the owner for windows that ended before they added the card', () => {
    expect(read('2026-06-01', [], '2026-05-01').state).toBe('untracked')
  })

  it('marks a task done from any entry, with no dollar value', () => {
    const task = benefit({ kind: 'task', amount: null, cadence: 'quarterly' })
    const q1 = { start: '2026-01-01', end: '2026-03-31' }
    expect(readPeriod(task, q1, [used('b', '2026-01-09', 0)], '2026-02-01', '2020-01-01')).toMatchObject({ state: 'captured', amount: null, left: 0 })
  })
})

describe('placeIn', () => {
  it('clips a window to the visible range', () => {
    expect(placeIn({ start: '2025-07-01', end: '2026-01-10' }, '2026-01-01', '2026-01-20')).toEqual({ left: 0, width: 50 })
  })
})
