/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        dark: {
          950: '#06090e',
          900: '#0b111a',
          850: '#0f1724',
          800: '#141e30',
          700: '#1e2c44',
          600: '#2b3c58',
        },
        brand: {
          blue: '#2563eb',
          accent: '#3b82f6',
        },
        slot: {
          free: '#10b981',
          occupied: '#ef4444',
          reserved: '#f59e0b',
          unknown: '#6b7280',
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'monospace'],
      },
    },
  },
  plugins: [],
}
