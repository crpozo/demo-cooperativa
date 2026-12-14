/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        brand: 'var(--brand-primary)',
        'brand-tint': 'var(--brand-tint)',
        canvas: '#F7F6F2',
        surface: '#FFFFFF',
        line: '#E6E4DD',
        ink: '#111312',
        graphite: '#5C615E',
        amber: { DEFAULT: '#B45309', tint: '#FBF3E4', line: '#EBD9B4' },
        emerald: { DEFAULT: '#0F5132', tint: '#E9F3EC', line: '#C5DECD' },
        crimson: { DEFAULT: '#9F1239', tint: '#FAEBEF', line: '#EBC6D0' },
        agent: {
          bg: '#121413',
          raised: '#181B19',
          line: '#242725',
          text: '#E8E6E0',
          muted: '#8B908C',
          ok: '#7FBF9A',
          run: '#E0A458',
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        serif: ['"Instrument Serif"', 'Georgia', 'serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
    },
  },
  plugins: [],
}
