/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: [
    './src/pages/**/*.{js,jsx}',
    './src/components/**/*.{js,jsx}',
    './src/app/**/*.{js,jsx}',
  ],
  theme: {
    extend: {
      colors: {
        cream: '#FAF6F0',
        beige: '#F2ECE1',
        charcoal: '#1C1917',
        champagne: '#C8A97E',
        'champagne-dark': '#D4B588',
        'warm-border': '#E6DDD0',
        'obsidian-bg': '#121110',
        'obsidian-card': '#1C1A18',
        'obsidian-border': '#2E2B27',
      },
      fontFamily: {
        sans: ['var(--font-inter)', 'system-ui', 'sans-serif'],
        serif: ['var(--font-cormorant)', 'Georgia', 'serif'],
      },
    },
  },
  plugins: [],
};
