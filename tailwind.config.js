/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        festive: {
          red: '#B91C1C',
          redDark: '#991B1B',
          green: '#166534',
          greenDark: '#14532D',
          cream: '#FFF8F0',
          gold: '#D97706',
          goldLight: '#FDE68A',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
