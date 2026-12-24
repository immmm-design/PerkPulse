'use client'

import { CalendarPlus } from 'lucide-react'
import { format, parseISO } from 'date-fns'
import { toICS } from '@/lib/ics'
import { daysText, money, resetDay, type Line } from '@/lib/ledger'
import { EXPIRING_DAYS } from '@/lib/periods'
import { useToast } from '../Toasts'
import UseButton from '../UseButton'
import { useWallet } from '../WalletProvider'

export default function Deadlines() {
  const { ledger } = useWallet()
  const toast = useToast()

  const byDate = new Map<string, Line[]>()
  for (const line of ledger.open) byDate.set(line.now!.end, [...(byDate.get(line.now!.end) ?? []), line])
  const done = ledger.lines.filter(l => l.now?.state === 'captured').sort((a, b) => a.now!.end.localeCompare(b.now!.end))
  const dated = ledger.lines.filter(l => l.now && l.now.daysLeft >= 0)

  function download() {
    const url = URL.createObjectURL(new Blob([toICS(dated, new Date())], { type: 'text/calendar' }))
    Object.assign(document.createElement('a'), { href: url, download: 'card-credits.ics' }).click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
    toast({ text: 'Calendar file saved. Open it to add the reminders.' })
  }

  return (
    <div className="page-pad max-w-[880px] py-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="title">Deadlines</h1>
          <p className="mt-1 text-ink-soft">What’s still open, by the last day you can use it.</p>
        </div>
        {dated.length > 0 && <button type="button" className="btn btn-ink" onClick={download}><CalendarPlus size={18} aria-hidden />Add to calendar</button>}
      </div>

      {byDate.size === 0 && <p className="panel mt-8 p-6 text-[17px]">{ledger.lines.length ? 'Nothing is waiting on you.' : 'Add a card to see its deadlines.'}</p>}

      <ol className="mt-8 space-y-8">
        {[...byDate].map(([date, lines]) => {
          const total = lines.reduce((s, l) => s + l.now!.left, 0)
          const daysLeft = lines[0].now!.daysLeft
          return (
            <li key={date} className="grid gap-x-8 gap-y-3 sm:grid-cols-[132px_1fr]">
              <div className="flex items-baseline gap-3 sm:block sm:pt-3">
                <h2 className="wide num text-[26px] font-bold leading-none sm:text-[30px]">
                  <time dateTime={date}>{format(parseISO(date), 'MMM d')}</time>
                </h2>
                <p className={`num text-[15px] sm:mt-1.5 ${daysLeft <= EXPIRING_DAYS ? 'font-semibold text-stamp-dark' : 'text-ink-soft'}`}>{daysText(daysLeft)}</p>
                {total > 0 && <p className="num ml-auto text-[15px] text-ink-soft sm:ml-0">{money(total)}</p>}
              </div>
              <ul className="panel divide-y divide-rule">
                {lines.map(l => (
                  <li key={`${l.userCard.id}-${l.benefit.id}`} className="flex min-h-[72px] items-center gap-3 py-2.5 pl-4 pr-3">
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold leading-snug">{l.benefit.name}</p>
                      <p className="text-[14px] text-ink-soft">{l.card.short}<span className="max-sm:hidden"> · {l.benefit.where}</span></p>
                    </div>
                    {l.now!.amount !== null && <p className="wide num text-[17px] font-semibold">{money(l.now!.left)}</p>}
                    <UseButton line={l} />
                  </li>
                ))}
              </ul>
            </li>
          )
        })}
      </ol>

      {done.length > 0 && (
        <section className="mt-12" aria-labelledby="done">
          <h2 id="done" className="heading mb-3">Done for now</h2>
          <ul className="space-y-1.5 text-ink-soft">
            {done.map(l => (
              <li key={`${l.userCard.id}-${l.benefit.id}`}>
                <span className="text-ink">{l.card.short} {l.benefit.name}</span>, resets {resetDay(l.now!.end)}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
