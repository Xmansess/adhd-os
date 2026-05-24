/** @type {import('tailwindcss').Config} */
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
    extend: {},
  },
  plugins: [],
}
