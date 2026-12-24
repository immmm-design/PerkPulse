'use client'

import { ChevronDown, Plus } from 'lucide-react'
import Link from 'next/link'
import { useId, useState, type FormEvent } from 'react'
import { daysText, isActionable, longDate, money, resetDay, shortDate, type Line } from '@/lib/ledger'
import { CADENCE_LABEL } from '@/lib/parse'
import UseButton from '../UseButton'
import { useWallet } from '../WalletProvider'

type Filter = 'all' | 'open' | 'used'
const FILTERS: [Filter, string][] = [['all', 'All'], ['open', 'To use'], ['used', 'Used up']]

const matches = (line: Line, filter: Filter) =>
  filter === 'all' || (filter === 'open' ? isActionable(line.now) : line.now?.state === 'captured')

export default function Credits() {
  const { ledger } = useWallet()
  const [filter, setFilter] = useState<Filter>('all')
  const [card, setCard] = useState('all')

  const lines = ledger.lines.filter(l => matches(l, filter) && (card === 'all' || l.card.id === card))
  const groups = ledger.cards.map(c => ({ ...c, lines: lines.filter(l => l.userCard.id === c.userCard.id) })).filter(g => g.lines.length)

  return (
    <div className="page-pad py-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="title">Credits</h1>
          <p className="mt-1 text-ink-soft">Everything your cards give you, and where it stands this period.</p>
        </div>
        <Link href="/parser" className="btn btn-line"><Plus size={18} aria-hidden />Add a credit</Link>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <div role="group" aria-label="Filter by status" className="flex gap-1 rounded-lg border border-rule bg-white p-1">
          {FILTERS.map(([id, label]) => (
            <button key={id} type="button" aria-pressed={filter === id} onClick={() => setFilter(id)}
              className={`min-h-[44px] rounded-md px-3.5 text-[15px] ${filter === id ? 'bg-ink font-semibold text-white' : 'text-ink-soft hover:text-ink'}`}>{label}</button>
          ))}
        </div>
        {ledger.cards.length > 1 && (
          <select aria-label="Filter by card" className="field w-auto max-w-full" value={card} onChange={e => setCard(e.target.value)}>
            <option value="all">All cards</option>
            {ledger.cards.map(c => <option key={c.userCard.id} value={c.card.id}>{c.card.short}</option>)}
          </select>
        )}
      </div>

      {groups.map(g => (
        <section key={g.userCard.id} className="mt-9" aria-labelledby={`g-${g.userCard.id}`}>
          <div className="mb-2.5 flex items-baseline justify-between gap-4">
            <h2 id={`g-${g.userCard.id}`} className="heading">{g.userCard.nickname || g.card.short}</h2>
            {g.left > 0 && <p className="num text-[15px] text-ink-soft">{money(g.left)} open</p>}
          </div>
          <ul className="panel divide-y divide-rule">{g.lines.map(l => <CreditRow key={l.benefit.id} line={l} />)}</ul>
        </section>
      ))}

      {groups.length === 0 && (
        <div className="panel mt-8 p-6">
          <p className="text-[17px] font-semibold">{ledger.lines.length ? 'Nothing here with these filters' : 'No credits yet'}</p>
          <p className="mb-4 text-ink-soft">{ledger.lines.length ? 'Try a different status or card.' : 'Add a card, or type in a credit of your own.'}</p>
          {ledger.lines.length
            ? <button type="button" className="btn btn-line" onClick={() => { setFilter('all'); setCard('all') }}>Clear filters</button>
            : <Link href="/cards" className="btn btn-ink">Add a card</Link>}
        </div>
      )}
    </div>
  )
}

function status({ benefit, now }: Line): string {
  if (!now) return benefit.kind === 'offers' ? 'Changes often, check the app' : 'No deadline'
  if (now.state === 'captured') return benefit.kind === 'task' ? `Done. Resets ${resetDay(now.end)}` : `Used. Resets ${resetDay(now.end)}`
  if (now.state === 'upcoming') return `Starts ${longDate(now.start)}`
  return `${daysText(now.daysLeft)}, ${shortDate(now.end)}`
}

function CreditRow({ line }: { line: Line }) {
  const { benefit, now } = line
  const [open, setOpen] = useState(false)
  const panel = useId()
  const share = now?.amount ? (now.used / now.amount) * 100 : 0

  return (
    <li>
      <div className="flex items-center gap-2 pr-3">
        <button type="button" aria-expanded={open} aria-controls={panel} onClick={() => setOpen(o => !o)} className="flex min-h-[72px] min-w-0 flex-1 items-center gap-3 py-3 pl-4 text-left">
          <ChevronDown size={18} aria-hidden className={`shrink-0 text-ink-soft transition-transform ${open ? 'rotate-180' : ''}`} />
          <span className="min-w-0 flex-1">
            <span className="block font-semibold leading-snug">{benefit.name}</span>
            <span className="num block text-[14px] text-ink-soft">
              {now?.state === 'expiring' && <span className="mr-1.5 inline-block h-2.5 w-2.5 rounded-full bg-stamp" aria-hidden />}
              {status(line)}
            </span>
          </span>
          {now?.amount != null && (
            <span className="w-[76px] shrink-0 sm:w-[92px] text-right">
              <span className={`wide num block text-[17px] leading-tight ${now.left > 0 ? 'font-semibold' : 'text-ink-soft'}`}>{money(now.left)}</span>
              <span className="num block text-[13px] text-ink-soft">of {money(now.amount)}</span>
              <span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-mint-pale" aria-hidden><span className="block h-full rounded-full bg-green" style={{ width: `${share}%` }} /></span>
            </span>
          )}
        </button>
        <span className="flex w-[46px] shrink-0 justify-end sm:w-[126px]">{isActionable(now) && <UseButton line={line} compact />}</span>
      </div>
      {open && <div id={panel} className="border-t border-rule bg-paper px-4 py-5 sm:pl-[46px]"><Details line={line} /></div>}
    </li>
  )
}

function Details({ line }: { line: Line }) {
  const { wallet, today, use, unuse, removeCustom } = useWallet()
  const { benefit, now } = line
  const history = wallet.usage.filter(u => u.benefitId === benefit.id).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 6)

  return (
    <div className="grid gap-x-12 gap-y-6 md:grid-cols-2">
      <div>
        <dl className="space-y-3">
          <div><dt className="text-[14px] text-ink-soft">Works at</dt><dd>{benefit.where}</dd></div>
          <div><dt className="text-[14px] text-ink-soft">Resets</dt><dd>{CADENCE_LABEL[benefit.cadence]}{benefit.enroll && '. Enroll or activate first'}</dd></div>
        </dl>
        {benefit.note && <p className="mt-3 max-w-[60ch] text-ink-soft">{benefit.note}</p>}
        {benefit.custom && <button type="button" className="btn btn-quiet -ml-2 mt-2" onClick={() => removeCustom(benefit)}>Delete this credit</button>}
      </div>
      <div className="space-y-5">
        {isActionable(now) && benefit.kind === 'credit' && now.amount !== null && (
          <LogForm key={now.left} line={line} left={now.left} start={now.start} today={today} onLog={use} />
        )}
        <div>
          <h3 className="mb-1 text-[15px]">History</h3>
          {history.length === 0 ? <p className="text-ink-soft">Nothing logged yet.</p> : (
            <ul>
              {history.map(u => (
                <li key={u.id} className="flex min-h-[44px] items-center justify-between gap-3">
                  <span className="num">{shortDate(u.date)}, {u.date.slice(0, 4)}{benefit.kind === 'credit' && <span className="text-ink-soft"> · {money(u.amount)}</span>}</span>
                  <button type="button" className="btn btn-quiet text-[14px]" onClick={() => unuse(u.id)} aria-label={`Remove entry from ${longDate(u.date)}`}>Remove</button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  )
}

function LogForm({ line, left, start, today, onLog }: { line: Line; left: number; start: string; today: string; onLog: (l: Line, amount: number, date: string) => void }) {
  const id = useId()
  const [amount, setAmount] = useState(String(left))
  const [date, setDate] = useState(today)
  const [error, setError] = useState('')

  function submit(e: FormEvent) {
    e.preventDefault()
    const n = Math.round(Number(amount) * 100) / 100
    if (!(n > 0)) return setError('Enter an amount above $0.')
    if (n > left) return setError(`Only ${money(left)} is left this period.`)
    if (!date || date < start || date > today) return setError(`Pick a date from ${longDate(start)} to today.`)
    onLog(line, n, date)
  }

  return (
    <form onSubmit={submit} noValidate>
      <h3 className="mb-2 text-[15px]">Log part of it</h3>
      <div className="flex flex-wrap items-end gap-3">
        <div className="w-[108px]">
          <label className="label" htmlFor={`${id}a`}>Amount ($)</label>
          <input id={`${id}a`} className="field num" inputMode="decimal" value={amount} onChange={e => { setAmount(e.target.value); setError('') }} aria-describedby={error ? `${id}e` : undefined} aria-invalid={Boolean(error)} />
        </div>
        <div className="w-[168px]">
          <label className="label" htmlFor={`${id}d`}>Date</label>
          <input id={`${id}d`} type="date" className="field num" min={start} max={today} value={date} onChange={e => { setDate(e.target.value); setError('') }} />
        </div>
        <button type="submit" className="btn btn-ink">Log it</button>
      </div>
      {error && <p id={`${id}e`} role="alert" className="mt-2 text-[15px] font-medium text-stamp-dark">{error}</p>}
    </form>
  )
}
