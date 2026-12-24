import 'server-only'
import { NextResponse } from 'next/server'
import { userHasAccess } from './subscription'
import { getViewer, type Viewer } from './viewer'

/** Lets demo visitors and paying (or trialing) accounts through. Returns a response to send back otherwise. */
export async function requireAccess(): Promise<{ viewer: Viewer } | { denied: NextResponse }> {
  const viewer = await getViewer()
  if (!viewer) return { denied: NextResponse.json({ error: 'Sign in first.' }, { status: 401 }) }
  if (viewer.mode === 'account' && !(await userHasAccess(viewer.id))) {
    return { denied: NextResponse.json({ error: 'Your trial has ended.' }, { status: 402 }) }
  }
  return { viewer }
}
