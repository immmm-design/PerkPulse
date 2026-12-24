import { NextResponse, type NextRequest } from 'next/server'
import { accountsEnabled, DEMO_COOKIE } from '@/lib/env'
import { safePath } from '@/lib/membership'
import { getSupabaseServer } from '@/lib/supabaseServer'

/** Magic links land here with a one-time code, which we trade for a session. */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl
  const code = searchParams.get('code')

  if (code && accountsEnabled) {
    const { error } = await (await getSupabaseServer()).auth.exchangeCodeForSession(code)
    if (!error) {
      const response = NextResponse.redirect(new URL(safePath(searchParams.get('next')), origin))
      response.cookies.delete(DEMO_COOKIE)
      return response
    }
    console.error('Magic link exchange failed:', error.message)
  }
  return NextResponse.redirect(new URL('/login?error=link', origin))
}
