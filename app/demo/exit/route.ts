import { NextResponse, type NextRequest } from 'next/server'
import { DEMO_COOKIE } from '@/lib/env'
import { safePath } from '@/lib/membership'

export function GET(request: NextRequest) {
  const response = NextResponse.redirect(new URL(safePath(request.nextUrl.searchParams.get('to'), '/'), request.nextUrl.origin))
  response.cookies.delete(DEMO_COOKIE)
  return response
}
