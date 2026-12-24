'use client'

import { Plus, Search, X } from 'lucide-react'
import { useId, useRef, useState } from 'react'
import { BENEFITS, benefitsFor, CARDS, categoryLabel } from '@/lib/catalog'
import { money, renewalMonth } from '@/lib/ledger'
import type { Card, UserCard } from '@/lib/types'
import CardArt from '../CardArt'
import { useWallet } from '../WalletProvider'

const MONTHS = Array.from({ length: 12 }, (_, i) => new Date(2000, i, 1).toLocaleString('en-US', { month: 'long' }))

export default function WalletScreen() {
  const { wallet } = useWallet()
  const dialog = useRef<HTMLDialogElement>(null)
  const cards = wallet.cards.flatMap(userCard => {
    const card = CARDS.find(c => c.id === userCard.cardId)
    return card ? [{ userCard, card }] : []
  })
  const fees = cards.filter(c => c.userCard.active).reduce((s, c) => s + c.card.fee, 0)

  return (
    <div className="page-pad py-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="title">Wallet</h1>
          <p className="num mt-1 text-ink-soft">
            {cards.length ? `${cards.length} ${cards.length === 1 ? 'card' : 'cards'}, ${money(fees)} a year in fees.` : 'Add the cards you carry. Just the names, never the numbers.'}
          </p>
        </div>
        <button type="button" className="btn btn-ink" onClick={() => dialog.current?.showModal()}><Plus size={18} aria-hidden />Add a card</button>
      </div>

      <ul className="mt-7 grid gap-5 lg:grid-cols-2">
        {cards.map(c => <WalletCard key={c.userCard.id} {...c} />)}
      </ul>
      <AddCard dialog={dialog} />
    </div>
  )
}

function WalletCard({ card, userCard }: { card: Card; userCard: UserCard }) {
  const { wallet, ledger, updateCard, removeCard } = useWallet()
  const [editing, setEditing] = useState(false)
  const id = useId()
  const summary = ledger.cards.find(c => c.userCard.id === userCard.id)
  // Only ask for the renewal month when a credit actually runs on it.
  const needsMonth = BENEFITS.some(b => b.cardId === card.id && b.cadence === 'anniversary')
  const monthMissing = needsMonth && renewalMonth(wallet, card.id) === null
  const choiceMissing = Boolean(card.choice) && !wallet.settings[card.id]?.selected_category

  return (
    <li className="panel flex flex-col p-4 sm:p-5">
      <div className="flex gap-4 sm:gap-5">
        <CardArt card={card} nickname={userCard.nickname} className={`!w-[132px] shrink-0 self-start sm:!w-[190px] ${userCard.active ? '' : 'opacity-40 grayscale'}`} />
        <div className="min-w-0 flex-1">
          <h2 className="text-[17px] leading-snug sm:text-[18px]">{card.name}</h2>
          <p className="num mt-1 text-[15px] text-ink-soft">{card.fee ? `${money(card.fee)} a year` : 'No annual fee'}</p>
          <p className="num text-[15px]">
            {!userCard.active ? 'Paused, credits hidden' : summary && summary.left > 0 ? `${money(summary.left)} to use now` : 'Nothing to use now'}
          </p>
        </div>
      </div>

      <ul className="my-4 space-y-1 border-t border-rule pt-4 text-[15px]">
        {card.earn.rates.map(r => (
          <li key={r.category} className="flex gap-3">
            <span className="wide num w-10 shrink-0 font-semibold">{r.rate}{unit(card)}</span>
            <span>{categoryLabel(r.category)}{r.condition && <span className="text-ink-soft">. {r.condition}</span>}</span>
          </li>
        ))}
        <li className="flex gap-3">
          <span className="wide num w-10 shrink-0 font-semibold">{card.earn.base}{unit(card)}</span>
          <span>{card.earn.rates.length ? 'Everything else' : 'Everything'}{card.earn.baseNote && <span className="text-ink-soft">. {card.earn.baseNote}</span>}</span>
        </li>
      </ul>

      <div className="mt-auto">
        {(editing || monthMissing || choiceMissing) && (
          <div className="mb-3 grid gap-4 rounded-lg bg-paper p-4 sm:grid-cols-2">
            {needsMonth && (editing || monthMissing) && <FeeMonth card={card} />}
            {card.choice && (editing || choiceMissing) && <Choice card={card} />}
            {editing && (
              <div>
                <label className="label" htmlFor={`${id}n`}>Nickname</label>
                <input id={`${id}n`} className="field" defaultValue={userCard.nickname} maxLength={24} placeholder="Optional"
                  onBlur={e => { const nickname = e.target.value.trim() || undefined; if (nickname !== userCard.nickname) updateCard({ ...userCard, nickname }) }} />
              </div>
            )}
          </div>
        )}
        <div className="flex flex-wrap items-center gap-x-2 border-t border-rule pt-2">
          <button type="button" className="btn btn-quiet -ml-2" aria-expanded={editing} onClick={() => setEditing(e => !e)} aria-label={`${editing ? 'Finish editing' : 'Edit'} ${card.short}`}>{editing ? 'Done' : 'Edit'}</button>
          <button type="button" className="btn btn-quiet" onClick={() => updateCard({ ...userCard, active: !userCard.active })} aria-label={`${userCard.active ? 'Pause' : 'Resume'} ${card.short}`}>{userCard.active ? 'Pause' : 'Resume'}</button>
          <button type="button" className="btn btn-quiet" onClick={() => removeCard(userCard)} aria-label={`Remove ${card.short}`}>Remove</button>
          <span className="ml-auto text-[13px] text-ink-soft">{card.checked ? `Terms checked ${checked(card.checked)}` : `Confirm rates with ${card.issuer}`}</span>
        </div>
      </div>
    </li>
  )
}

function FeeMonth({ card }: { card: Card }) {
  const { wallet, setSetting } = useWallet()
  const id = useId()
  return (
    <div>
      <label className="label" htmlFor={id}>Fee month</label>
      <select id={id} className="field" value={renewalMonth(wallet, card.id) ?? ''} onChange={e => setSetting(card.id, 'renewal_month', e.target.value)}>
        <option value="" disabled>Choose a month</option>
        {MONTHS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
      </select>
      <p className="mt-1.5 text-[14px] text-ink-soft">Card-year credits reset when this month starts.</p>
    </div>
  )
}

function Choice({ card }: { card: Card }) {
  const { wallet, setSetting } = useWallet()
  const id = useId()
  return (
    <div>
      <label className="label" htmlFor={id}>Your {card.choice!.rate}% category</label>
      <select id={id} className="field" value={wallet.settings[card.id]?.selected_category ?? ''} onChange={e => setSetting(card.id, 'selected_category', e.target.value)}>
        <option value="" disabled>Choose one</option>
        {card.choice!.options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </div>
  )
}

const unit = (card: Card) => (card.earn.unit === 'points' ? 'x' : '%')
const checked = (month: string) => `${MONTHS[Number(month.slice(5)) - 1]} ${month.slice(0, 4)}`

function AddCard({ dialog }: { dialog: React.RefObject<HTMLDialogElement | null> }) {
  const { wallet, addCard } = useWallet()
  const [query, setQuery] = useState('')
  const owned = new Set(wallet.cards.map(c => c.cardId))
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  const found = CARDS.filter(c => words.every(w => `${c.issuer} ${c.name} ${c.short} ${c.issuer === 'American Express' ? 'amex' : ''}`.toLowerCase().includes(w)))

  return (
    <dialog ref={dialog} aria-labelledby="add-title" onClose={() => setQuery('')} onClick={e => { if (e.target === e.currentTarget) e.currentTarget.close() }}
      className="m-auto h-[min(680px,calc(100dvh-32px))] w-[min(600px,calc(100vw-32px))] overflow-hidden rounded-panel bg-white p-0 text-ink">
      <div className="flex h-full flex-col">
        <div className="border-b border-rule p-4 sm:px-6">
          <div className="mb-3 flex items-center justify-between">
            <h2 id="add-title" className="heading">Add a card</h2>
            <button type="button" className="btn btn-quiet -mr-2 no-underline" aria-label="Close" onClick={() => dialog.current?.close()}><X size={22} aria-hidden /></button>
          </div>
          <div className="relative">
            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-soft" aria-hidden />
            <input autoFocus className="field pl-10" aria-label="Search cards" placeholder="Search by bank or card" value={query} onChange={e => setQuery(e.target.value)} />
          </div>
        </div>
        <ul className="flex-1 divide-y divide-rule overflow-y-auto overscroll-contain px-4 sm:px-6">
          {found.map(card => {
            const credits = benefitsFor(card.id).filter(b => b.kind === 'credit').length
            return (
              <li key={card.id} className="flex items-center gap-4 py-3">
                <CardArt card={card} className="!w-[84px] shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="font-semibold leading-snug">{card.name}</p>
                  <p className="num text-[14px] text-ink-soft">{card.fee ? `${money(card.fee)} a year` : 'No fee'}{credits > 0 && `, ${credits} ${credits === 1 ? 'credit' : 'credits'}`}</p>
                </div>
                {owned.has(card.id)
                  ? <span className="px-3 text-[15px] text-ink-soft">Added</span>
                  : <button type="button" className="btn btn-line" aria-label={`Add ${card.name}`} onClick={() => { addCard(card.id); dialog.current?.close() }}>Add</button>}
              </li>
            )
          })}
          {found.length === 0 && <li className="py-6 text-ink-soft">No card matches “{query}”. You can still track its credits: add any card, then use “Add a credit”.</li>}
        </ul>
      </div>
    </dialog>
  )
}
