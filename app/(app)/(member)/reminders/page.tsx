import type { Metadata } from 'next'
import Deadlines from '@/components/screens/Deadlines'

export const metadata: Metadata = { title: 'Deadlines' }

export default function Page() {
  return <Deadlines />
}
