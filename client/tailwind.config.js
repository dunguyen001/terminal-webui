/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    './index.html',
    './src/**/*.{js,jsx,ts,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        bg: '#0f111a',
        fg: '#d6deeb',
        muted: '#8b9bb4',
        accent: '#4fb0ff',
      },
    },
  },
  plugins: [],
}
