'use client'

import { useEffect } from 'react'

export default function ErrorPage({ error }: { error: Error & { digest?: string } }) {
  useEffect(() => console.error(error), [error])
  return (
    <main className="page-pad py-20">
      <h1 className="title">This page didn’t load</h1>
      <p className="mb-6 mt-2 text-[17px] text-ink-soft">That’s usually a brief connection problem. Your wallet is safe.</p>
      {/* A full reload, because a script that failed to download has to be fetched again. */}
      <button type="button" className="btn btn-ink" onClick={() => window.location.reload()}>Try again</button>
    </main>
  )
}
