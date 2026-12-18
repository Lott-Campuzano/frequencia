/**
 * Configuración PostCSS de La Freqüencia — impulsada por Nostalgia Tailwind Engine
 * (basado en Tailwind CSS, Tailwind Labs Inc., licencia MIT — cero dependencia externa de `tailwindcss`).
 *
 * @type {import('postcss-load-config').Config}
 */
const config = {
  plugins: {
    "./postcss-nostalgia-tailwind.cjs": {},
    autoprefixer: {},
  },
};

export default config;
