import type { Metadata } from 'next'
import Credits from '@/components/screens/Credits'

export const metadata: Metadata = { title: 'Credits' }

export default function Page() {
  return <Credits />
}
