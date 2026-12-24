import { NextResponse } from 'next/server'
import { getStripe } from '@/lib/stripe'
import { getSubscription } from '@/lib/subscription'
import { getSupabaseAdmin } from '@/lib/supabaseServer'
import { getViewer } from '@/lib/viewer'

/** Cancels billing, then deletes the account. Every table cascades from auth.users. */
export async function DELETE() {
  const viewer = await getViewer()
  if (viewer?.mode !== 'account') return NextResponse.json({ error: 'Sign in first.' }, { status: 401 })

  try {
    const sub = await getSubscription(viewer.id)
    if (sub?.stripe_subscription_id && sub.subscription_status !== 'canceled') {
      await getStripe().subscriptions.cancel(sub.stripe_subscription_id)
    }
    const { error } = await getSupabaseAdmin().auth.admin.deleteUser(viewer.id)
    if (error) throw error
    return NextResponse.json({ deleted: true })
  } catch (err) {
    console.error('Account deletion failed:', err)
    return NextResponse.json({ error: 'Your account wasn’t deleted. Try again in a minute.' }, { status: 500 })
  }
}
