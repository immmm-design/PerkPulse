import { BENEFITS, getCard } from '@/lib/catalog'
import { money } from '@/lib/ledger'
import { CADENCE_LABEL } from '@/lib/parse'

/** Window lengths in months, January to December. The card year is drawn for a card opened in April. */
const ROWS: { id: string; windows: number[]; count: string }[] = [
  { id: 'amex_uber_monthly', windows: Array(12).fill(1), count: '12 deadlines a year' },
  { id: 'chase_freedom_flex_quarterly', windows: [3, 3, 3, 3], count: '4 deadlines a year' },
  { id: 'amex_resy_semiannual', windows: [6, 6], count: '2 deadlines a year' },
  { id: 'csr_edit_annual', windows: [12], count: '1 deadline, December 31' },
  { id: 'csr_travel_annual', windows: [3, 9], count: '1 deadline, set by your fee month' },
]

/** One real credit per reset schedule. Each bar ends in a red tab: the last day to use it. */
export default function Resets() {
  return (
    <div>
      <div className="narrow mb-1 hidden text-[14px] text-ink-soft md:ml-[330px] md:grid md:grid-cols-12" aria-hidden>
        {['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'].map(m => <span key={m}>{m}</span>)}
      </div>
      <ul className="space-y-7 md:space-y-4">
        {ROWS.map(({ id, windows, count }) => {
          const benefit = BENEFITS.find(b => b.id === id)!
          return (
            <li key={id} className="md:flex md:items-center">
              <div className="mb-2 md:mb-0 md:w-[330px] md:shrink-0 md:pr-6">
                <p className="wide text-[19px] font-semibold leading-snug">{CADENCE_LABEL[benefit.cadence]}</p>
                <p className="num text-[15px]">
                  {getCard(benefit.cardId)!.short} {benefit.name}{benefit.amount !== null && `, ${money(benefit.amount)}`}
                  <span className="sr-only">. {count}</span>
                </p>
              </div>
              <div className="flex h-9 flex-1 md:h-11" aria-hidden>
                {windows.map((months, i) => (
                  <span key={i} className="p-px" style={{ width: `${(months / 12) * 100}%` }}>
                    {/* The card year that starts in April runs past December, so it has no end here. */}
                    <span className={`block h-full bg-ink ${id === 'csr_travel_annual' && i === 1 ? 'rounded-l-[4px]' : 'rounded-[4px] border-r-[5px] border-stamp'}`} />
                  </span>
                ))}
              </div>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
