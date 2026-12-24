import { NextResponse, type NextRequest } from 'next/server'
import { z } from 'zod'
import { aiEnabled, aiPlan } from '@/lib/ai'
import { requireAccess } from '@/lib/apiGate'

const short = z.string().max(200)
const bodySchema = z.object({
  items: z.array(z.object({
    id: short, card: short, name: short, where: short, theme: short, left: z.number().min(0), daysLeft: z.number().int(),
  })).min(1).max(40),
})

/** Asks the model to regroup open credits. The browser already has a rules-based plan to fall back on. */
export async function POST(request: NextRequest) {
  const gate = await requireAccess()
  if ('denied' in gate) return gate.denied
  if (gate.viewer.mode === 'demo' || !aiEnabled()) return NextResponse.json({ error: 'AI plans aren’t available here.' }, { status: 503 })

  const body = bodySchema.safeParse(await request.json().catch(() => null))
  if (!body.success) return NextResponse.json({ error: 'There’s nothing to plan yet.' }, { status: 400 })
  try {
    return NextResponse.json({ steps: await aiPlan(body.data.items) })
  } catch (err) {
    console.error('AI plan failed:', err)
    return NextResponse.json({ error: 'The AI plan didn’t come through. Your regular plan is still here.' }, { status: 502 })
  }
}
