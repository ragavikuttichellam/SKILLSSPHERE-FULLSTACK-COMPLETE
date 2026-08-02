/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        primary: { DEFAULT: '#6C47FF', dark: '#5035D4', light: '#EEE9FF' },
        accent: { DEFAULT: '#00C896', dark: '#00A07A' },
      },
    },
  },
  plugins: [],
};
