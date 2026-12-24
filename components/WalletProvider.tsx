'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { getCard } from '@/lib/catalog'
import { buildLedger, money, type Ledger, type Line } from '@/lib/ledger'
import { iso } from '@/lib/periods'
import { LocalStore, SupabaseStore, type WalletStore } from '@/lib/store'
import { getSupabase } from '@/lib/supabase'
import { EMPTY_WALLET, type Benefit, type ISODate, type UserCard, type WalletData } from '@/lib/types'
import { useToast } from './Toasts'

interface WalletContext {
  status: 'loading' | 'ready' | 'error'
  demo: boolean
  aiEnabled: boolean
  today: ISODate
  wallet: WalletData
  ledger: Ledger
  retry: () => void
  /** Logs use of a credit. Without an amount, uses up what's left. */
  use: (line: Line, amount?: number, date?: ISODate) => void
  unuse: (usageId: string) => void
  addCard: (cardId: string) => void
  updateCard: (card: UserCard) => void
  removeCard: (card: UserCard) => void
  setSetting: (cardId: string, key: string, value: string) => void
  addCustom: (benefit: Omit<Benefit, 'id' | 'custom'>) => void
  removeCustom: (benefit: Benefit) => void
  resetDemo: () => void
}

const Ctx = createContext<WalletContext | null>(null)

export function useWallet(): WalletContext {
  const value = useContext(Ctx)
  if (!value) throw new Error('useWallet needs a WalletProvider')
  return value
}

const newId = (prefix: string) => `${prefix}_${crypto.randomUUID()}`

interface Props { userId: string | null; aiEnabled: boolean; children: ReactNode }

export default function WalletProvider({ userId, aiEnabled, children }: Props) {
  const toast = useToast()
  const [today, setToday] = useState<ISODate>(() => iso(new Date()))
  const [status, setStatus] = useState<WalletContext['status']>('loading')
  const [wallet, setWallet] = useState<WalletData>(EMPTY_WALLET)
  const [attempt, setAttempt] = useState(0)
  const store = useRef<WalletStore | null>(null)

  useEffect(() => {
    let current = true
    async function load() {
      try {
        store.current = userId ? new SupabaseStore(getSupabase(), userId) : new LocalStore(today)
        const data = await store.current.load()
        if (current) { setWallet(data); setStatus('ready') }
      } catch (err) {
        console.error('Could not load the wallet:', err)
        if (current) setStatus('error')
      }
    }
    void load()
    return () => { current = false }
  }, [userId, attempt, today])

  // A tab left open overnight should wake up on the right day.
  useEffect(() => {
    const check = () => { if (!document.hidden) setToday(iso(new Date())) }
    document.addEventListener('visibilitychange', check)
    return () => document.removeEventListener('visibilitychange', check)
  }, [])

  /** Shows a change right away, saves it, and reloads the saved wallet if saving fails. */
  const change = useCallback(async (apply: (w: WalletData) => WalletData, save: (s: WalletStore) => Promise<void>) => {
    if (!store.current) return
    setWallet(apply)
    try {
      await save(store.current)
    } catch (err) {
      console.error('Could not save:', err)
      toast({ text: 'That change didn’t save. Check your connection and try again.', tone: 'error' })
      setAttempt(n => n + 1)
    }
  }, [toast])

  const ledger = useMemo(() => buildLedger(wallet, today), [wallet, today])

  const value = useMemo<WalletContext>(() => {
    const unuse = (id: string) => void change(
      w => ({ ...w, usage: w.usage.filter(u => u.id !== id) }), s => s.deleteUsage(id))
    const putCard = (card: UserCard) => void change(
      w => ({ ...w, cards: w.cards.some(c => c.id === card.id) ? w.cards.map(c => (c.id === card.id ? card : c)) : [...w.cards, card] }),
      s => s.putCard(card))
    const putCustom = (b: Benefit) => void change(w => ({ ...w, custom: [...w.custom, b] }), s => s.addCustom(b))

    return {
      status, demo: userId === null, aiEnabled, today, wallet, ledger, unuse,
      retry: () => { setStatus('loading'); setAttempt(n => n + 1) },
      use: (line, amount = line.now?.left ?? 0, date = today) => {
        const entry = { id: newId('usage'), benefitId: line.benefit.id, cardId: line.card.id, date, amount }
        void change(w => ({ ...w, usage: [...w.usage, entry] }), s => s.addUsage(entry))
        toast({
          text: line.benefit.kind === 'task' ? `${line.benefit.name}: done` : `Logged ${money(amount)} of ${line.benefit.name}`,
          undo: () => unuse(entry.id),
        })
      },
      addCard: cardId => {
        putCard({ id: newId('card'), cardId, active: true, addedAt: today })
        toast({ text: `${getCard(cardId)?.short} added` })
      },
      updateCard: putCard,
      removeCard: card => {
        void change(w => ({ ...w, cards: w.cards.filter(c => c.id !== card.id) }), s => s.deleteCard(card.id))
        toast({ text: `${getCard(card.cardId)?.short} removed`, undo: () => putCard(card) })
      },
      setSetting: (cardId, key, v) => void change(
        w => ({ ...w, settings: { ...w.settings, [cardId]: { ...w.settings[cardId], [key]: v } } }), s => s.setSetting(cardId, key, v)),
      addCustom: benefit => {
        putCustom({ ...benefit, id: newId('custom'), custom: true })
        toast({ text: `${benefit.name} added to ${getCard(benefit.cardId)?.short}` })
      },
      removeCustom: benefit => {
        void change(w => ({ ...w, custom: w.custom.filter(b => b.id !== benefit.id) }), s => s.deleteCustom(benefit.id))
        toast({ text: `${benefit.name} removed`, undo: () => putCustom(benefit) })
      },
      resetDemo: () => {
        if (store.current instanceof LocalStore) store.current.reset()
        setAttempt(n => n + 1)
        toast({ text: 'Demo wallet reset' })
      },
    }
  }, [status, userId, aiEnabled, today, wallet, ledger, change, toast])

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
