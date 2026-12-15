/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        brand: 'var(--brand-primary)',
        'brand-dark': 'var(--brand-dark)',
        accent: 'var(--brand-accent)',
        'accent-dark': 'var(--brand-accent-dark)',
        'brand-tint': 'var(--brand-tint)',
        ink: '#0F1B2D',
        muted: '#71717A',
        line: '#E4E4E7',
        subtle: '#F9FAFB',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['Montserrat', 'Inter', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
    },
  },
  plugins: [],
}
