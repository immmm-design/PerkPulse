import { redirect } from 'next/navigation'
import type { ReactNode } from 'react'
import { AppHeader, BottomNav, DemoBar } from '@/components/AppNav'
import { ToastProvider } from '@/components/Toasts'
import WalletProvider from '@/components/WalletProvider'
import { aiEnabled } from '@/lib/ai'
import { getViewer } from '@/lib/viewer'

export default async function AppLayout({ children }: { children: ReactNode }) {
  const viewer = await getViewer()
  if (!viewer) redirect('/login')
  const account = viewer.mode === 'account'

  return (
    <ToastProvider>
      <WalletProvider userId={account ? viewer.id : null} aiEnabled={account && aiEnabled()}>
        <DemoBar />
        <AppHeader />
        <main className="flex-1 pb-28 md:pb-16">{children}</main>
        <BottomNav />
      </WalletProvider>
    </ToastProvider>
  )
}
