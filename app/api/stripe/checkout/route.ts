import { NextResponse } from 'next/server'
import { siteUrl } from '@/lib/env'
import { billingEnabled, getStripe } from '@/lib/stripe'
import { ensureStripeCustomer, getSubscription } from '@/lib/subscription'
import { getViewer } from '@/lib/viewer'

export async function POST() {
  const viewer = await getViewer()
  if (!viewer) return NextResponse.json({ error: 'Sign in first.' }, { status: 401 })
  if (viewer.mode === 'demo') return NextResponse.json({ error: 'Checkout is turned off in the demo.' }, { status: 403 })
  if (!billingEnabled()) return NextResponse.json({ error: 'Billing isn’t set up on this site yet.' }, { status: 503 })

  try {
    // Don't sell a second subscription to someone who already has one.
    if ((await getSubscription(viewer.id))?.subscription_status === 'active') {
      return NextResponse.json({ error: 'You already have an active subscription.' }, { status: 409 })
    }
    const session = await getStripe().checkout.sessions.create({
      customer: await ensureStripeCustomer(viewer.id, viewer.email),
      mode: 'subscription',
      line_items: [{ price: process.env.STRIPE_PRICE_ID_MONTHLY, quantity: 1 }],
      success_url: `${siteUrl()}/billing?checkout=success`,
      cancel_url: `${siteUrl()}/upgrade`,
      subscription_data: { metadata: { supabase_user_id: viewer.id } },
    })
    return NextResponse.json({ url: session.url })
  } catch (err) {
    console.error('Checkout failed:', err)
    return NextResponse.json({ error: 'Checkout didn’t open. Try again in a minute.' }, { status: 502 })
  }
}
