import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'PerkPulse',
    short_name: 'PerkPulse',
    description: 'Use your card credits before they expire.',
    id: '/dashboard',
    start_url: '/dashboard',
    display: 'standalone',
    background_color: '#F3F7F3',
    theme_color: '#0F2A21',
    categories: ['finance', 'productivity'],
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  }
}
