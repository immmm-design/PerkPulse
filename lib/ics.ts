import { addDays, format, parseISO } from 'date-fns'
import { money, type Line } from './ledger'
import type { Benefit, ISODate } from './types'

const RULES: Partial<Record<Benefit['cadence'], string>> = {
  monthly: 'FREQ=MONTHLY;BYMONTHDAY=-1',
  quarterly: 'FREQ=YEARLY;BYMONTH=3,6,9,12;BYMONTHDAY=-1',
  semiannual: 'FREQ=YEARLY;BYMONTH=6,12;BYMONTHDAY=-1',
  annual: 'FREQ=YEARLY;BYMONTH=12;BYMONTHDAY=-1',
}

const day = (d: ISODate) => d.replace(/-/g, '')
const escape = (s: string) => s.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/([,;])/g, '\\$1')

/** RFC 5545 caps a line at 75 octets; longer ones continue after CRLF + space. */
function fold(line: string): string {
  const out: string[] = []
  let chunk = ''
  let size = 0
  for (const ch of line) {
    const bytes = new TextEncoder().encode(ch).length
    if (size + bytes > (out.length ? 74 : 75)) { out.push(chunk); chunk = ''; size = 0 }
    chunk += ch
    size += bytes
  }
  return [...out, chunk].join('\r\n ')
}

/** A calendar with one repeating all-day event per deadline, each with an alert a week ahead. */
export function toICS(lines: Line[], stamp: Date): string {
  const dtstamp = stamp.toISOString().replace(/[-:]|\.\d{3}/g, '')
  const events = lines.flatMap(({ benefit, card, now }) => {
    if (!now) return []
    const month = parseISO(now.end).getMonth() + 1
    const rule = benefit.cadence === 'anniversary' ? `FREQ=YEARLY;BYMONTH=${month};BYMONTHDAY=-1` : RULES[benefit.cadence]
    const worth = benefit.amount === null ? '' : ` (${money(benefit.amount)})`
    return [
      'BEGIN:VEVENT',
      `UID:${benefit.id}-${card.id}@perkpulse`,
      `DTSTAMP:${dtstamp}`,
      `DTSTART;VALUE=DATE:${day(now.end)}`,
      `DTEND;VALUE=DATE:${format(addDays(parseISO(now.end), 1), 'yyyyMMdd')}`,
      ...(rule ? [`RRULE:${rule}`] : []),
      `SUMMARY:${escape(`Last day: ${card.short} ${benefit.name}${worth}`)}`,
      `DESCRIPTION:${escape(`${benefit.where}\n${benefit.note}`)}`,
      'TRANSP:TRANSPARENT',
      'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${escape(`${benefit.name} resets in a week`)}`, 'TRIGGER:-P7D', 'END:VALARM',
      'END:VEVENT',
    ]
  })
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//PerkPulse//Credit deadlines//EN', 'X-WR-CALNAME:Card credit deadlines', ...events, 'END:VCALENDAR']
    .map(fold).join('\r\n') + '\r\n'
}
