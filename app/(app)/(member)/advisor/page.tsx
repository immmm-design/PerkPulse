import type { Metadata } from 'next'
import Advisor from '@/components/screens/Advisor'

export const metadata: Metadata = { title: 'Which card' }

export default function Page() {
  return <Advisor />
}
