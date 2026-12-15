/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      colors: {
        navy: {
          950: '#081523',
          900: '#0F2942',
          800: '#163A5C',
        },
      },
      boxShadow: {
        card: '0 2px 10px -2px rgba(15, 41, 66, 0.06), 0 1px 3px 0 rgba(15, 41, 66, 0.04)',
        'card-hover': '0 14px 28px -6px rgba(15, 41, 66, 0.12), 0 4px 10px -2px rgba(15, 41, 66, 0.06)',
      },
    },
  },
  plugins: [],
};
