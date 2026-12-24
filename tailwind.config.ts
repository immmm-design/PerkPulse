import type { Config } from 'tailwindcss'

/**
 * The palette comes from cheque paper: pale mint stock, deep green ink, and a red stamp.
 * `green` and `stamp` always mean used and expiring. Don't use them for decoration.
 */
const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  theme: {
    colors: {
      transparent: 'transparent',
      current: 'currentColor',
      white: '#FFFFFF',
      paper: '#F3F7F3',
      mint: { DEFAULT: '#CDE8D9', deep: '#9CCBB3', pale: '#E3F1E9' },
      ink: { DEFAULT: '#0F2A21', soft: '#48625A' },
      rule: '#D3DFD7',
      green: { DEFAULT: '#0E7A55', dark: '#0A5E41' },
      stamp: { DEFAULT: '#C8371B', dark: '#A32A12', pale: '#FBE8E3' },
    },
    extend: {
      fontFamily: { sans: ['var(--font-archivo)', 'Arial', 'sans-serif'] },
      maxWidth: { page: '1160px' },
      borderRadius: { panel: '14px' },
    },
  },
  plugins: [],
}

export default config
