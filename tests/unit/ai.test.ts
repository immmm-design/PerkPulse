import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { aiParse, aiPlan } from '@/lib/ai'
import { parseBenefitText } from '@/lib/parse'

const reply = (content: string, status = 200) =>
  vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(JSON.stringify({ choices: [{ message: { content } }] }), { status }))

beforeEach(() => vi.stubEnv('DEEPSEEK_API_KEY', 'test'))
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllEnvs() })

const good = { name: 'Resy credit', amount: 50, cadence: 'semiannual', endsOn: null, where: 'Resy', enroll: true, checks: [] }
const items = [
  { id: 'a', card: 'Gold', name: 'Resy', where: 'Resy', theme: 'dining', left: 50, daysLeft: 9 },
  { id: 'b', card: 'Gold', name: 'Dunkin', where: 'Dunkin', theme: 'dining', left: 7, daysLeft: 3 },
]

describe('aiParse', () => {
  it('asks for plain JSON mode, the only structured output DeepSeek supports', async () => {
    const fetch = reply(JSON.stringify(good))
    await aiParse('text', parseBenefitText('text'))
    expect(JSON.parse(String(fetch.mock.calls[0][1]?.body)).response_format).toEqual({ type: 'json_object' })
  })

  it.each([
    ['a made-up cadence', JSON.stringify({ ...good, cadence: 'fortnightly' })],
    ['a missing field', JSON.stringify({ name: 'x' })],
    ['blank output', '   '],
    ['prose', 'Sure! Here you go'],
  ])('rejects %s', async (_, content) => {
    reply(content)
    await expect(aiParse('text', parseBenefitText('text'))).rejects.toThrow()
  })

  it('reports an API error', async () => {
    reply('', 402)
    await expect(aiParse('text', parseBenefitText('text'))).rejects.toThrow('402')
  })
})

describe('aiPlan', () => {
  it('takes amounts and dates from the ledger and drops credits the model invented', async () => {
    reply(JSON.stringify({ steps: [
      { title: 'One dinner out', detail: 'Worth $9,999!', benefitIds: ['a', 'b', 'ghost'] },
      { title: 'Imaginary', detail: 'x', benefitIds: ['ghost'] },
    ] }))
    expect(await aiPlan(items)).toEqual([{ title: 'One dinner out', detail: 'Worth $9,999!', benefitIds: ['a', 'b'], total: 57, daysLeft: 3 }])
  })
})
