import { NextResponse, type NextRequest } from 'next/server'
import { z } from 'zod'
import { aiEnabled, aiParse } from '@/lib/ai'
import { requireAccess } from '@/lib/apiGate'
import { parseBenefitText } from '@/lib/parse'

const bodySchema = z.object({ text: z.string().trim().min(10).max(4000) })

export async function POST(request: NextRequest) {
  const gate = await requireAccess()
  if ('denied' in gate) return gate.denied

  const body = bodySchema.safeParse(await request.json().catch(() => null))
  if (!body.success) return NextResponse.json({ error: 'Paste between 10 and 4,000 characters.' }, { status: 400 })

  const rules = parseBenefitText(body.data.text)
  // Anyone can open the demo, so it never spends API credit.
  if (gate.viewer.mode === 'demo' || !aiEnabled()) return NextResponse.json({ result: rules, source: 'rules' })
  try {
    return NextResponse.json({ result: await aiParse(body.data.text, rules), source: 'ai' })
  } catch (err) {
    console.error('AI parse failed, using rules:', err)
    return NextResponse.json({ result: rules, source: 'rules' })
  }
}
