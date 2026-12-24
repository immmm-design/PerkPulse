import 'server-only'
import { cookies } from 'next/headers'
import { cache } from 'react'
import { accountsEnabled, DEMO_COOKIE } from './env'
import { getSupabaseServer } from './supabaseServer'

export type Viewer =
  | { mode: 'demo' }
  | { mode: 'account'; id: string; email: string }

/** Who is asking. Null means signed out. Cached for the length of one request. */
export const getViewer = cache(async (): Promise<Viewer | null> => {
  if (!accountsEnabled) return { mode: 'demo' }
  if ((await cookies()).get(DEMO_COOKIE)?.value === '1') return { mode: 'demo' }
  try {
    const { data } = await (await getSupabaseServer()).auth.getUser()
    return data.user ? { mode: 'account', id: data.user.id, email: data.user.email ?? '' } : null
  } catch (err) {
    console.error('Could not read the session:', err)
    return null
  }
})
