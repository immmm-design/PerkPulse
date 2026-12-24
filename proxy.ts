import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import { accountsEnabled, DEMO_COOKIE, SUPABASE_ANON_KEY, SUPABASE_URL } from '@/lib/env'

/** Refreshes the Supabase session cookie. Server Components can read cookies but not write them. */
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request })
  if (!accountsEnabled || request.cookies.get(DEMO_COOKIE)?.value === '1') return response

  const supabase = createServerClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: toSet => {
        for (const { name, value } of toSet) request.cookies.set(name, value)
        // Rebuild the response so this same request sees the refreshed cookies.
        response = NextResponse.next({ request })
        for (const { name, value, options } of toSet) response.cookies.set(name, value, options)
      },
    },
  })
  await supabase.auth.getUser()
  return response
}

export const config = {
  // Skip static files, and the Stripe webhook, which has no session.
  matcher: ['/((?!_next/static|_next/image|icons/|sw.js|manifest.webmanifest|icon.svg|apple-icon|opengraph-image|api/stripe/webhook).*)'],
}
