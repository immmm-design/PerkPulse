
/** Subscription rules shared by the server and the browser. No I/O. */

export type SubscriptionStatus =
  | 'trialing' | 'active' | 'past_due' | 'canceled' | 'unpaid' | 'incomplete' | 'incomplete_expired' | 'paused'

export interface SubscriptionRecord {
  user_id: string
  stripe_customer_id: string | null
  stripe_subscription_id: string | null
  subscription_status: SubscriptionStatus
  trial_start: string
  trial_end: string
  current_period_start: string | null
  current_period_end: string | null
  cancel_at_period_end: boolean
}

export const TRIAL_DAYS = 30
const DAY = 86_400_000

export function hasAccess(sub: SubscriptionRecord | null, now: Date): boolean {
  if (!sub) return false
  switch (sub.subscription_status) {
    case 'active':   return true
    case 'trialing': return new Date(sub.trial_end) > now
    // Canceling keeps access until the period that was paid for runs out.
    case 'canceled': return sub.current_period_end !== null && new Date(sub.current_period_end) > now
    default:         return false
  }
}

export function trialDaysLeft(sub: SubscriptionRecord | null, now: Date): number {
  if (sub?.subscription_status !== 'trialing') return 0
  return Math.max(0, Math.ceil((new Date(sub.trial_end).getTime() - now.getTime()) / DAY))
}

/** The parts of a Stripe subscription we read. Period dates live on the items in current API versions. */
export interface StripeSubscriptionLike {
  id: string
  status: string
  cancel_at_period_end?: boolean
  current_period_start?: number
  current_period_end?: number
  items?: { data: { current_period_start?: number; current_period_end?: number }[] }
}

/** Picks the subscription that decides access when a customer has had several: a live one first, then the newest. */
export function currentOf<T extends { status: string; created: number }>(subs: T[]): T | undefined {
  const rank = (s: T) => (s.status === 'active' || s.status === 'trialing' ? 0 : s.status === 'past_due' ? 1 : 2)
  return [...subs].sort((a, b) => rank(a) - rank(b) || b.created - a.created)[0]
}

const toISO = (seconds: number | undefined) => (seconds ? new Date(seconds * 1000).toISOString() : null)

export function fromStripe(sub: StripeSubscriptionLike) {
  const item = sub.items?.data[0]
  return {
    stripe_subscription_id: sub.id,
    subscription_status: sub.status as SubscriptionStatus,
    current_period_start: toISO(item?.current_period_start ?? sub.current_period_start),
    current_period_end: toISO(item?.current_period_end ?? sub.current_period_end),
    cancel_at_period_end: sub.cancel_at_period_end ?? false,
  }
}

type Ref = string | { id: string } | null | undefined
const idOf = (ref: Ref) => (typeof ref === 'string' ? ref : ref?.id ?? null)

/** Finds the subscription a webhook event is about, whatever kind of object the event carries. */
export function subscriptionIdOf(type: string, object: Record<string, unknown>): string | null {
  if (type.startsWith('customer.subscription.')) return idOf(object.id as Ref)
  if (type === 'checkout.session.completed') return object.mode === 'subscription' ? idOf(object.subscription as Ref) : null
  if (type.startsWith('invoice.')) {
    const parent = object.parent as { subscription_details?: { subscription?: Ref } } | null | undefined
    return idOf(parent?.subscription_details?.subscription ?? (object.subscription as Ref))
  }
  return null
}

/** Only follow same-site paths after sign-in, so a crafted link can't send people elsewhere. */
export function safePath(next: string | null, fallback = '/dashboard'): string {
  return next && /^\/(?![/\\])[^\\\u0000-\u001f]*$/.test(next) ? next : fallback
}

