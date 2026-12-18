/**
 * Plugin oficial de PostCSS 8 para La Freqüencia impulsado por Nostalgia Tailwind Engine
 * (réplica integrada de Tailwind CSS dentro de Nostalgia UI, cero dependencia externa de `tailwindcss`).
 *
 * Créditos y atribución obligatoria:
 * Basado en Tailwind CSS (Tailwind Labs Inc., licencia MIT — https://github.com/tailwindlabs/tailwindcss).
 */

"use strict";

const fs = require("node:fs");
const path = require("node:path");
const {
  compileClasses,
  compileUtility,
  extractCandidates,
  renderRule,
  TAILWIND_CREDITS,
} = require("./src/design-system/tailwind-engine/runtime.cjs");

const IGNORED_DIRS = new Set(["node_modules", ".git", ".next", ".turbo", "dist", "build"]);
const SOURCE_EXTS = new Set([".ts", ".tsx", ".js", ".jsx", ".mjs", ".mdx", ".html"]);

const DEFAULT_CONFIG = {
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
};

let cachedPreflight = null;
function readPreflight() {
  if (cachedPreflight !== null) return cachedPreflight;
  const preflightPath = path.join(__dirname, "src/design-system/tailwind-engine/preflight.css");
  cachedPreflight = fs.readFileSync(preflightPath, "utf8");
  return cachedPreflight;
}

function walkSourceFiles(dir, out) {
  if (!fs.existsSync(dir)) return;
  let entries;
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return;
  }
  for (const entry of entries) {
    if (IGNORED_DIRS.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkSourceFiles(full, out);
    } else if (entry.isFile() && SOURCE_EXTS.has(path.extname(entry.name).toLowerCase())) {
      out.push(full);
    }
  }
}

function scanProjectCandidates(srcDir) {
  const files = [];
  walkSourceFiles(srcDir, files);
  const candidates = new Set();
  for (const file of files) {
    try {
      const text = fs.readFileSync(file, "utf8");
      for (const tok of extractCandidates(text)) candidates.add(tok);
    } catch {
      // Omitir archivos ilegibles
    }
  }
  return { candidates, filesCount: files.length };
}

function nostalgiaTailwindPostcss(options = {}) {
  return {
    postcssPlugin: "nostalgia-tailwind",
    Once(root, helpers) {
      const { postcss, result } = helpers;
      const cwd = options.cwd || __dirname;
      const srcDir = path.resolve(cwd, options.srcDir || "src");
      const config = options.config || DEFAULT_CONFIG;

      // 1. Expandir todas las reglas `@apply` directamente sobre el AST de PostCSS
      root.walkAtRules("apply", (atRule) => {
        const parent = atRule.parent;
        if (!parent || parent.type !== "rule") {
          atRule.remove();
          return;
        }
        const selector = parent.selector;
        const tokens = String(atRule.params || "")
          .trim()
          .split(/\s+/)
          .filter(Boolean);
        const extraBlocks = [];

        for (const tok of tokens) {
          const compiled = compileUtility(tok, config, selector);
          if (!compiled) continue;
          const isPlain =
            compiled.selector === selector &&
            compiled.mediaQueries.length === 0 &&
            compiled.containerQueries.length === 0 &&
            compiled.supportsQueries.length === 0;
          if (isPlain) {
            for (const [prop, value] of Object.entries(compiled.declarations)) {
              atRule.before(postcss.decl({ prop, value }));
            }
          } else {
            const rendered = renderRule(compiled);
            if (rendered) extraBlocks.push(rendered);
          }
        }

        if (extraBlocks.length > 0) {
          const parsedExtra = postcss.parse(extraBlocks.join("\n"));
          parent.after(parsedExtra.nodes);
        }
        atRule.remove();
      });

      // 2. Localizar directivas `@tailwind` / `@nostalgia`
      const directives = { base: [], components: [], utilities: [] };
      root.walkAtRules(/^(tailwind|nostalgia)$/, (atRule) => {
        const target = String(atRule.params || "").trim();
        if (target === "base" || target === "components" || target === "utilities") {
          directives[target].push(atRule);
        }
      });

      if (
        directives.base.length === 0 &&
        directives.components.length === 0 &&
        directives.utilities.length === 0
      ) {
        return;
      }

      // 3. Hoisting de bloques `@layer base|components|utilities` (precedencia Tailwind v3)
      const hoisted = { base: [], components: [], utilities: [] };
      root.walkAtRules("layer", (atRule) => {
        const name = String(atRule.params || "").trim();
        if (
          (name === "base" && directives.base.length > 0) ||
          (name === "components" && directives.components.length > 0) ||
          (name === "utilities" && directives.utilities.length > 0)
        ) {
          if (atRule.nodes && atRule.nodes.length > 0) {
            hoisted[name].push(...atRule.nodes.map((n) => n.clone()));
          }
          atRule.remove();
        }
      });

      // 4. Emitir base (Preflight + @layer base)
      if (directives.base.length > 0) {
        const preflightCss = readPreflight();
        for (const atRule of directives.base) {
          if (preflightCss) atRule.before(postcss.parse(preflightCss).nodes);
          if (hoisted.base.length > 0) atRule.before(hoisted.base.map((n) => n.clone()));
          atRule.remove();
        }
      }

      // 5. Emitir components (@layer components expandido)
      if (directives.components.length > 0) {
        for (const atRule of directives.components) {
          if (hoisted.components.length > 0) atRule.before(hoisted.components.map((n) => n.clone()));
          atRule.remove();
        }
      }

      // 6. Emitir utilities (JIT desde `./src/**`) + registrar dependencia de directorio para HMR
      if (directives.utilities.length > 0) {
        const { candidates } = scanProjectCandidates(srcDir);
        if (Array.isArray(options.extraCandidates)) {
          for (const c of options.extraCandidates) candidates.add(c);
        }

        if (result && Array.isArray(result.messages)) {
          result.messages.push({
            type: "dir-dependency",
            plugin: "nostalgia-tailwind",
            dir: srcDir,
            parent: root.source && root.source.input ? root.source.input.file : undefined,
          });
        }

        const utilitiesCss = compileClasses(candidates, config);
        for (const atRule of directives.utilities) {
          if (utilitiesCss) atRule.before(postcss.parse(utilitiesCss).nodes);
          if (hoisted.utilities.length > 0) atRule.before(hoisted.utilities.map((n) => n.clone()));
          atRule.remove();
        }
      }
    },
  };
}

nostalgiaTailwindPostcss.postcss = true;
nostalgiaTailwindPostcss.credits = TAILWIND_CREDITS;

module.exports = nostalgiaTailwindPostcss;
