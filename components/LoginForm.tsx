'use client'

import { useState, type FormEvent } from 'react'
import { getSupabase } from '@/lib/supabase'

export default function LoginForm({ linkFailed }: { linkFailed: boolean }) {
  const [email, setEmail] = useState('')
  const [state, setState] = useState<'idle' | 'busy' | 'sent'>('idle')
  const [error, setError] = useState(linkFailed ? 'That link has expired or was already used. Send yourself a new one.' : '')

  async function send(e: FormEvent) {
    e.preventDefault()
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setError('Enter a full email address, like name@example.com.')
    setState('busy')
    setError('')
    try {
      const { error } = await getSupabase().auth.signInWithOtp({
        email: email.trim(), options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
      })
      if (error) throw error
      setState('sent')
    } catch (err) {
      const status = (err as { status?: number }).status
      setError(status === 429 ? 'Too many tries. Wait a minute, then send another.' : 'The email didn’t send. Check your connection and try again.')
      setState('idle')
    }
  }

  if (state === 'sent') {
    return (
      <div role="status">
        <h1 className="title">Check your email</h1>
        <p className="mt-2 text-[17px] text-ink-soft">We sent a sign-in link to <strong className="break-words font-semibold text-ink">{email.trim()}</strong>. Open it in this browser.</p>
        <button type="button" className="btn btn-quiet -ml-2 mt-4" onClick={() => setState('idle')}>Use a different email</button>
      </div>
    )
  }

  return (
    <form onSubmit={send} noValidate>
      <h1 className="title">Sign in</h1>
      <p className="mb-6 mt-2 text-[17px] text-ink-soft">We’ll email you a link. New here? The same link starts your free 30 days.</p>
      <label className="label" htmlFor="email">Email</label>
      <input id="email" type="email" autoComplete="email" inputMode="email" className="field" value={email} onChange={e => { setEmail(e.target.value); setError('') }} aria-invalid={Boolean(error)} aria-describedby={error ? 'email-error' : undefined} />
      {error && <p id="email-error" role="alert" className="mt-2 text-[15px] font-medium text-stamp-dark">{error}</p>}
      <button type="submit" className="btn btn-ink mt-4 w-full" disabled={state === 'busy'}>{state === 'busy' ? 'Sending' : 'Email me a link'}</button>
    </form>
  )
}
