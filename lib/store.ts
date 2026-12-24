import type { SupabaseClient } from '@supabase/supabase-js'
import { demoWallet } from './demo'
import { EMPTY_WALLET, type Benefit, type ISODate, type UsageEntry, type UserCard, type WalletData } from './types'

/** Where a wallet lives. The demo uses the browser, accounts use Supabase, and the app can't tell the difference. */
export interface WalletStore {
  load(): Promise<WalletData>
  putCard(card: UserCard): Promise<void>
  deleteCard(id: string): Promise<void>
  addUsage(entry: UsageEntry): Promise<void>
  deleteUsage(id: string): Promise<void>
  setSetting(cardId: string, key: string, value: string): Promise<void>
  addCustom(benefit: Benefit): Promise<void>
  deleteCustom(id: string): Promise<void>
}

// ── Browser (demo) ──────────────────────────────────────────────────────────

const KEY = 'perkpulse_demo_v2'

export class LocalStore implements WalletStore {
  constructor(private today: ISODate, private storage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> = localStorage) {}

  private read(): WalletData {
    try {
      const saved = JSON.parse(this.storage.getItem(KEY) ?? 'null')
      // A sample wallet from an earlier month would show a stale history, so start over.
      if (saved?.month === this.today.slice(0, 7)) return { ...EMPTY_WALLET, ...saved.data }
    } catch {
      // Unreadable data is the same as none.
    }
    return demoWallet(this.today)
  }

  private async change(fn: (w: WalletData) => WalletData) {
    this.storage.setItem(KEY, JSON.stringify({ month: this.today.slice(0, 7), data: fn(this.read()) }))
  }

  load = async () => this.read()
  putCard = (card: UserCard) => this.change(w => ({
    ...w, cards: w.cards.some(c => c.id === card.id) ? w.cards.map(c => (c.id === card.id ? card : c)) : [...w.cards, card],
  }))
  deleteCard = (id: string) => this.change(w => ({ ...w, cards: w.cards.filter(c => c.id !== id) }))
  addUsage = (entry: UsageEntry) => this.change(w => ({ ...w, usage: [...w.usage, entry] }))
  deleteUsage = (id: string) => this.change(w => ({ ...w, usage: w.usage.filter(u => u.id !== id) }))
  setSetting = (cardId: string, key: string, value: string) =>
    this.change(w => ({ ...w, settings: { ...w.settings, [cardId]: { ...w.settings[cardId], [key]: value } } }))
  addCustom = (benefit: Benefit) => this.change(w => ({ ...w, custom: [...w.custom, benefit] }))
  deleteCustom = (id: string) => this.change(w => ({ ...w, custom: w.custom.filter(b => b.id !== id) }))
  reset() { this.storage.removeItem(KEY) }
}

// ── Supabase (accounts) ─────────────────────────────────────────────────────

const check = ({ error }: { error: { message: string } | null }) => {
  if (error) throw new Error(error.message)
}

export class SupabaseStore implements WalletStore {
  constructor(private db: SupabaseClient, private userId: string) {}

  async load(): Promise<WalletData> {
    const mine = (table: string) => this.db.from(table).select('*').eq('user_id', this.userId)
    const [cards, usage, settings, custom] = await Promise.all([
      mine('user_cards').order('added_at'), mine('usage_log').order('usage_date'), mine('card_settings'), mine('custom_benefits'),
    ])
    check(cards); check(usage); check(settings)
    // This table is newer than the others. An older database still works, just without custom credits.
    if (custom.error) console.warn('Custom credits are unavailable. Run supabase_schema.sql again.', custom.error.message)

    const map: WalletData['settings'] = {}
    for (const r of settings.data ?? []) (map[r.card_id] ??= {})[r.setting_key] = r.value
    return {
      cards: (cards.data ?? []).map(r => ({
        id: r.user_card_id, cardId: r.card_id, nickname: r.nickname ?? undefined, active: r.active, addedAt: String(r.added_at).slice(0, 10),
      })),
      usage: (usage.data ?? []).map(r => ({
        id: r.usage_id, benefitId: r.benefit_id, cardId: r.card_id, date: String(r.usage_date).slice(0, 10), amount: Number(r.amount_used), note: r.user_note ?? undefined,
      })),
      settings: map,
      custom: (custom.data ?? []).map(r => ({ ...(r.data as Benefit), id: r.benefit_id, cardId: r.card_id, custom: true })),
    }
  }

  // Row Level Security already limits these to the owner. The user_id filters are a second lock.
  putCard = async (c: UserCard) => check(await this.db.from('user_cards').upsert({
    user_card_id: c.id, user_id: this.userId, card_id: c.cardId, nickname: c.nickname ?? null, active: c.active, added_at: c.addedAt,
  }))
  deleteCard = async (id: string) => check(await this.db.from('user_cards').delete().eq('user_id', this.userId).eq('user_card_id', id))
  addUsage = async (u: UsageEntry) => check(await this.db.from('usage_log').insert({
    usage_id: u.id, user_id: this.userId, benefit_id: u.benefitId, card_id: u.cardId, usage_date: u.date, amount_used: u.amount, user_note: u.note ?? null,
  }))
  deleteUsage = async (id: string) => check(await this.db.from('usage_log').delete().eq('user_id', this.userId).eq('usage_id', id))
  setSetting = async (cardId: string, key: string, value: string) => check(await this.db.from('card_settings').upsert(
    { user_id: this.userId, card_id: cardId, setting_key: key, value, updated_at: new Date().toISOString() },
    { onConflict: 'user_id,card_id,setting_key' },
  ))
  addCustom = async (b: Benefit) => check(await this.db.from('custom_benefits').insert({ benefit_id: b.id, user_id: this.userId, card_id: b.cardId, data: b }))
  deleteCustom = async (id: string) => check(await this.db.from('custom_benefits').delete().eq('user_id', this.userId).eq('benefit_id', id))
}
