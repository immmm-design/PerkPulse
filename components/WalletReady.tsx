'use client'

import type { ReactNode } from 'react'
import { useWallet } from './WalletProvider'

/** Holds a page's shape while the wallet loads, and offers a retry if it can't. */
export default function WalletReady({ children }: { children: ReactNode }) {
  const { status, retry } = useWallet()
  if (status === 'ready') return children
  if (status === 'error') {
    return (
      <div className="page-pad py-16">
        <h1 className="title">Your wallet didn’t load</h1>
        <p className="mb-6 mt-2 text-ink-soft">Your data is safe. This is usually a connection problem.</p>
        <button type="button" className="btn btn-ink" onClick={retry}>Try again</button>
      </div>
    )
  }
  return (
    <div className="page-pad space-y-5 py-8" role="status" aria-label="Loading your wallet">
      <div className="h-9 w-2/3 max-w-md rounded-lg bg-mint-pale" />
      <div className="h-56 rounded-panel bg-mint-pale" />
      <div className="h-80 rounded-panel bg-white" />
    </div>
  )
}
