'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'

/** After checkout, Stripe confirms by webhook a few seconds later. Re-reads the page until it lands. */
export default function WaitForPayment() {
  const router = useRouter()
  const [tries, setTries] = useState(0)
  useEffect(() => {
    if (tries >= 10) return
    const timer = setTimeout(() => { router.refresh(); setTries(n => n + 1) }, 2000)
    return () => clearTimeout(timer)
  }, [tries, router])

  return (
    <p role="status" className="mt-4 rounded-lg bg-mint-pale p-4">
      {tries < 10 ? 'Checking with Stripe that your payment went through.' : 'Stripe hasn’t confirmed the payment yet. Your card was only charged if you got a receipt. Reload in a few minutes.'}
    </p>
  )
}
