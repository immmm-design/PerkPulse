'use client'

import { eachMonthOfInterval, endOfMonth, format, parseISO } from 'date-fns'
import { Fragment, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { daysText, money, shortDate, type Ledger, type Line } from '@/lib/ledger'
import { iso, placeIn, type PeriodReading, type PeriodState } from '@/lib/periods'
import { CADENCE_LABEL } from '@/lib/parse'

const BASE: Record<PeriodState, string> = {
  captured: 'bg-green', partial: 'hatch', missed: 'hatch', open: 'bg-mint-deep', expiring: 'bg-stamp', upcoming: 'bg-[#E4ECE6]', untracked: 'bg-transparent',
}
const LEGEND: [PeriodState, string][] = [
  ['captured', 'Used'], ['open', 'Open now'], ['expiring', 'Ends in 10 days or less'], ['missed', 'Missed'], ['upcoming', 'Not started'],
]

function describe({ benefit }: Line, r: PeriodReading): string {
  const worth = r.amount === null ? '' : money(r.amount)
  switch (r.state) {
    case 'captured':  return benefit.kind === 'task' ? 'Done' : `${worth} used`
    case 'partial':   return `${money(r.used)} used, ${money(r.left)} missed`
    case 'missed':    return benefit.kind === 'task' ? 'Not done' : `${worth} missed`
    case 'upcoming':  return benefit.kind === 'task' ? 'Not started' : `${worth}, not started`
    case 'untracked': return 'Before you added this card'
    default: {
      const left = benefit.kind === 'task' ? 'To do' : r.used > 0 ? `${money(r.left)} of ${worth} left` : `${worth} to use`
      return `${left}, ${daysText(r.daysLeft).toLowerCase()}`
    }
  }
}

type Cell = { row: number; col: number }

export default function Timeline({ ledger, onUse }: { ledger: Ledger; onUse?: (line: Line) => void }) {
  const { range, today } = ledger
  const rows = useMemo(() => ledger.lines.filter(l => l.timeline.length > 0), [ledger.lines])
  const months = eachMonthOfInterval({ start: parseISO(range.from), end: parseISO(range.to) })
    .map(m => ({ label: format(m, 'MMM'), year: format(m, 'yyyy'), ...placeIn({ start: iso(m), end: iso(endOfMonth(m)) }, range.from, range.to) }))
  const todayAt = placeIn({ start: today, end: today }, range.from, range.to).left

  const [picked, setPicked] = useState<Cell | null>(null)
  const [hovered, setHovered] = useState<Cell | null>(null)
  const cells = useRef(new Map<string, HTMLButtonElement>())

  // Until something is picked, point at the most urgent credit.
  const fallback = useMemo<Cell>(() => {
    const row = Math.max(0, rows.findIndex(l => l.benefit.id === ledger.next?.lines[0]?.benefit.id))
    const col = rows[row]?.timeline.findIndex(p => p.start <= today && p.end >= today) ?? 0
    return { row, col: Math.max(0, col) }
  }, [rows, ledger.next, today])

  const valid = (c: Cell | null) => (c && rows[c.row]?.timeline[c.col] ? c : null)
  const current = valid(picked) ?? fallback
  const shown = valid(hovered) ?? current
  const line = rows[shown.row]
  const reading = line?.timeline[shown.col]
  if (!line || !reading) return null

  function move(e: KeyboardEvent) {
    const { row, col } = current
    const from = rows[row].timeline[col]
    let next: Cell | null = null
    if (e.key === 'ArrowRight') next = { row, col: col + 1 }
    if (e.key === 'ArrowLeft') next = { row, col: col - 1 }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      const target = row + (e.key === 'ArrowDown' ? 1 : -1)
      const at = rows[target]?.timeline.findIndex(p => p.end >= from.start) ?? -1
      next = { row: target, col: at }
    }
    if (!next) return
    e.preventDefault()
    if (!valid(next)) return
    setPicked(next)
    setHovered(null)
    cells.current.get(`${next.row}:${next.col}`)?.focus()
  }

  return (
    <figure className="m-0 [--label:0px] md:[--label:212px]">
      <div className="relative">
        {/* Month names and the today flag */}
        <div className="relative ml-[var(--label)] h-11 text-[13px] text-ink-soft" aria-hidden>
          {months.map((m, i) => (
            <span key={i} className="narrow absolute bottom-1.5 truncate" style={{ left: `${m.left}%`, width: `${m.width}%` }}>
              {m.label}{m.label === 'Jan' && <span className="hidden lg:inline"> {m.year}</span>}
            </span>
          ))}
          <span className="absolute top-0 -translate-x-1/2 rounded bg-ink px-1.5 text-[12px] font-semibold leading-5 text-white" style={{ left: `${todayAt}%` }}>Today</span>
        </div>

        <div className="pointer-events-none absolute bottom-0 left-[var(--label)] right-0 top-5" aria-hidden>
          {months.slice(1).map((m, i) => <span key={i} className="absolute bottom-0 top-6 w-px bg-rule/70" style={{ left: `${m.left}%` }} />)}
        </div>

        <div role="group" aria-label="Credits by month. Use the arrow keys to move between periods." onKeyDown={move} onMouseLeave={() => setHovered(null)}>
          {rows.map((l, row) => (
            <Fragment key={`${l.userCard.id}-${l.benefit.id}`}>
              {rows[row - 1]?.card.id !== l.card.id && (
                <p className={`relative ${row ? 'pt-4' : 'pt-1'} pb-1 text-[14px] font-semibold`}>
                  <span className="bg-white pr-2">{l.card.short}</span>
                </p>
              )}
              <div className="md:flex md:items-center">
                <p className="narrow relative flex w-full shrink-0 justify-between gap-2 pr-4 text-[14px] leading-6 text-ink-soft md:w-[var(--label)]">
                  <span className="truncate bg-white pr-1">{l.benefit.name}</span>
                  {l.benefit.amount !== null && <span className="num hidden md:inline">{money(l.benefit.amount)}</span>}
                </p>
                <div className={`ink-in relative h-[26px] min-w-0 flex-1 ${shown.row === row ? 'z-[1]' : ''}`}>
                  {l.timeline.map((p, col) => {
                    const at = placeIn(p, range.from, range.to)
                    const share = p.amount ? (p.used / p.amount) * 100 : 0
                    const isShown = shown.row === row && shown.col === col
                    const room = at.width * (1 - share / 100)
                    return (
                      <button
                        key={p.start}
                        ref={el => { if (el) cells.current.set(`${row}:${col}`, el); else cells.current.delete(`${row}:${col}`) }}
                        type="button"
                        tabIndex={current.row === row && current.col === col ? 0 : -1}
                        aria-pressed={current.row === row && current.col === col}
                        aria-label={`${l.card.short} ${l.benefit.name}, ${shortDate(p.start)} to ${shortDate(p.end)}: ${describe(l, p)}`}
                        onClick={() => setPicked({ row, col })}
                        onMouseEnter={() => setHovered({ row, col })}
                        className={`absolute inset-y-0 p-px ${isShown ? 'z-[1]' : ''}`}
                        style={{ left: `${at.left}%`, width: `${at.width}%` }}
                      >
                        <span className={`relative block h-full overflow-hidden rounded-[4px] ${BASE[p.state]} ${isShown ? 'ring-2 ring-ink ring-offset-1' : ''}`}>
                          {p.state !== 'captured' && share > 0 && <span className="absolute inset-y-0 left-0 border-r-2 border-white bg-green" style={{ width: `${share}%` }} />}
                          {(p.state === 'open' || p.state === 'expiring') && p.amount !== null && room > 16 && (
                            <span className={`narrow num absolute inset-y-0 hidden items-center px-2 text-[13px] font-semibold sm:flex ${p.state === 'expiring' ? 'text-white' : 'text-ink'}`} style={{ left: `${share}%` }}>
                              {money(p.left)} left
                            </span>
                          )}
                        </span>
                      </button>
                    )
                  })}
                </div>
              </div>
            </Fragment>
          ))}
        </div>

        <span className="pointer-events-none absolute bottom-0 left-[var(--label)] right-0 top-5" aria-hidden>
          <span className="absolute inset-y-0 w-0.5 -translate-x-1/2 bg-ink" style={{ left: `${todayAt}%` }} />
        </span>
      </div>

      {/* What the marked cell means */}
      <div className="mt-4 flex min-h-[64px] flex-wrap items-center justify-between gap-x-6 gap-y-2 rounded-lg bg-paper px-4 py-2.5" aria-live="polite">
        <p className="text-[15px]">
          <span className="font-semibold">{line.card.short} {line.benefit.name}</span>
          <span className="text-ink-soft"> · {shortDate(reading.start)} to {shortDate(reading.end)} · {CADENCE_LABEL[line.benefit.cadence].toLowerCase()}</span>
          <span className="num block">{describe(line, reading)}</span>
        </p>
        {onUse && (reading.state === 'open' || reading.state === 'expiring') && (
          <button type="button" className="btn btn-line" onClick={() => onUse(line)}>{line.benefit.kind === 'task' ? 'Mark done' : 'Mark used'}</button>
        )}
      </div>

      <figcaption className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-[13px] text-ink-soft">
        {LEGEND.map(([state, label]) => (
          <span key={state} className="inline-flex items-center gap-2"><span className={`h-3 w-5 rounded-[3px] ${BASE[state]}`} />{label}</span>
        ))}
      </figcaption>
    </figure>
  )
}
