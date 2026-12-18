/**
 * Configuración del motor de utilidades Nostalgia Tailwind Engine para La Freqüencia.
 * Basado en Tailwind CSS (Tailwind Labs Inc., licencia MIT — https://github.com/tailwindlabs/tailwindcss).
 */
import type { NostalgiaTailwindConfig as Config } from "./src/design-system/tailwind-engine/types";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "rgb(var(--ink-rgb) / <alpha-value>)",
        paper: "rgb(var(--paper-rgb) / <alpha-value>)",
        "paper-dim": "rgb(var(--paper-dim-rgb) / <alpha-value>)",
        surface: "rgb(var(--surface-rgb) / <alpha-value>)",
        "surface-2": "rgb(var(--surface-2-rgb) / <alpha-value>)",
        "surface-3": "rgb(var(--surface-3-rgb) / <alpha-value>)",
        line: "rgb(var(--line-rgb) / <alpha-value>)",
        "line-strong": "rgb(var(--line-strong-rgb) / <alpha-value>)",
        muted: "rgb(var(--muted-rgb) / <alpha-value>)",
        signal: "rgb(var(--signal-rgb) / <alpha-value>)",
        acid: "rgb(var(--acid-rgb) / <alpha-value>)",
        live: "rgb(var(--live-rgb) / <alpha-value>)",
      },
      fontFamily: {
        display: ["var(--font-display)", '"Times New Roman"', "Times", "Georgia", "serif"],
        sans: ["var(--font-sans)", "Inter", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "monospace"],
      },
      maxWidth: {
        shell: "1320px",
      },
      boxShadow: {
        hard: "4px 4px 0 0 #000",
        "hard-signal": "4px 4px 0 0 var(--signal)",
      },
      keyframes: {
        marquee: {
          "0%": { transform: "translateX(0)" },
          "100%": { transform: "translateX(-50%)" },
        },
        pulseLive: {
          "0%, 100%": { opacity: "1" },
          "50%": { opacity: "0.35" },
        },
        bar: {
          "0%, 100%": { transform: "scaleY(0.25)" },
          "50%": { transform: "scaleY(1)" },
        },
        spinSlow: {
          to: { transform: "rotate(360deg)" },
        },
      },
      animation: {
        marquee: "marquee 32s linear infinite",
        "pulse-live": "pulseLive 1.6s ease-in-out infinite",
        bar: "bar 900ms ease-in-out infinite",
        "spin-slow": "spinSlow 14s linear infinite",
      },
    },
  },
  plugins: [],
};

export default config;
