'use client'

import { ArrowRight, Sparkles } from 'lucide-react'
import Link from 'next/link'
import { useMemo, useState } from 'react'
import { CARDS, getCard } from '@/lib/catalog'
import { buildPlan, daysText, isActionable, longDate, money, type CardSummary, type PlanStep } from '@/lib/ledger'
import CardArt from '../CardArt'
import SecurityPaper from '../SecurityPaper'
import Timeline from '../Timeline'
import UseButton from '../UseButton'
import { useWallet } from '../WalletProvider'

/** How many deadlines the top of the page lists before linking to the rest. */
const SHOWN = 4

export default function Overview() {
  const { ledger, use, wallet } = useWallet()
  const { next, open } = ledger

  if (!wallet.cards.some(c => c.active)) return <NoCards paused={wallet.cards.length > 0} />

  // Tasks that end on the same day belong in the same list, even though they carry no dollars.
  const due = next ? open.filter(l => l.now?.end === next.date) : open
  return (
    <>
      <section className="relative overflow-hidden border-b border-mint-deep/60 bg-mint">
        <SecurityPaper />
        <div className="page-pad relative grid gap-x-12 gap-y-6 py-8 sm:py-11 lg:grid-cols-[1fr_1.15fr]">
          {next ? (
            <div>
              <h1 className="wide font-bold">
                <span className="num block text-[64px] leading-[0.95] sm:text-[88px]">{money(next.total)}</span>
                <span className="mt-3 block text-[24px] font-semibold leading-tight sm:text-[28px]">to use by {longDate(next.date)}</span>
              </h1>
              <p className="mt-3 text-[17px]">
                {daysText(next.daysLeft)}. {next.lines.length === 1 ? 'One credit resets' : `${next.lines.length} credits reset`} that night, and unused money doesn’t roll over.
              </p>
            </div>
          ) : (
            <div>
              <h1 className="wide text-[36px] font-bold leading-tight sm:text-[48px]">Everything’s used</h1>
              <p className="mt-3 text-[17px]">No open credit has money left on it. New ones appear here when they reset.</p>
            </div>
          )}
          {due.length > 0 && (
            <ul className="divide-y divide-rule self-start rounded-panel border border-mint-deep bg-white">
              {due.slice(0, SHOWN).map(line => (
                <li key={`${line.userCard.id}-${line.benefit.id}`} className="flex min-h-[68px] items-center gap-3 py-2 pl-4 pr-3">
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold leading-snug">{line.benefit.name}</p>
                    <p className="text-[14px] text-ink-soft">{line.card.short}</p>
                  </div>
                  {line.now!.amount !== null && <p className="wide num text-[18px] font-semibold">{money(line.now!.left)}</p>}
                  <UseButton line={line} />
                </li>
              ))}
              {due.length > SHOWN && (
                <li><Link href="/reminders" className="flex min-h-[52px] items-center justify-between rounded-b-panel px-4 font-semibold hover:bg-mint-pale">See all {due.length} deadlines <ArrowRight size={18} aria-hidden /></Link></li>
              )}
            </ul>
          )}
        </div>
      </section>

      <div className="page-pad mt-8 space-y-10">
        <section className="panel p-4 sm:p-6" aria-labelledby="timeline">
          <h2 id="timeline" className="heading">Twelve months of credits</h2>
          <p className="mb-2 text-ink-soft">Each bar is one chance to use a credit. Pick one to see the details.</p>
          <Timeline ledger={ledger} onUse={use} />
        </section>

        <div className="grid items-start gap-10 lg:grid-cols-[1fr_1.15fr]">
          <Plan />
          <WorthIt cards={ledger.cards} year={ledger.year} />
        </div>
      </div>
    </>
  )
}

const STARTERS = ['amex_gold', 'amex_platinum', 'chase_sapphire_reserve', 'capital_one_venture_x']

function NoCards({ paused }: { paused: boolean }) {
  const { addCard } = useWallet()
  if (paused) {
    return (
      <section className="page-pad py-10">
        <h1 className="title">All your cards are paused</h1>
        <p className="mb-6 mt-2 text-[17px] text-ink-soft">Resume one in your wallet to see its credits and deadlines.</p>
        <Link href="/cards" className="btn btn-ink">Open wallet</Link>
      </section>
    )
  }
  return (
    <section className="page-pad py-10">
      <h1 className="title">Start with a card you carry</h1>
      <p className="mb-7 mt-2 max-w-[56ch] text-[17px] text-ink-soft">Its credits and deadlines fill in here. You never need the card number.</p>
      <ul className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {STARTERS.map(getCard).map(card => card && (
          <li key={card.id}>
            <button type="button" onClick={() => addCard(card.id)} aria-label={`Add ${card.name}`} className="group block w-full rounded-lg text-left">
              <CardArt card={card} className="transition-transform motion-safe:group-hover:-translate-y-1" />
              <span className="mt-2 block text-[15px] font-semibold underline decoration-ink/25 underline-offset-4 group-hover:decoration-ink">Add {card.short}</span>
            </button>
          </li>
        ))}
      </ul>
      <Link href="/cards" className="btn btn-line mt-8">See all {CARDS.length} cards</Link>
    </section>
  )
}

function Plan() {
  const { ledger, aiEnabled } = useWallet()
  const base = useMemo(() => buildPlan(ledger), [ledger])
  const [ai, setAI] = useState<{ steps: PlanStep[]; key: string } | null>(null)
  const [state, setState] = useState<'idle' | 'busy' | 'error'>('idle')

  // An AI plan only fits the credits it was written for.
  const key = ledger.open.map(l => `${l.benefit.id}:${l.now?.left}`).join('|')
  const fresh = ai?.key === key ? ai.steps : null
  const steps = fresh ?? base

  async function askAI() {
    setState('busy')
    try {
      const items = ledger.open.slice(0, 40).filter(l => isActionable(l.now)).map(l => ({
        id: l.benefit.id, card: l.card.short, name: l.benefit.name, where: l.benefit.where, theme: l.benefit.theme, left: l.now!.left, daysLeft: l.now!.daysLeft,
      }))
      const res = await fetch('/api/action-plan', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ items }) })
      if (!res.ok) throw new Error(String(res.status))
      setAI({ steps: (await res.json()).steps, key })
      setState('idle')
    } catch (err) {
      console.error('AI plan failed:', err)
      setState('error')
    }
  }

  return (
    <section aria-labelledby="plan">
      <h2 id="plan" className="heading">Fewest errands</h2>
      <p className="mb-4 text-ink-soft">Open credits grouped so one stop covers as many as it can.</p>
      {steps.length === 0 ? <p>Nothing to do right now.</p> : (
        <ol className="space-y-5">
          {steps.map(s => (
            <li key={s.title} className="flex justify-between gap-4">
              <div>
                <p className="text-[17px] font-semibold leading-snug">{s.title}</p>
                <p className="text-ink-soft">{s.detail}</p>
              </div>
              <p className="shrink-0 text-right">
                {s.total > 0 && <span className="wide num block text-[17px] font-semibold">{money(s.total)}</span>}
                <span className="narrow num text-[14px] text-ink-soft">{daysText(s.daysLeft)}</span>
              </p>
            </li>
          ))}
        </ol>
      )}
      {aiEnabled && base.length > 0 && !fresh && (
        <button type="button" className="btn btn-line mt-5" onClick={askAI} disabled={state === 'busy'}>
          <Sparkles size={17} aria-hidden />{state === 'busy' ? 'Regrouping' : 'Regroup with AI'}
        </button>
      )}
      {fresh && <p className="mt-4 text-[14px] text-ink-soft">Grouped by AI. Amounts and dates come from your wallet.</p>}
      {state === 'error' && <p role="alert" className="mt-3 text-[15px]">The AI plan didn’t come through. This is the standard one.</p>}
    </section>
  )
}

function WorthIt({ cards, year }: { cards: CardSummary[]; year: { captured: number; missed: number; fees: number } }) {
  const scale = Math.max(1, ...cards.flatMap(c => [c.captured, c.card.fee]))
  const net = year.captured - year.fees
  return (
    <section aria-labelledby="worth" className="panel p-4 sm:p-6">
      <h2 id="worth" className="heading">Are the fees worth it?</h2>
      <p className="text-ink-soft">
        In the last 12 months you used {money(year.captured)} in credits, {net >= 0 ? `${money(net)} more than` : `${money(-net)} less than`} your {money(year.fees)} in fees.
        {year.missed > 0 && ` Another ${money(year.missed)} lapsed.`}
      </p>
      <ul className="mt-5 space-y-5">
        {cards.map(({ card, userCard, captured }) => (
          <li key={userCard.id}>
            <div className="mb-1.5 flex flex-wrap items-baseline justify-between gap-x-4">
              <span className="font-semibold">{userCard.nickname || card.short}</span>
              <span className="num text-[15px] text-ink-soft">
                {money(captured)} used{card.fee > 0 ? `, ${money(card.fee)} fee` : ', no fee'}
              </span>
            </div>
            <div className="relative h-3 rounded-[4px] bg-mint-pale" aria-hidden>
              <span className="absolute inset-y-0 left-0 rounded-r-[4px] bg-green" style={{ width: `${(captured / scale) * 100}%` }} />
              {card.fee > 0 && <span className="absolute -inset-y-1 w-[3px] -translate-x-full rounded-full bg-ink ring-2 ring-white" style={{ left: `${(card.fee / scale) * 100}%` }} />}
            </div>
          </li>
        ))}
      </ul>
      <p className="mt-5 flex flex-wrap gap-x-5 gap-y-1 text-[13px] text-ink-soft">
        <span className="inline-flex items-center gap-2"><span className="h-3 w-5 rounded-[3px] bg-green" />Credits used</span>
        <span className="inline-flex items-center gap-2"><span className="h-4 w-[3px] rounded-full bg-ink" />Annual fee</span>
        <span>Points and cash back aren’t counted.</span>
      </p>
      <Link href="/benefits" className="btn btn-quiet -ml-2 mt-2">See every credit <ArrowRight size={16} aria-hidden /></Link>
    </section>
  )
}
