import 'server-only'
import { currentOf, fromStripe, hasAccess, TRIAL_DAYS, type SubscriptionRecord } from './membership'
import { getStripe } from './stripe'
import { getSupabaseAdmin } from './supabaseServer'

const TABLE = 'subscriptions'

export async function getSubscription(userId: string): Promise<SubscriptionRecord | null> {
  const db = getSupabaseAdmin()
  const { data, error } = await db.from(TABLE).select('*').eq('user_id', userId).maybeSingle()
  if (error) throw new Error(`Could not read the subscription: ${error.message}`)
  if (data) return data as SubscriptionRecord

  // The signup trigger normally creates this row. Cover accounts that predate it.
  const start = new Date()
  const { data: created, error: insertError } = await db.from(TABLE).upsert({
    user_id: userId,
    subscription_status: 'trialing',
    trial_start: start.toISOString(),
    trial_end: new Date(start.getTime() + TRIAL_DAYS * 86_400_000).toISOString(),
  }, { onConflict: 'user_id', ignoreDuplicates: true }).select().maybeSingle()
  if (insertError) throw new Error(`Could not start the trial: ${insertError.message}`)
  return created as SubscriptionRecord | null
}

export async function userHasAccess(userId: string): Promise<boolean> {
  return hasAccess(await getSubscription(userId), new Date())
}

/**
 * Copies a customer's subscription from Stripe into our table.
 * Events can arrive late or out of order, and a returning customer has more than one subscription,
 * so this uses the event only as a nudge and reads the current state from Stripe.
 * Throws on failure so the webhook returns 500 and Stripe retries.
 */
export async function syncSubscription(subscriptionId: string): Promise<void> {
  const stripe = getStripe()
  const changed = await stripe.subscriptions.retrieve(subscriptionId)
  const customerId = typeof changed.customer === 'string' ? changed.customer : changed.customer.id
  const all = await stripe.subscriptions.list({ customer: customerId, status: 'all', limit: 20 })
  const sub = currentOf(all.data) ?? changed
  const userId = sub.metadata.supabase_user_id
  const update = { ...fromStripe(sub), stripe_customer_id: customerId, updated_at: new Date().toISOString() }

  const query = getSupabaseAdmin().from(TABLE).update(update)
  const { data, error } = await (userId ? query.eq('user_id', userId) : query.eq('stripe_customer_id', customerId)).select('user_id')
  if (error) throw new Error(`Could not save subscription ${subscriptionId}: ${error.message}`)
  if (!data.length) console.warn(`No account matches Stripe subscription ${subscriptionId}`)
}

export async function ensureStripeCustomer(userId: string, email: string): Promise<string> {
  const existing = await getSubscription(userId)
  if (existing?.stripe_customer_id) return existing.stripe_customer_id

  const customer = await getStripe().customers.create(
    { email, metadata: { supabase_user_id: userId } },
    { idempotencyKey: `customer-${userId}` },
  )
  const { error } = await getSupabaseAdmin().from(TABLE)
    .update({ stripe_customer_id: customer.id, updated_at: new Date().toISOString() }).eq('user_id', userId)
  if (error) throw new Error(`Could not save the Stripe customer: ${error.message}`)
  return customer.id
}
