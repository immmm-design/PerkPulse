import { NextResponse } from 'next/server'
import { siteUrl } from '@/lib/env'
import { getStripe } from '@/lib/stripe'
import { getSubscription } from '@/lib/subscription'
import { getViewer } from '@/lib/viewer'

export async function POST() {
  const viewer = await getViewer()
  if (!viewer) return NextResponse.json({ error: 'Sign in first.' }, { status: 401 })
  if (viewer.mode === 'demo') return NextResponse.json({ error: 'Billing is turned off in the demo.' }, { status: 403 })

  try {
    const customer = (await getSubscription(viewer.id))?.stripe_customer_id
    if (!customer) return NextResponse.json({ error: 'There’s no billing history on this account yet.' }, { status: 404 })
    const session = await getStripe().billingPortal.sessions.create({ customer, return_url: `${siteUrl()}/billing` })
    return NextResponse.json({ url: session.url })
  } catch (err) {
    console.error('Billing portal failed:', err)
    return NextResponse.json({ error: 'The billing portal didn’t open. Try again in a minute.' }, { status: 502 })
  }
}
