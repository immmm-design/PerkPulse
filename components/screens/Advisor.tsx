'use client'

import Link from 'next/link'
import { useState } from 'react'
import { detectCategory, rankCards, rateLabel, type Pick } from '@/lib/advisor'
import { CATEGORIES, categoryLabel } from '@/lib/catalog'
import { daysText, money } from '@/lib/ledger'
import type { Category } from '@/lib/types'
import CardArt from '../CardArt'
import { useWallet } from '../WalletProvider'

export default function Advisor() {
  const { ledger, wallet } = useWallet()
  const [text, setText] = useState('Dinner at a Resy restaurant')
  const [chosen, setChosen] = useState<Category | null>(null)
  const [amount, setAmount] = useState('80')
  const [pointValue, setPointValue] = useState(1)

  // Typing sets the category. Picking a chip overrides it until the text changes.
  const category = chosen ?? detectCategory(text)
  const spend = Math.min(100_000, Math.max(0, Number(amount) || 0))
  const picks = rankCards({
    category, amount: spend, text, lines: ledger.lines, settings: wallet.settings, pointValue,
    cardIds: ledger.cards.map(c => c.card.id),
  })
  const [best, ...rest] = picks

  return (
    <div className="page-pad py-8">
      <h1 className="title">Which card?</h1>
      <p className="mt-1 text-ink-soft">Say what you’re buying. The answer counts rewards and any open credit it would use up.</p>

      <form className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-[1fr_140px_210px]" onSubmit={e => e.preventDefault()}>
        <div className="max-sm:col-span-2">
          <label className="label" htmlFor="what">What are you buying?</label>
          <input id="what" className="field" value={text} maxLength={120} placeholder="Coffee at Dunkin" onChange={e => { setText(e.target.value); setChosen(null) }} />
        </div>
        <div>
          <label className="label" htmlFor="spend">Price ($)</label>
          <input id="spend" className="field num" inputMode="decimal" value={amount} onChange={e => setAmount(e.target.value)} />
        </div>
        <div>
          <label className="label" htmlFor="points">A point is worth</label>
          <select id="points" className="field" value={pointValue} onChange={e => setPointValue(Number(e.target.value))}>
            <option value={1}>1¢ (cash out)</option>
            <option value={1.5}>1.5¢ (travel portal)</option>
            <option value={2}>2¢ (airline transfer)</option>
          </select>
        </div>
      </form>
      <div role="group" aria-label="Category" className="-mx-4 mt-4 flex gap-2 overflow-x-auto px-4 py-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
        {CATEGORIES.map(c => (
          <button key={c.id} type="button" aria-pressed={category === c.id} onClick={() => setChosen(c.id)}
            className={`min-h-[44px] shrink-0 rounded-full border px-4 text-[15px] ${category === c.id ? 'border-ink bg-ink font-semibold text-white' : 'border-ink/25 bg-white hover:border-ink'}`}>{c.label}</button>
        ))}
      </div>

      {best ? (
        <div aria-live="polite">
          <Best pick={best} category={category} spend={spend} />
          {rest.length > 0 && (
            <section className="mt-9" aria-labelledby="rest">
              <h2 id="rest" className="heading mb-2.5">The rest of your wallet</h2>
              <ul className="panel divide-y divide-rule">
                {rest.map(p => (
                  <li key={p.card.id} className="flex items-center gap-4 px-4 py-3.5">
                    <CardArt card={p.card} className="!w-16 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold leading-snug">{p.card.short}</p>
                      <p className="text-[14px] text-ink-soft">{rateLabel(p)}{p.condition && `. ${p.condition}`}</p>
                      <NeedsChoice pick={p} />
                    </div>
                    <p className="num text-right"><span className="wide block text-[18px] font-semibold">{money(p.total)}</span><span className="text-[13px] text-ink-soft">back</span></p>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      ) : (
        <div className="panel mt-8 p-6">
          <p className="mb-4 text-[17px]">Add your cards first, then come back at the checkout.</p>
          <Link href="/cards" className="btn btn-ink">Add a card</Link>
        </div>
      )}
    </div>
  )
}

function NeedsChoice({ pick }: { pick: Pick }) {
  if (!pick.needsChoice) return null
  return <p className="text-[14px]"><Link href="/cards" className="link">Pick this card’s {pick.card.choice?.rate}% category</Link> for a truer answer.</p>
}

function Best({ pick, category, spend }: { pick: Pick; category: Category; spend: number }) {
  return (
    <section className="mt-6 grid items-center gap-x-10 gap-y-6 rounded-panel bg-mint p-5 sm:grid-cols-[280px_1fr] sm:p-8" aria-label="Best card">
      <CardArt card={pick.card} className="max-w-[210px] sm:max-w-[280px] shadow-[0_10px_24px_-10px_rgb(15_42_33/0.5)]" />
      <div>
        <h2 className="wide text-[26px] font-bold leading-tight sm:text-[32px]">Use {pick.card.short}</h2>
        <p className="num mt-1 text-[19px]">{money(pick.total)} back on {money(spend)}</p>
        <ul className="mt-4 space-y-2">
          {pick.credits.map(({ line, covers }) => (
            <li key={line.benefit.id}><strong className="num font-semibold">{money(covers)}</strong> from your {line.benefit.name}. {daysText(line.now!.daysLeft)}.{line.benefit.enroll && ' Enroll first.'}</li>
          ))}
          <li><strong className="num font-semibold">{money(pick.rewards)}</strong> in rewards at {rateLabel(pick)} on {categoryLabel(category).toLowerCase()}.{pick.condition && ` ${pick.condition}.`}</li>
        </ul>
        {pick.maybe.length > 0 && (
          <div className="mt-4 text-[15px]">
            <p className="font-semibold">Worth more at</p>
            <ul>{pick.maybe.slice(0, 3).map(l => <li key={l.benefit.id} className="num">{l.benefit.where}: {money(l.now!.left)} {l.benefit.name}</li>)}</ul>
          </div>
        )}
        {pick.footnote && <p className="mt-3 text-[14px] text-ink-soft">{pick.footnote}</p>}
        <NeedsChoice pick={pick} />
      </div>
    </section>
  )
}
