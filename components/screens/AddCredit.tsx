'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState, type FormEvent } from 'react'
import { getCard } from '@/lib/catalog'
import { CADENCE_LABEL, merchantsIn, parseBenefitText, type ParsedBenefit } from '@/lib/parse'
import type { Benefit, Cadence } from '@/lib/types'
import { useWallet } from '../WalletProvider'

const EXAMPLES = [
  ['A monthly credit', 'Get up to $120 in statement credits annually, $10 each month, when you use your enrolled Amex Gold Card at Dunkin’ or Resy. Enrollment required.'],
  ['A one-time offer', 'Spend $100 or more at Whole Foods Market, get $20 back. Offer expires March 31, 2027. Add this offer to your card.'],
  ['A twice-a-year credit', 'Earn up to $50 in statement credits semi-annually on purchases at Saks Fifth Avenue. Enroll by phone or in the app.'],
]

type Draft = Omit<ParsedBenefit, 'amount' | 'checks'> & { amount: string }
const BLANK: Draft = { name: '', amount: '', cadence: 'monthly', endsOn: null, where: '', enroll: false, cardId: null }

export default function AddCredit() {
  const { aiEnabled } = useWallet()
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<{ draft: Draft; checks: string[]; source: 'ai' | 'rules'; id: number } | null>(null)

  async function read(e: FormEvent) {
    e.preventDefault()
    let parsed = parseBenefitText(text)
    let source: 'ai' | 'rules' = 'rules'
    if (aiEnabled) {
      setBusy(true)
      try {
        const res = await fetch('/api/ai-parse', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text }) })
        if (!res.ok) throw new Error(String(res.status))
        const body = await res.json()
        parsed = body.result
        source = body.source
      } catch (err) {
        console.error('AI parse failed, using rules:', err)
      }
      setBusy(false)
    }
    setResult(r => ({ draft: { ...parsed, amount: parsed.amount === null ? '' : String(parsed.amount) }, checks: parsed.checks, source, id: (r?.id ?? 0) + 1 }))
  }

  return (
    <div className="page-pad py-8">
      <h1 className="title">Add a credit</h1>
      <p className="mt-1 max-w-[60ch] text-ink-soft">Paste the offer’s wording from your card issuer and the form fills itself in. Or skip the paste and type it.</p>

      <div className="mt-7 grid items-start gap-x-12 gap-y-9 lg:grid-cols-2">
        <form onSubmit={read}>
          <label className="label" htmlFor="terms">Offer wording</label>
          <textarea id="terms" rows={7} maxLength={4000} className="field py-3 leading-relaxed" value={text} onChange={e => setText(e.target.value)} placeholder="Paste the terms here. Leave out account and card numbers." />
          <button type="submit" className="btn btn-ink mt-3" disabled={busy || text.trim().length < 10}>{busy ? 'Reading' : 'Read it'}</button>
          <p className="mb-2 mt-7 text-[15px] font-semibold">No offer handy? Try one</p>
          <div className="flex flex-wrap gap-2">
            {EXAMPLES.map(([label, body]) => <button key={label} type="button" className="btn btn-line" onClick={() => setText(body)}>{label}</button>)}
          </div>
        </form>

        <section className="panel p-4 sm:p-6" aria-labelledby="details">
          <h2 id="details" className="heading">Credit details</h2>
          <div aria-live="polite" className="mb-4 text-[15px] text-ink-soft">
            {result
              ? <>
                  <p>{result.source === 'ai' ? 'Filled in by AI.' : 'Filled in by pattern matching.'} Check it against the offer before saving.</p>
                  {result.checks.length > 0 && <ul className="mt-2 list-disc space-y-1 pl-5 text-ink">{result.checks.map(c => <li key={c}>{c}</li>)}</ul>}
                </>
              : <p>These fill in from the wording, or type them yourself.</p>}
          </div>
          <CreditForm key={result?.id ?? 0} initial={result?.draft ?? BLANK} />
        </section>
      </div>
    </div>
  )
}

function CreditForm({ initial }: { initial: Draft }) {
  const { wallet, today, addCustom } = useWallet()
  const router = useRouter()
  const cards = wallet.cards.flatMap(c => getCard(c.cardId) ?? [])
  const [d, setD] = useState<Draft>({ ...initial, cardId: cards.some(c => c.id === initial.cardId) ? initial.cardId : cards[0]?.id ?? null })
  const [errors, setErrors] = useState<Partial<Record<keyof Draft, string>>>({})
  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => { setD(x => ({ ...x, [key]: value })); setErrors(e => ({ ...e, [key]: undefined })) }

  if (!cards.length) return <p>Credits belong to a card. <Link href="/cards" className="link font-semibold">Add a card first</Link>.</p>

  function save(e: FormEvent) {
    e.preventDefault()
    const amount = Number(d.amount)
    const found: typeof errors = {}
    if (!d.name.trim()) found.name = 'Give it a name.'
    if (!(amount > 0 && amount <= 100_000)) found.amount = 'Enter the dollar amount per period.'
    if (d.cadence === 'once' && !d.endsOn) found.endsOn = 'Enter the last day it works.'
    if (d.cadence === 'once' && d.endsOn && d.endsOn < today) found.endsOn = 'That date has passed.'
    setErrors(found)
    const first = Object.keys(found)[0]
    if (first) return document.getElementById(`f-${first}`)?.focus()

    const benefit: Omit<Benefit, 'id' | 'custom'> = {
      cardId: d.cardId!, name: d.name.trim(), kind: 'credit', amount: Math.round(amount * 100) / 100, cadence: d.cadence,
      where: d.where.trim() || 'See the offer terms', enroll: d.enroll, theme: 'other', note: '',
      merchants: merchantsIn(d.where),
      ...(d.cadence === 'once' && { startsOn: today, endsOn: d.endsOn! }),
    }
    addCustom(benefit)
    router.push('/benefits')
  }

  const error = (key: keyof Draft) => errors[key] && <p id={`e-${key}`} className="mt-1.5 text-[15px] font-medium text-stamp-dark">{errors[key]}</p>
  const aria = (key: keyof Draft) => ({ id: `f-${key}`, 'aria-invalid': Boolean(errors[key]), 'aria-describedby': errors[key] ? `e-${key}` : undefined })

  return (
    <form onSubmit={save} noValidate className="grid gap-4 sm:grid-cols-2">
      <div className="sm:col-span-2">
        <label className="label" htmlFor="f-name">Name</label>
        <input {...aria('name')} className="field" maxLength={80} value={d.name} onChange={e => set('name', e.target.value)} />
        {error('name')}
      </div>
      <div>
        <label className="label" htmlFor="f-cadence">Resets</label>
        <select {...aria('cadence')} className="field" value={d.cadence} onChange={e => set('cadence', e.target.value as Cadence)}>
          {(Object.keys(CADENCE_LABEL) as Cadence[]).map(c => <option key={c} value={c}>{CADENCE_LABEL[c]}</option>)}
        </select>
      </div>
      <div>
        <label className="label" htmlFor="f-amount">{d.cadence === 'once' || d.cadence === 'ongoing' ? 'Amount ($)' : 'Amount each time ($)'}</label>
        <input {...aria('amount')} className="field num" inputMode="decimal" value={d.amount} onChange={e => set('amount', e.target.value)} />
        {error('amount')}
      </div>
      {d.cadence === 'once' && (
        <div className="sm:col-span-2">
          <label className="label" htmlFor="f-endsOn">Last day</label>
          <input {...aria('endsOn')} type="date" min={today} className="field num sm:max-w-[200px]" value={d.endsOn ?? ''} onChange={e => set('endsOn', e.target.value || null)} />
          {error('endsOn')}
        </div>
      )}
      <div>
        <label className="label" htmlFor="f-cardId">Card</label>
        <select {...aria('cardId')} className="field" value={d.cardId ?? ''} onChange={e => set('cardId', e.target.value)}>
          {cards.map(c => <option key={c.id} value={c.id}>{c.short}</option>)}
        </select>
      </div>
      <div>
        <label className="label" htmlFor="f-where">Works at</label>
        <input {...aria('where')} className="field" maxLength={120} value={d.where} onChange={e => set('where', e.target.value)} />
      </div>
      <label className="flex min-h-[44px] items-center gap-3 sm:col-span-2">
        <input type="checkbox" className="h-5 w-5 accent-ink" checked={d.enroll} onChange={e => set('enroll', e.target.checked)} />
        Needs enrollment or activation
      </label>
      <button type="submit" className="btn btn-ink sm:col-span-2 sm:justify-self-start">Save credit</button>
    </form>
  )
}
