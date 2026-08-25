/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      colors: {
        navy: {
          950: '#080d1a',
          900: '#0d1526',
          800: '#131f38',
          700: '#1a2a4a',
          600: '#1f3360',
        },
        electric: {
          400: '#4da6ff',
          500: '#2590ff',
          600: '#0a7aff',
        },
      },
      keyframes: {
        wave: {
          '0%, 100%': { transform: 'scaleY(0.4)', opacity: '0.5' },
          '50%':       { transform: 'scaleY(1.0)', opacity: '1'   },
        },
        fadeUp: {
          from: { opacity: '0', transform: 'translateY(12px)' },
          to:   { opacity: '1', transform: 'translateY(0)'    },
        },
        pulseDot: {
          '0%, 100%': { opacity: '1', transform: 'scale(1)'   },
          '50%':      { opacity: '0.4', transform: 'scale(0.7)' },
        },
      },
      animation: {
        wave:      'wave 1.1s ease-in-out infinite',
        'fade-up': 'fadeUp 0.45s ease forwards',
        pulseDot:  'pulseDot 1.2s ease-in-out infinite',
      },
    },
  },
  plugins: [],
}
