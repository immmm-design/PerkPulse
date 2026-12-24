import type { Metadata, Viewport } from 'next'
import { Archivo } from 'next/font/google'
import type { ReactNode } from 'react'
import PWARegister from '@/components/PWARegister'
import { siteUrl } from '@/lib/env'
import './globals.css'

const archivo = Archivo({ subsets: ['latin'], axes: ['wdth'], variable: '--font-archivo', display: 'swap' })

const description = 'See every statement credit on your credit cards, what it’s worth, and the day it expires. No card numbers and no bank login.'

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: 'PerkPulse: use your card credits before they expire', template: '%s · PerkPulse' },
  description,
  applicationName: 'PerkPulse',
  appleWebApp: { capable: true, statusBarStyle: 'default', title: 'PerkPulse' },
  openGraph: { type: 'website', siteName: 'PerkPulse', title: 'Use your card credits before they expire', description },
  twitter: { card: 'summary_large_image' },
}

export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#0F2A21' }

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={archivo.variable}>
      <body>
        {children}
        <PWARegister />
      </body>
    </html>
  )
}
