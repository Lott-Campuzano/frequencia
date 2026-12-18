/**
 * Nostalgia Tailwind Engine — Exportaciones isomórficas (navegador y servidor, cero `node:*`).
 * Al instalar Nostalgia UI se incluyen escalas de diseño, compilador JIT y `@apply`
 * sin depender externamente de `tailwindcss`.
 *
 * Para utilidades de filesystem, CLI y plugin PostCSS 8 usar `./node.ts` o `./postcss-plugin.mjs`.
 *
 * Créditos y atribución obligatoria:
 * Basado en Tailwind CSS (Tailwind Labs Inc., licencia MIT — https://github.com/tailwindlabs/tailwindcss).
 */

export * from "./types";
export * from "./theme";
export * from "./compiler";
