import type Stripe from 'stripe'
import { NextResponse, type NextRequest } from 'next/server'
import { subscriptionIdOf } from '@/lib/membership'
import { getStripe } from '@/lib/stripe'
import { syncSubscription } from '@/lib/subscription'

export async function POST(request: NextRequest) {
  const signature = request.headers.get('stripe-signature')
  const secret = process.env.STRIPE_WEBHOOK_SECRET
  if (!signature || !secret) return NextResponse.json({ error: 'Missing signature or secret' }, { status: 400 })

  let event: Stripe.Event
  try {
    event = getStripe().webhooks.constructEvent(await request.text(), signature, secret)
  } catch (err) {
    console.error('Webhook signature check failed:', err)
    return NextResponse.json({ error: 'Invalid signature' }, { status: 400 })
  }

  const subscriptionId = subscriptionIdOf(event.type, event.data.object as unknown as Record<string, unknown>)
  if (!subscriptionId) return NextResponse.json({ received: true, ignored: event.type })

  try {
    await syncSubscription(subscriptionId)
    return NextResponse.json({ received: true })
  } catch (err) {
    console.error(`Webhook ${event.type} failed:`, err)
    return NextResponse.json({ error: 'Could not process event' }, { status: 500 })
  }
}
