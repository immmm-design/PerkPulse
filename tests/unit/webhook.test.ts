import { NextRequest } from 'next/server'
import Stripe from 'stripe'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

/**
 * Runs the real webhook route with real signatures and the real Stripe client.
 * Only the network and the database are stand-ins.
 */
const SECRET = 'whsec_test'
const PERIOD_END = 1_790_000_000

const db = vi.hoisted(() => ({ update: vi.fn(), filter: vi.fn(), result: { data: [{ user_id: 'user_1' }] as object[], error: null as null | { message: string } } }))
const api = vi.hoisted(() => ({ subscriptions: [] as object[] }))

vi.mock('@/lib/supabaseServer', () => ({
  getSupabaseAdmin: () => ({
    from: () => ({
      update: (row: object) => {
        db.update(row)
        return { eq: (...args: string[]) => { db.filter(...args); return { select: async () => db.result } } }
      },
    }),
  }),
}))

vi.mock('@/lib/stripe', async () => {
  const { default: StripeClient } = await import('stripe')
  const reply = (body: object) => new Response(JSON.stringify(body), { headers: { 'Content-Type': 'application/json' } })
  const client = new StripeClient('sk_test_x', {
    httpClient: StripeClient.createFetchHttpClient(async (input: RequestInfo | URL) =>
      reply(String(input).includes('/subscriptions?') ? { object: 'list', data: api.subscriptions } : api.subscriptions[0])),
  })
  return { getStripe: () => client }
})

const subscription = (over: object = {}) => ({
  id: 'sub_1', object: 'subscription', status: 'active', created: 1, customer: 'cus_1', cancel_at_period_end: false,
  metadata: { supabase_user_id: 'user_1' },
  items: { object: 'list', data: [{ id: 'si_1', current_period_start: PERIOD_END - 2_592_000, current_period_end: PERIOD_END }] },
  ...over,
})

async function send(type: string, object: object, secret = SECRET) {
  const { POST } = await import('@/app/api/stripe/webhook/route')
  const body = JSON.stringify({ id: 'evt_1', object: 'event', type, data: { object } })
  const signature = Stripe.webhooks.generateTestHeaderString({ payload: body, secret })
  return POST(new NextRequest('http://localhost/api/stripe/webhook', { method: 'POST', body, headers: { 'stripe-signature': signature } }))
}

beforeEach(() => {
  vi.stubEnv('STRIPE_WEBHOOK_SECRET', SECRET)
  vi.spyOn(console, 'error').mockImplementation(() => {})
  api.subscriptions = [subscription()]
  db.result = { data: [{ user_id: 'user_1' }], error: null }
})
afterEach(() => { vi.unstubAllEnvs(); vi.restoreAllMocks(); db.update.mockClear(); db.filter.mockClear() })

describe('Stripe webhook', () => {
  it.each([
    ['checkout.session.completed', { mode: 'subscription', subscription: 'sub_1' }],
    ['customer.subscription.updated', subscription()],
    ['invoice.payment_succeeded', { parent: { subscription_details: { subscription: 'sub_1' } } }],
  ])('activates the account on %s', async (type, object) => {
    expect((await send(type, object)).status).toBe(200)
    expect(db.filter).toHaveBeenCalledWith('user_id', 'user_1')
    expect(db.update).toHaveBeenCalledWith(expect.objectContaining({
      subscription_status: 'active', stripe_customer_id: 'cus_1', current_period_end: new Date(PERIOD_END * 1000).toISOString(),
    }))
  })

  it('keeps a returning customer active when their old subscription is deleted', async () => {
    api.subscriptions = [subscription({ id: 'sub_old', status: 'canceled' }), subscription({ id: 'sub_new', created: 2 })]
    await send('customer.subscription.deleted', { id: 'sub_old' })
    expect(db.update).toHaveBeenCalledWith(expect.objectContaining({ stripe_subscription_id: 'sub_new', subscription_status: 'active' }))
  })

  it('finds the account by customer when the metadata is missing', async () => {
    api.subscriptions = [subscription({ metadata: {} })]
    await send('customer.subscription.updated', { id: 'sub_1' })
    expect(db.filter).toHaveBeenCalledWith('stripe_customer_id', 'cus_1')
  })

  it('asks Stripe to retry when the database write fails', async () => {
    db.result = { data: [], error: { message: 'down' } }
    expect((await send('customer.subscription.updated', { id: 'sub_1' })).status).toBe(500)
  })

  it('rejects a forged signature', async () => {
    expect((await send('customer.subscription.updated', { id: 'sub_1' }, 'whsec_wrong')).status).toBe(400)
    expect(db.update).not.toHaveBeenCalled()
  })

  it('ignores events that aren’t about a subscription', async () => {
    expect((await send('customer.created', { id: 'cus_1' })).status).toBe(200)
    expect(db.update).not.toHaveBeenCalled()
  })
})
