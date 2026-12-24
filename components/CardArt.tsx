import { useId } from 'react'
import { rosette, swell, weave } from '@/lib/guilloche'
import type { Card } from '@/lib/types'

const W = 320
const H = 202

/** A card drawn from its own guilloché pattern. No issuer logos or trademarks. */
export default function CardArt({ card, nickname, className = '' }: { card: Card; nickname?: string; className?: string }) {
  const id = useId()
  const { base, line, text, pattern, petals, depth, x, y } = card.art

  const copies = pattern === 'waves' ? 22 : pattern === 'rosette' ? 9 : 1
  const path = pattern === 'waves' ? swell(W + 60, 26 * depth + 8, petals / 2) : pattern === 'rosette' ? rosette(150, petals, depth) : weave(150, petals, depth)
  const place = (i: number) => pattern === 'waves'
    ? `translate(${-30 + i * 2.2} ${-12 + i * 11})`
    : `translate(${x * W} ${y * H}) rotate(${(i * 360) / petals / copies})`

  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={card.name} className={`block w-full rounded-[4.5%/7%] ${className}`} style={{ background: base }}>
      <defs>
        <path id={`${id}p`} d={path} />
        <linearGradient id={`${id}g`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.22" />
          <stop offset="0.5" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.14" />
        </linearGradient>
        {/* Thins the line work out behind the text. */}
        <linearGradient id={`${id}f`}>
          <stop offset="0.12" stopColor="#fff" stopOpacity={pattern === 'waves' ? 0.3 : 0} />
          <stop offset="0.62" stopColor="#fff" />
        </linearGradient>
        <mask id={`${id}m`}><rect width={W} height={H} fill={`url(#${id}f)`} /></mask>
      </defs>
      <rect width={W} height={H} fill={`url(#${id}g)`} />
      <g mask={`url(#${id}m)`}><g fill="none" stroke={line} strokeWidth="0.75" opacity="0.7">
        {Array.from({ length: copies }, (_, i) => <use key={i} href={`#${id}p`} transform={place(i)} />)}
        {pattern === 'rosette' && Array.from({ length: 5 }, (_, i) => (
          <use key={`in${i}`} href={`#${id}p`} transform={`${place(i * 1.8)} scale(0.46)`} strokeWidth="1.4" />
        ))}
      </g></g>
      <g transform="translate(22 74)">
        <rect width="38" height="28" rx="5" fill={line} opacity="0.55" />
        <path d="M0 9.5h13M0 18.5h13M25 9.5h13M25 18.5h13M13 0v28M25 0v28" stroke={base} strokeWidth="1.3" />
      </g>
      <g fill={text} fontFamily="var(--font-archivo), Arial, sans-serif">
        <text x="22" y="34" fontSize="13" fontWeight="500">{card.issuer}</text>
        <text x="22" y={nickname ? 160 : 178} fontSize="19" fontWeight="650" style={{ fontStretch: '114%' }}>{card.short}</text>
        {nickname && <text x="22" y="180" fontSize="13">{nickname}</text>}
      </g>
    </svg>
  )
}
