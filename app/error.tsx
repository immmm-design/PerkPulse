'use client'

import { useEffect } from 'react'

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => console.error(error), [error])
  return (
    <main className="page-pad py-20">
      <h1 className="title">This page didn’t load</h1>
      <p className="mb-6 mt-2 text-[17px] text-ink-soft">Something broke on our side. Your wallet is safe.</p>
      <button type="button" className="btn btn-ink" onClick={reset}>Try again</button>
    </main>
  )
}
