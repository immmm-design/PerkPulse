import type { ReactNode } from 'react'
import SiteShell from '@/components/SiteShell'

export default function MarketingLayout({ children }: { children: ReactNode }) {
  return <SiteShell>{children}</SiteShell>
}
