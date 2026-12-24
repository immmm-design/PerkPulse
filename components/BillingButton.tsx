'use client'

import { useState } from 'react'

/** Opens Stripe Checkout or the billing portal. */
export default function BillingButton({ to, children, className = 'btn-ink' }: { to: 'checkout' | 'portal'; children: string; className?: string }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function go() {
    setBusy(true)
    setError('')
    try {
      const res = await fetch(`/api/stripe/${to}`, { method: 'POST' })
      const body = await res.json()
      if (!res.ok) throw new Error(body.error)
      window.location.assign(body.url)
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : 'That didn’t open. Try again in a minute.')
      setBusy(false)
    }
  }

  return (
    <div>
      <button type="button" className={`btn ${className}`} onClick={go} disabled={busy}>{busy ? 'Opening' : children}</button>
      {error && <p role="alert" className="mt-2 text-[15px] font-medium text-stamp-dark">{error}</p>}
    </div>
  )
}
