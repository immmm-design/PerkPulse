import type { Metadata } from 'next'
import WalletScreen from '@/components/screens/WalletScreen'

export const metadata: Metadata = { title: 'Wallet' }

export default function Page() {
  return <WalletScreen />
}
