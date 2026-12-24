import { describe, expect, it } from 'vitest'
import { merchantsIn, parseBenefitText } from '@/lib/parse'

describe('parseBenefitText', () => {
  it('prefers the per-period amount over the yearly total', () => {
    expect(parseBenefitText('Earn up to $84 per year: $7 in statement credits each month after you pay with the American Express Gold Card at U.S. Dunkin’ locations. Enrollment required.'))
      .toMatchObject({ amount: 7, cadence: 'monthly', enroll: true, cardId: 'amex_gold' })
  })

  it('does not mistake the spending condition for the credit', () => {
    expect(parseBenefitText('Spend $100 or more, get $20 back at Sweetgreen by June 30, 2027. Enrollment required.'))
      .toMatchObject({ amount: 20, cadence: 'once', endsOn: '2027-06-30', where: 'Sweetgreen', name: 'Sweetgreen credit' })
  })

  it.each([
    ['Get up to $50 in credits semi-annually at Resy', 'semiannual'],
    ['$75 back each quarter at Lululemon', 'quarterly'],
    ['$300 every cardmember year for travel', 'anniversary'],
    ['Up to $1,200 per calendar year', 'annual'],
  ])('%s → %s', (text, cadence) => expect(parseBenefitText(text).cadence).toBe(cadence))

  it('reads amounts with thousands separators', () => {
    expect(parseBenefitText('Up to $1,200 per calendar year').amount).toBe(1200)
  })

  it('says what it could not find instead of guessing', () => {
    const r = parseBenefitText('Enjoy exclusive perks with your card.')
    expect(r).toMatchObject({ amount: null, where: '', cadence: 'ongoing' })
    expect(r.checks).toHaveLength(3)
  })
})

describe('merchant names', () => {
  it('stops at the end of the sentence', () => {
    expect(parseBenefitText('$10 each month at Dunkin’ or Resy. Enrollment required.').where).toBe('Dunkin’ or Resy')
    expect(parseBenefitText('Get $20 back at Whole Foods Market. Offer expires March 31, 2027.').where).toBe('Whole Foods Market')
  })
  it('keeps a dot inside a name', () => {
    expect(parseBenefitText('$15 a month with Booking.com purchases').where).toBe('Booking.com')
  })
  it('splits a list so each merchant can be matched', () => {
    expect(merchantsIn('Dunkin’ or Resy')).toEqual(['dunkin’', 'resy'])
    expect(merchantsIn('Grubhub, Five Guys and Goldbelly')).toEqual(['grubhub', 'five guys', 'goldbelly'])
    expect(merchantsIn('')).toEqual([])
  })
})
