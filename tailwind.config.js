/** @type {import('tailwindcss').Config} */
// Pocket Notebook palette
const blockColors = ['amber', 'orange', 'rose', 'sky', 'indigo', 'emerald', 'purple', 'stone'];

const safelist = [];
blockColors.forEach((c) => {
  safelist.push(`bg-${c}-50`, `bg-${c}-50/60`, `bg-${c}-100`, `bg-${c}-200`, `bg-${c}-300`, `bg-${c}-400`, `bg-${c}-500`);
  safelist.push(`text-${c}-500`, `text-${c}-600`, `text-${c}-700`);
  safelist.push(`ring-${c}-100`, `ring-${c}-200`, `ring-${c}-300`);
  safelist.push(`border-${c}-200`, `border-${c}-300`);
});

export default {
  content: [
    "./index.html",
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  safelist,
  theme: {
    extend: {
      colors: {
        // === Pocket Notebook palette ===
        // Paper tones — backgrounds
        paper: {
          DEFAULT: '#f6efe1',
          50:  '#fdfaf2',
          100: '#faf4e6',
          200: '#f3e9cf',
          300: '#e8d8a8',  // hairline-warm
          400: '#d5c8aa',  // hairline
          500: '#c6b793',
        },
        // Ink tones — text
        ink: {
          DEFAULT: '#2a1e10',   // body / headlines
          50:  '#f2ede2',
          100: '#d8cdb4',
          200: '#b5a37e',
          300: '#8c7556',       // ink-faded
          400: '#705a3c',
          500: '#56432a',       // ink-soft
          600: '#3d2e1b',
          700: '#2a1e10',
        },
        // Oxblood — single accent
        oxblood: {
          DEFAULT: '#7c2d12',
          50:  '#fbeae3',
          100: '#f5c9b9',
          200: '#e9a18b',
          300: '#d97757',
          400: '#b54a3d',       // accent-soft
          500: '#7c2d12',
          600: '#5a1f0c',
          700: '#3d1408',
        },
      },
      fontFamily: {
        // serif headlines + italic captions
        display: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        // body text — humanist serif for readability
        body: ['"Source Serif Pro"', 'Georgia', 'serif'],
        // mono for time stamps, numbers, kbd-like accents
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
        // keep sans available for utility (system fallback)
        sans: ['"Source Serif Pro"', 'Georgia', 'serif'],
      },
      letterSpacing: {
        eyebrow: '0.18em',
      },
      borderRadius: {
        notebook: '2px',
      },
      boxShadow: {
        seal: 'inset 0 1px 2px rgba(0,0,0,.3)',
      },
    },
  },
  plugins: [],
}
