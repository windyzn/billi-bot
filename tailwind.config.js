/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './App.tsx', './index.tsx', './components/**/*.tsx'],
  theme: {
    extend: {
      colors: {
        // Semantic tokens: swap automatically in dark mode (see index.css)
        page: 'rgb(var(--page) / <alpha-value>)',
        surface: 'rgb(var(--surface) / <alpha-value>)',
        ink: 'rgb(var(--ink) / <alpha-value>)',
        'ink-soft': 'rgb(var(--ink-soft) / <alpha-value>)',
        'ink-faint': 'rgb(var(--ink-faint) / <alpha-value>)',
        accent: 'rgb(var(--accent) / <alpha-value>)',
        'on-accent': 'rgb(var(--on-accent) / <alpha-value>)',
        // Fixed palette colours
        espresso: '#542916',
        'espresso-on-miel': '#936636', // Espresso at 60% over Miel doré, solid
        eau: '#B79858',
        terre: '#A13A1E',
        porcelaine: '#88B8CE',
        nuage: '#FEFAF0',
        miel: '#F1C166',
        sage: '#7A8F6A',
      },
      fontFamily: {
        sans: ['"DM Sans"', 'system-ui', 'sans-serif'],
        heading: ['Poppins', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
