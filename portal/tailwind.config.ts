import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './app/**/*.{ts,tsx}',
    './components/**/*.{ts,tsx}',
    './lib/**/*.{ts,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          green: '#3a4a3a',
          'green-dark': '#2a352a',
          'green-light': '#5f725f',
          gold: '#d4a574',
          'gold-light': '#e8c9a0',
        },
        // Warm, green-biased neutral ramp mapped over Tailwind's cool `slate`.
        // The app already uses slate consistently, so this quietly warms every
        // screen at once — reads as chosen, not a default cool grey.
        slate: {
          50:  '#f6f7f2',
          100: '#eef0e9',
          200: '#e3e6df',
          300: '#cdd2c8',
          400: '#9aa196',
          500: '#6c746a',
          600: '#59615a',
          700: '#414a41',
          800: '#2b322b',
          900: '#1b211a',
          950: '#121711',
        },
        // Design tokens. globals.css reads its --ff-* variables from here. These must
        // be plain hex: Tailwind can't make a tint like bg-ff-green/10 from a var().
        ground:    '#f4f5f0',  // warm off-white app background
        surface:   '#ffffff',  // cards, panels
        'surface-2': '#fafbf7',  // subtle inset
        ink:       '#1b211a',  // primary text (green-black)
        'ink-2':   '#59615a',  // secondary text
        'ink-3':   '#8a918a',  // faint text / captions
        line:      '#e3e6df',  // hairline borders
        'line-2':  '#eceee8',  // softer dividers
        'ff-green': '#3a4a3a',
        'ff-green-deep': '#2b382b',
        'ff-green-soft': '#eef3ee',
        'ff-gold':  '#c8924a',  // accent
        'ff-gold-ink': '#a2762f',  // accent text on light
        'ff-gold-soft': '#f2e9d8',
        'ff-gold-light': '#e8c9a0',
      },
      fontFamily: {
        sans: ['Sora', 'system-ui', 'sans-serif'],
        mono: ['var(--font-mono)', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
    },
  },
  plugins: [],
}

export default config
