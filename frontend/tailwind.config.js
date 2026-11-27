/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#eef2ff',
          100: '#e0e7ff',
          500: '#6366f1',
          600: '#4f46e5', // Primary Brand Indigo
          700: '#4338ca',
        },
        accent: {
          500: '#f59e0b', // Amber (Run Code / Action)
          600: '#d97706',
        },
        surface: {
          dark: '#0f172a', // Monaco & terminal surface
          card: '#1e293b'
        }
      }
    },
  },
  plugins: [],
}
