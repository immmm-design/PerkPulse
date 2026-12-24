'use client'

import { useSyncExternalStore } from 'react'
import { iso } from './periods'
import type { ISODate } from './types'

const never = () => () => {}

/** The visitor's local date, or null in the prerendered page, which can't know it. */
export function useToday(): ISODate | null {
  return useSyncExternalStore(never, () => iso(new Date()), () => null)
}
