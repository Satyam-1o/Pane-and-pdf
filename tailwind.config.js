// Colors come from CSS variables in src/styles/theme.css — restyle the app there.
const c = (n) => `rgb(var(--c-${n}) / <alpha-value>)`;
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: c('bg'),
        surface: c('surface'),
        'surface-2': c('surface-2'),
        line: c('line'),
        fg: c('fg'),
        muted: c('muted'),
        brand: c('brand'),
        'brand-fg': c('brand-fg'),
        danger: c('danger'),
        ok: c('ok'),
        side: c('side'),
        'side-fg': c('side-fg'),
        'accent-1': c('accent-1'),
        'accent-2': c('accent-2'),
        'accent-3': c('accent-3'),
        'accent-4': c('accent-4'),
        'accent-5': c('accent-5'),
        'accent-6': c('accent-6'),
        'accent-7': c('accent-7'),
      },
      borderRadius: { ui: 'var(--radius)' },
      fontFamily: {
        sans: 'var(--font-sans)',
        display: 'var(--font-display)',
        mono: 'var(--font-mono)',
      },
    },
  },
  plugins: [],
};
