import { swell } from '@/lib/guilloche'

/** The engraved line work behind mint sections. Decorative. */
export default function SecurityPaper({ className = '' }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 1600 600" preserveAspectRatio="xMidYMid slice" className={`pointer-events-none absolute inset-0 h-full w-full ${className}`}>
      <defs>
        <path id="paper-a" d={swell(1760, 90, 2.5)} />
        <path id="paper-b" d={swell(1760, 74, 3.5, 2)} />
      </defs>
      <g fill="none" stroke="#6FAE90" strokeWidth="1" opacity="0.5">
        {Array.from({ length: 26 }, (_, i) => <use key={i} href="#paper-a" transform={`translate(${-80 + i * 3} ${-40 + i * 27})`} />)}
        {Array.from({ length: 26 }, (_, i) => <use key={`b${i}`} href="#paper-b" transform={`translate(${-80 - i * 2} ${-20 + i * 27})`} />)}
      </g>
    </svg>
  )
}
