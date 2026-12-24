import { isValid, parse } from 'date-fns'
import { CARDS } from './catalog'
import { iso } from './periods'
import type { Cadence, ISODate } from './types'

export interface ParsedBenefit {
  name: string
  amount: number | null
  cadence: Cadence
  endsOn: ISODate | null
  where: string
  enroll: boolean
  cardId: string | null
  /** Things the reader should double-check. */
  checks: string[]
}

const CADENCE_PATTERNS: [Cadence, RegExp][] = [
  ['monthly', /\b(?:monthly|(?:per|each|every|a)\s+(?:calendar\s+)?month)\b|\/\s*mo(?:nth)?\b/i],
  ['quarterly', /\b(?:quarterly|(?:per|each|every|a)\s+(?:calendar\s+)?quarter)\b/i],
  ['semiannual', /\b(?:semi-?\s?annual(?:ly)?|bi-?annual(?:ly)?|every\s+(?:six|6)\s+months|twice\s+(?:a|per)\s+year|january\s*(?:through|to|-|–)\s*june)\b/i],
  ['anniversary', /\b(?:(?:account\s+)?anniversary|card\s?member(?:ship)?\s+year)\b/i],
  ['annual', /\b(?:annual(?:ly)?|yearly|(?:per|each|every|a)\s+(?:calendar\s+)?year)\b/i],
]
/** Shortest first: "$120 a year, $10 each month" is a $10 monthly credit. */
const ORDER: Cadence[] = CADENCE_PATTERNS.map(([c]) => c)

const cadenceOf = (s: string): Cadence | null => CADENCE_PATTERNS.find(([, re]) => re.test(s))?.[0] ?? null

function findEndDate(text: string): ISODate | null {
  const m = text.match(/\b(?:through|until|by|before|expires?(?:\s+on)?|ends?(?:\s+on)?|valid\s+(?:through|until))\s+((?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+\d{1,2},?\s+\d{4}|\d{1,2}\/\d{1,2}\/\d{2,4})/i)
  if (!m) return null
  const raw = m[1].replace(/[.,]/g, '').replace(/\s+/g, ' ')
  for (const fmt of ['MMMM d yyyy', 'MMM d yyyy', 'M/d/yyyy', 'M/d/yy']) {
    const d = parse(raw, fmt, new Date(2000, 0, 1))
    if (isValid(d) && d.getFullYear() > 2000) return iso(d)
  }
  return null
}

function findAmount(text: string): { amount: number | null; cadence: Cadence | null } {
  const amounts = [...text.matchAll(/\$\s?(\d{1,3}(?:,\d{3})+|\d+)(\.\d{2})?/g)]
    .map(m => ({ value: Number(m[1].replace(/,/g, '') + (m[2] ?? '')), at: m.index, end: m.index + m[0].length }))
    // "Spend $100, get $20 back": the first figure is a condition, not the credit.
    .filter(a => !/\b(?:spend|spending|minimum(?:\s+of)?|purchase\s+of|at\s+least|annual\s+fee(?:\s+of)?)\s*(?:of\s+)?$/i.test(text.slice(0, a.at)))
  if (!amounts.length) return { amount: null, cadence: null }

  const scored = amounts.map((a, i) => {
    const after = text.slice(a.end, Math.min(amounts[i + 1]?.at ?? Infinity, a.end + 60)).split(/[.;(]/)[0]
    const before = text.slice(Math.max(amounts[i - 1]?.end ?? 0, a.at - 30), a.at).split(/[.;)]/).pop() ?? ''
    return { ...a, cadence: cadenceOf(after) ?? cadenceOf(before) }
  })
  const withCadence = scored.filter(s => s.cadence).sort((a, b) => ORDER.indexOf(a.cadence!) - ORDER.indexOf(b.cadence!))
  const best = withCadence[0] ?? scored[0]
  return { amount: best.value, cadence: best.cadence }
}

function findWhere(text: string): string | null {
  const lead = '(?:\\b(?:at|with|from|on|toward|towards)\\s+)(?:(?:eligible|participating|select|qualifying|U\\.?S\\.?|an?|your|the)\\s+)*'
  // A dot stays inside a name ("lululemon.com") but not at the end of one, where it closes the sentence.
  const name = "[\\w’'&+-]*(?:\\.\\w[\\w’'&+-]*)*"
  const words = `([A-Z]${name}(?:\\s+(?:[A-Z&]${name}|and|or|of|the|\\+))*)`
  for (const m of text.matchAll(new RegExp(lead + words, 'g'))) {
    const found = m[1].replace(/\s+(?:and|or|of|the)$/, '')
    if (!/^(?:Card|Cards|Account|Amex|American Express|Chase|January|February|March|April|May|June|July|August|September|October|November|December)\b/.test(found)) return found
  }
  return null
}

/** "Dunkin’ or Resy" -> ["dunkin’", "resy"], so the advisor can spot either one in a purchase. */
export function merchantsIn(where: string): string[] {
  return where.toLowerCase().split(/\s*(?:,|\bor\b|\band\b)\s*/).map(s => s.trim()).filter(s => s.length > 2)
}

/** Reads issuer fine print with plain rules. Runs without an AI key, and checks the model's answer when there is one. */
export function parseBenefitText(input: string): ParsedBenefit {
  const text = input.replace(/\s+/g, ' ').trim()
  const lower = text.toLowerCase()
  const checks: string[] = []

  const { amount, cadence: nearby } = findAmount(text)
  const endsOn = findEndDate(text)
  let cadence = nearby ?? cadenceOf(text)
  if (!cadence) {
    cadence = endsOn ? 'once' : 'ongoing'
    if (!endsOn) checks.push('No reset schedule found. Choose how often it renews.')
  }
  if (amount === null) checks.push('No dollar amount found.')

  const where = findWhere(text)
  if (!where) checks.push('No merchant found. Add where it works.')

  const card = [...CARDS]
    .flatMap(c => [c.name, c.short].map(n => ({ id: c.id, n: n.toLowerCase() })))
    .sort((a, b) => b.n.length - a.n.length)
    .find(c => lower.includes(c.n))

  return {
    name: where ? `${where} credit` : 'New credit',
    amount, cadence,
    endsOn: cadence === 'once' ? endsOn : null,
    where: where ?? '',
    enroll: /\benroll|\bactivat|\badd (?:the |this )?offer|\bopt[- ]?in/i.test(text),
    cardId: card?.id ?? null,
    checks,
  }
}

export const CADENCE_LABEL: Record<Cadence, string> = {
  monthly: 'Every month', quarterly: 'Every quarter', semiannual: 'Twice a year', annual: 'Every calendar year',
  anniversary: 'Every card year', once: 'One time', ongoing: 'No deadline',
}
