/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        bg: 'rgb(var(--bg) / <alpha-value>)',
        elevated: 'rgb(var(--bg-elevated) / <alpha-value>)',
        surface: 'rgb(var(--surface) / <alpha-value>)',
        ink: 'rgb(var(--ink) / <alpha-value>)',
        muted: 'rgb(var(--ink-muted) / <alpha-value>)',
        faint: 'rgb(var(--ink-faint) / <alpha-value>)',
        line: 'rgb(var(--line) / <alpha-value>)',
        accent: 'rgb(var(--accent) / <alpha-value>)',
        accent2: 'rgb(var(--accent-2) / <alpha-value>)',
        magenta: 'rgb(var(--accent-3) / <alpha-value>)',
        azure: 'rgb(var(--accent-4) / <alpha-value>)',
        success: 'rgb(var(--success) / <alpha-value>)',
        warning: 'rgb(var(--warning) / <alpha-value>)',
        danger: 'rgb(var(--danger) / <alpha-value>)',
      },
      fontFamily: {
        display: ['"Space Grotesk Variable"', '"Inter Variable"', 'system-ui', 'sans-serif'],
        sans: ['"Inter Variable"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        glow: '0 0 70px -16px rgb(var(--glow) / 0.65)',
        lift: '0 40px 90px -50px rgb(var(--glow) / 0.8)',
      },
      borderRadius: {
        xl2: '1.35rem',
        xl3: '1.9rem',
      },
      keyframes: {
        drift: {
          '0%, 100%': { transform: 'translate3d(0,0,0) scale(1)' },
          '50%': { transform: 'translate3d(0,-18px,0) scale(1.04)' },
        },
        aurora: {
          '0%, 100%': { transform: 'translate3d(-4%, 0, 0) rotate(0deg)' },
          '50%': { transform: 'translate3d(6%, -6%, 0) rotate(8deg)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        orbit: {
          to: { transform: 'rotate(360deg)' },
        },
      },
      animation: {
        drift: 'drift 14s ease-in-out infinite',
        aurora: 'aurora 24s ease-in-out infinite',
        shimmer: 'shimmer 1.8s linear infinite',
        orbit: 'orbit 22s linear infinite',
      },
    },
  },
  plugins: [],
}
