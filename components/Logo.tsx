/** Twelve monthly credits in a ring, one about to lapse. */
export function Mark({ size = 28, ink = '#0F2A21', stamp = '#C8371B' }: { size?: number; ink?: string; stamp?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden className="shrink-0">
      {Array.from({ length: 12 }, (_, i) => (
        <rect key={i} x="14.1" y="1.5" width="3.8" height="8.6" rx="1.5" fill={i === 1 ? stamp : ink} transform={`rotate(${i * 30} 16 16)`} />
      ))}
    </svg>
  )
}

export default function Logo() {
  return (
    <span className="inline-flex items-center gap-2.5">
      <Mark />
      <span className="wide text-[19px] font-bold">PerkPulse</span>
    </span>
  )
}
