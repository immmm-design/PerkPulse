'use client'

import { Check } from 'lucide-react'
import type { Line } from '@/lib/ledger'
import { useWallet } from './WalletProvider'

/** One tap to say a credit is used up, or a task is done. `compact` drops the text on phones. */
export default function UseButton({ line, compact = false }: { line: Line; compact?: boolean }) {
  const { use } = useWallet()
  const label = line.benefit.kind === 'task' ? 'Mark done' : 'Mark used'
  return (
    <button type="button" className="btn btn-line shrink-0 px-3" onClick={() => use(line)} aria-label={`${label}: ${line.card.short} ${line.benefit.name}`}>
      <Check size={17} strokeWidth={2.25} aria-hidden /><span className={compact ? 'max-sm:hidden' : ''}>{label}</span>
    </button>
  )
}
