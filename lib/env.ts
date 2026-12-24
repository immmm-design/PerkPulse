/** NEXT_PUBLIC_ values are inlined at build time, so they must be read by their full name. */
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? ''
export const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? ''

/** Without Supabase there are no accounts, and every visitor gets the demo wallet. */
export const accountsEnabled = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY)

export const DEMO_COOKIE = 'pp_demo'

export function siteUrl(): string {
  const url = process.env.NEXT_PUBLIC_APP_URL
    || (process.env.VERCEL_PROJECT_PRODUCTION_URL && `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`)
    || 'http://localhost:3000'
  return url.replace(/\/$/, '')
}
