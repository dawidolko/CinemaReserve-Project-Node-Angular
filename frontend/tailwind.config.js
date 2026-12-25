/* Tailwind reads the colours and fonts of the project from the variables in src/styles.scss, so both themes share the classes. */
/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{html,ts}'],
  theme: {
    screens: { sm: '560px', md: '800px', lg: '1080px', xl: '1320px' },
    colors: {
      transparent: 'transparent',
      current: 'currentColor',
      ground: 'var(--ground)',
      raise: 'var(--raise)',
      sunk: 'var(--sunk)',
      line: 'var(--line)',
      edge: 'var(--edge)',
      ink: 'var(--ink)',
      soft: 'var(--soft)',
      paper: 'var(--paper)',
      'paper-deep': 'var(--paper-deep)',
      print: 'var(--print)',
      bad: 'var(--bad)',
      good: 'var(--good)',
    },
    fontFamily: {
      display: ["'Special Gothic Expanded One'", "'Arial Black'", 'sans-serif'],
      text: ["'Special Gothic Variable'", 'Arial', 'sans-serif'],
    },
  },
  plugins: [],
};
