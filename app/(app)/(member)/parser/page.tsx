import type { Metadata } from 'next'
import AddCredit from '@/components/screens/AddCredit'

export const metadata: Metadata = { title: 'Add a credit' }

export default function Page() {
  return <AddCredit />
}
