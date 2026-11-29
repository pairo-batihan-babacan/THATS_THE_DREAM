import type { Config } from "tailwindcss";

// Green redesign: the stock gray scale becomes a green-tinted neutral, and the
// old purple / indigo / violet / blue / red accents all resolve to one forest
// green scale. Existing utility classes keep working, they just render green.
const neutral = {
  50: '#F3F6EF',
  100: '#E4ECDD',
  200: '#D3DFCF',
  300: '#B7CDBE',
  400: '#7E9A88',
  500: '#5B7766',
  600: '#3F5A49',
  700: '#2D4A39',
  800: '#1F3A2B',
  900: '#14281D',
  950: '#0C1A12',
}

const green = {
  50: '#EEF7F0',
  100: '#DCEFE1',
  200: '#BFDDC9',
  300: '#93C4A5',
  400: '#5FA37D',
  500: '#3F8C62',
  600: '#2F7A52',
  700: '#256243',
  800: '#1F4D36',
  900: '#173A29',
  950: '#0F2A1D',
}

const config: Config = {
  darkMode: 'class',
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['var(--font-sans)', 'system-ui', 'sans-serif'],
        display: ['var(--font-display)', 'Georgia', 'serif'],
      },
      colors: {
        background: "var(--background)",
        foreground: "var(--foreground)",
        gray: neutral,
        slate: neutral,
        zinc: neutral,
        neutral,
        purple: green,
        violet: green,
        indigo: green,
        blue: green,
        red: green,
        paper: '#F3F6EF',
        mint: '#CFE8D5',
        sage: '#E4ECDD',
        forest: '#1F4D36',
        leaf: '#2F7A52',
      },
    },
  },
  plugins: [],
};
export default config;
