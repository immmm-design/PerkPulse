import { NextResponse, type NextRequest } from 'next/server'
import { DEMO_COOKIE } from '@/lib/env'

/** Opens the app with a sample wallet. Everything the visitor changes stays in their browser. */
export function GET(request: NextRequest) {
  const response = NextResponse.redirect(new URL('/dashboard', request.nextUrl.origin))
  response.cookies.set(DEMO_COOKIE, '1', { path: '/', sameSite: 'lax', maxAge: 60 * 60 * 24 * 30 })
  return response
}
