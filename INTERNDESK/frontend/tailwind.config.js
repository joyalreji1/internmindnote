/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        navy: {
          950: '#091B2E',
          900: '#0F2942',
          800: '#163A5C',
          700: '#1E4C78',
          600: '#276199',
        },
        portal: {
          primary: '#2563EB',
          header: '#0F2942',
          headerDark: '#091B2E',
          light: '#EFF6FF',
          section: '#DBEAFE',
          bg: '#F8FAFC',
          border: '#E2E8F0',
          borderDark: '#CBD5E1',
          text: '#0F172A',
          muted: '#64748B',
          successBg: '#ECFDF5',
          successText: '#065F46',
          warningBg: '#FFFBEB',
          warningText: '#92400E',
          error: '#DC2626',
          errorBg: '#FEF2F2',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
        display: ['Plus Jakarta Sans', 'Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 3px 0 rgba(15, 41, 66, 0.06), 0 1px 2px -1px rgba(15, 41, 66, 0.04)',
        'card-hover': '0 10px 25px -5px rgba(15, 41, 66, 0.08), 0 4px 10px -4px rgba(15, 41, 66, 0.05)',
      },
    },
  },
  plugins: [],
};
