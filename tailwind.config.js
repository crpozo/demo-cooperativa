/** @type {import('tailwindcss').Config} */
// Sistema de diseño de la demo. Los colores de marca salen de src/index.css (variables CSS).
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
        ink: '#172B3A',
        muted: '#5B6B79',
        line: '#DFE4EA',
        subtle: '#F5F7FA',
        // Tienda financiera: paleta institucional propia de esa área.
        tn: '#073B63',
        'tn-deep': '#082B49',
        ty: '#F4B400',
        tr: '#C8102E',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['Inter', 'system-ui', 'sans-serif'],
        manrope: ['Manrope', 'Inter', 'system-ui', 'sans-serif'],
        // Sin tipografía monoespaciada en la interfaz: las cifras usan Inter con números tabulares (.num).
        mono: ['Inter', 'system-ui', 'sans-serif'],
      },
      // Radios contenidos: superficies de 8 px como máximo, controles de 6 px.
      borderRadius: {
        sm: '3px',
        md: '5px',
        lg: '6px',
        xl: '8px',
        '2xl': '10px',
      },
    },
  },
  plugins: [],
}
