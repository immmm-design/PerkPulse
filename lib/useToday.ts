'use client'

import { useSyncExternalStore } from 'react'
import { iso } from './periods'
import type { ISODate } from './types'

const never = () => () => {}

/**
 * The visitor's local date. The server can't know it, so the first paint uses `serverDay`
 * and the browser corrects it straight after.
 */
export function useToday(serverDay: ISODate): ISODate {
  return useSyncExternalStore(never, () => iso(new Date()), () => serverDay)
}
