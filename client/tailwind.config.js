const c = (name) => `rgb(var(--c-${name}) / <alpha-value>)`;

// Colours come from CSS variables that are set from src/config/brand.config.js
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: { ivory: c('ivory'), sand: c('sand'), navy: c('navy'), gold: c('gold'), ink: c('ink') },
      fontFamily: {
        serif: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        sans: ['Manrope', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
