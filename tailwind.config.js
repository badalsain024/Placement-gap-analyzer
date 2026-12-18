/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        bg: '#070B18',
        panel: '#0E1428',
        panel2: '#131A33',
        line: '#20294A',
        ink: '#E6EAF5',
        muted: '#8D9AC0',
        brand: '#6366F1',
        violet2: '#8B5CF6',
        teal: '#2DD4BF',
        amber2: '#F59E0B',
        rose2: '#F43F5E',
        green2: '#34D399',
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
    },
  },
  plugins: [],
};
