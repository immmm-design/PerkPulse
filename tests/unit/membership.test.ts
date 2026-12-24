import type Stripe from 'stripe'
import { describe, expect, it } from 'vitest'
import { currentOf, fromStripe, hasAccess, safePath, subscriptionIdOf, trialDaysLeft, type SubscriptionRecord } from '@/lib/membership'

const now = new Date('2026-06-15T12:00:00Z')
const sub = (over: Partial<SubscriptionRecord>): SubscriptionRecord => ({
  user_id: 'u', stripe_customer_id: null, stripe_subscription_id: null, subscription_status: 'trialing',
  trial_start: '2026-06-01T00:00:00Z', trial_end: '2026-07-01T00:00:00Z',
  current_period_start: null, current_period_end: null, cancel_at_period_end: false, ...over,
})

describe('hasAccess', () => {
  it.each([
    ['a running trial', sub({}), true],
    ['an ended trial', sub({ trial_end: '2026-06-15T11:59:59Z' }), false],
    ['an active subscription', sub({ subscription_status: 'active' }), true],
    ['a canceled one inside the paid period', sub({ subscription_status: 'canceled', current_period_end: '2026-06-20T00:00:00Z' }), true],
    ['a canceled one after it', sub({ subscription_status: 'canceled', current_period_end: '2026-06-10T00:00:00Z' }), false],
    ['a failed payment', sub({ subscription_status: 'past_due' }), false],
    ['no record', null, false],
  ])('%s', (_, record, allowed) => expect(hasAccess(record, now)).toBe(allowed))

  it('counts part days up', () => expect(trialDaysLeft(sub({}), now)).toBe(16))
})

describe('fromStripe', () => {
  const start = 1_780_000_000
  it('reads period dates from the subscription item, where current API versions put them', () => {
    const current = {
      id: 'sub_1', status: 'active', cancel_at_period_end: false,
      items: { data: [{ current_period_start: start, current_period_end: start + 86400 }] },
    } as unknown as Stripe.Subscription
    expect(fromStripe(current)).toMatchObject({ current_period_start: new Date(start * 1000).toISOString(), current_period_end: new Date((start + 86400) * 1000).toISOString() })
  })
  it('still reads the older top-level fields', () => {
    expect(fromStripe({ id: 's', status: 'active', current_period_end: start }).current_period_end).toBe(new Date(start * 1000).toISOString())
  })
  it('stores null instead of throwing when dates are missing', () => {
    expect(fromStripe({ id: 's', status: 'incomplete' }).current_period_end).toBeNull()
  })
})

describe('currentOf', () => {
  it('keeps a returning customer active when an old subscription ends', () => {
    expect(currentOf([{ id: 'old', status: 'canceled', created: 1 }, { id: 'new', status: 'active', created: 2 }])).toMatchObject({ id: 'new' })
    expect(currentOf([{ id: 'live', status: 'active', created: 1 }, { id: 'abandoned', status: 'incomplete_expired', created: 2 }])).toMatchObject({ id: 'live' })
  })
})

describe('subscriptionIdOf', () => {
  it.each([
    ['customer.subscription.updated', { id: 'sub_1' }, 'sub_1'],
    ['checkout.session.completed', { mode: 'subscription', subscription: 'sub_2' }, 'sub_2'],
    ['checkout.session.completed', { mode: 'payment', subscription: null }, null],
    ['invoice.payment_succeeded', { parent: { subscription_details: { subscription: 'sub_3' } } }, 'sub_3'],
    ['invoice.payment_failed', { subscription: { id: 'sub_4' } }, 'sub_4'],
    ['customer.created', { id: 'cus_1' }, null],
  ])('%s', (type, object, id) => expect(subscriptionIdOf(type, object)).toBe(id))
})

describe('safePath', () => {
  it('follows same-site paths', () => expect(safePath('/cards?add=1')).toBe('/cards?add=1'))
  it.each([['//evil.com'], ['https://evil.com'], ['/\\evil.com'], ['@evil.com'], ['.evil.com'], ['/a\\b'], ['/\t/evil.com'], [null]])(
    'refuses %j', next => expect(safePath(next)).toBe('/dashboard'))
})
