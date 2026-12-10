import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        // Automotive-palet. Bevidst UDEN "Claude"-blaa/groenne toner og UDEN
        // Zeekrs egne firmafarver (jura: ingen antydet tilknytning).
        // 10-12 (Torben): lys/mørk skærm. Farverne er CSS-variabler (app/globals.css),
        // så hele paletten skifter på én gang. Lyse værdier = den oprindelige palet.
        // Grafit: kold grafit/charcoal. Kobber: varm accent. Bevidst UDEN "Claude"-
        // blå/grønne toner og UDEN Zeekrs egne firmafarver.
        grafit: {
          50: 'rgb(var(--g-50) / <alpha-value>)',
          100: 'rgb(var(--g-100) / <alpha-value>)',
          200: 'rgb(var(--g-200) / <alpha-value>)',
          300: 'rgb(var(--g-300) / <alpha-value>)',
          400: 'rgb(var(--g-400) / <alpha-value>)',
          500: 'rgb(var(--g-500) / <alpha-value>)',
          600: 'rgb(var(--g-600) / <alpha-value>)',
          700: 'rgb(var(--g-700) / <alpha-value>)',
          800: 'rgb(var(--g-800) / <alpha-value>)',
          900: 'rgb(var(--g-900) / <alpha-value>)',
          950: 'rgb(var(--g-950) / <alpha-value>)',
        },
        kobber: {
          50: 'rgb(var(--k-50) / <alpha-value>)',
          100: 'rgb(var(--k-100) / <alpha-value>)',
          200: 'rgb(var(--k-200) / <alpha-value>)',
          300: 'rgb(var(--k-300) / <alpha-value>)',
          400: 'rgb(var(--k-400) / <alpha-value>)',
          500: 'rgb(var(--k-500) / <alpha-value>)',
          600: 'rgb(var(--k-600) / <alpha-value>)',
          700: 'rgb(var(--k-700) / <alpha-value>)',
          800: 'rgb(var(--k-800) / <alpha-value>)',
          900: 'rgb(var(--k-900) / <alpha-value>)',
        },
        // Flader (kort, bokse) - hvid i lys, mørk grafit i mørk. Afløser bg-white.
        flade: 'rgb(var(--flade) / <alpha-value>)',
      },
      fontFamily: {
        // Archivo (industriel grotesk) til display/overskrifter - automotive, teknisk.
        display: ['Archivo', 'system-ui', 'sans-serif'],
        sans: ['system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
        mono: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
    },
  },
  plugins: [],
};

export default config;
