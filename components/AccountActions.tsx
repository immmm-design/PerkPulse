'use client'

import { useState, type FormEvent } from 'react'
import { getSupabase } from '@/lib/supabase'

export function SignOut() {
  const [error, setError] = useState(false)
  async function signOut() {
    const { error } = await getSupabase().auth.signOut()
    if (error) return setError(true)
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- a full load clears the wallet from memory
    window.location.assign('/')
  }
  return (
    <>
      <button type="button" className="btn btn-line" onClick={signOut}>Sign out</button>
      {error && <p role="alert" className="mt-2">You’re still signed in. Check your connection and try again.</p>}
    </>
  )
}

export function DeleteAccount({ email }: { email: string }) {
  const [typed, setTyped] = useState('')
  const [state, setState] = useState<'idle' | 'busy' | 'error'>('idle')

  async function remove(e: FormEvent) {
    e.preventDefault()
    setState('busy')
    try {
      const res = await fetch('/api/account', { method: 'DELETE' })
      if (!res.ok) throw new Error(String(res.status))
      await getSupabase().auth.signOut({ scope: 'local' })
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- a full load clears the wallet from memory
      window.location.assign('/')
    } catch (err) {
      console.error('Account deletion failed:', err)
      setState('error')
    }
  }

  return (
    <form onSubmit={remove}>
      <label className="label" htmlFor="confirm">Type {email} to confirm</label>
      <div className="flex flex-wrap gap-3">
        <input id="confirm" className="field max-w-[320px]" autoComplete="off" value={typed} onChange={e => setTyped(e.target.value)} />
        <button type="submit" className="btn btn-danger" disabled={state === 'busy' || typed.trim().toLowerCase() !== email.toLowerCase()}>{state === 'busy' ? 'Deleting' : 'Delete account'}</button>
      </div>
      {state === 'error' && <p role="alert" className="mt-2 font-medium text-stamp-dark">Your account wasn’t deleted. Try again in a minute.</p>}
    </form>
  )
}
