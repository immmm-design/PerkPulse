import { createBrowserClient } from '@supabase/ssr'
import type { SupabaseClient } from '@supabase/supabase-js'
import { accountsEnabled, SUPABASE_ANON_KEY, SUPABASE_URL } from './env'

let client: SupabaseClient | null = null

/** Browser client. Keeps the session in cookies so the server can read it too. */
export function getSupabase(): SupabaseClient {
  if (!accountsEnabled) throw new Error('Supabase is not configured')
  client ??= createBrowserClient(SUPABASE_URL, SUPABASE_ANON_KEY)
  return client
}
