var __defProp = Object.defineProperty;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __moduleCache = /* @__PURE__ */ new WeakMap;
var __toCommonJS = (from) => {
  var entry = __moduleCache.get(from), desc;
  if (entry)
    return entry;
  entry = __defProp({}, "__esModule", { value: true });
  if (from && typeof from === "object" || typeof from === "function")
    __getOwnPropNames(from).map((key) => !__hasOwnProp.call(entry, key) && __defProp(entry, key, {
      get: () => from[key],
      enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable
    }));
  __moduleCache.set(from, entry);
  return entry;
};
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, {
      get: all[name],
      enumerable: true,
      configurable: true,
      set: (newValue) => all[name] = () => newValue
    });
};

// src/design-system/tailwind-engine/index.ts
var exports_tailwind_engine = {};
__export(exports_tailwind_engine, {
  resolveTheme: () => resolveTheme,
  renderRule: () => renderRule,
  processCssDirectives: () => processCssDirectives,
  extractCandidates: () => extractCandidates,
  expandApplyDirectives: () => expandApplyDirectives,
  escapeCssClass: () => escapeCssClass,
  compileUtility: () => compileUtility,
  compileClasses: () => compileClasses,
  TAILWIND_CREDITS: () => TAILWIND_CREDITS,
  DEFAULT_TAILWIND_THEME: () => DEFAULT_TAILWIND_THEME
});
module.exports = __toCommonJS(exports_tailwind_engine);

// src/design-system/tailwind-engine/theme.ts
var TAILWIND_CREDITS = {
  engine: "Nostalgia Tailwind Engine",
  license: "MIT",
  basedOn: {
    name: "Tailwind CSS",
    author: "Tailwind Labs Inc. (Adam Wathan & contribuidores)",
    repository: "https://github.com/tailwindlabs/tailwindcss",
    docs: "https://tailwindcss.com/docs",
    license: "MIT"
  },
  statement: "Nostalgia UI integra su propia réplica completa del motor de utilidades CSS (Preflight, escalas, compilador JIT, variantes responsivas/estado, valores arbitrarios, @apply, plugin PostCSS, CLI y runtime navegador) basada en Tailwind CSS (Tailwind Labs Inc., licencia MIT), eliminando la dependencia externa de `tailwindcss`."
};
var DEFAULT_TAILWIND_THEME = {
  screens: {
    sm: "640px",
    md: "768px",
    lg: "1024px",
    xl: "1280px",
    "2xl": "1536px"
  },
  colors: {
    inherit: "inherit",
    current: "currentColor",
    transparent: "transparent",
    black: "#000000",
    white: "#ffffff",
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
    acid: "rgb(var(--acid-rgb, var(--signal-rgb)) / <alpha-value>)",
    live: "rgb(var(--live-rgb, 211 47 47) / <alpha-value>)",
    error: "rgb(var(--error-rgb, 185 28 28) / <alpha-value>)",
    success: "rgb(var(--success-rgb, 21 128 61) / <alpha-value>)",
    "on-signal": "var(--on-signal)",
    slate: { "50": "#f8fafc", "100": "#f1f5f9", "200": "#e2e8f0", "300": "#cbd5e1", "400": "#94a3b8", "500": "#64748b", "600": "#475569", "700": "#334155", "800": "#1e293b", "900": "#0f172a", "950": "#020617" },
    gray: { "50": "#f9fafb", "100": "#f3f4f6", "200": "#e5e7eb", "300": "#d1d5db", "400": "#9ca3af", "500": "#6b7280", "600": "#4b5563", "700": "#374151", "800": "#1f2937", "900": "#111827", "950": "#030712" },
    zinc: { "50": "#fafafa", "100": "#f4f4f5", "200": "#e4e4e7", "300": "#d4d4d8", "400": "#a1a1aa", "500": "#71717a", "600": "#52525b", "700": "#3f3f46", "800": "#27272a", "900": "#18181b", "950": "#09090b" },
    neutral: { "50": "#fafafa", "100": "#f5f5f5", "200": "#e5e5e5", "300": "#d4d4d4", "400": "#a3a3a3", "500": "#737373", "600": "#525252", "700": "#404040", "800": "#262626", "900": "#171717", "950": "#0a0a0a" },
    stone: { "50": "#fafaf9", "100": "#f5f5f4", "200": "#e7e5e4", "300": "#d6d3d1", "400": "#a8a29e", "500": "#78716c", "600": "#57534e", "700": "#44403c", "800": "#292524", "900": "#1c1917", "950": "#0c0a09" },
    red: { "50": "#fef2f2", "100": "#fee2e2", "200": "#fecaca", "300": "#fca5a5", "400": "#f87171", "500": "#ef4444", "600": "#dc2626", "700": "#b91c1c", "800": "#991b1b", "900": "#7f1d1d", "950": "#450a0a" },
    orange: { "50": "#fff7ed", "100": "#ffedd5", "200": "#fed7aa", "300": "#fdba74", "400": "#fb923c", "500": "#f97316", "600": "#ea580c", "700": "#c2410c", "800": "#9a3412", "900": "#7c2d12", "950": "#431407" },
    amber: { "50": "#fffbeb", "100": "#fef3c7", "200": "#fde68a", "300": "#fcd34d", "400": "#fbbf24", "500": "#f59e0b", "600": "#d97706", "700": "#b45309", "800": "#92400e", "900": "#78350f", "950": "#451a03" },
    yellow: { "50": "#fefce8", "100": "#fef9c3", "200": "#fef08a", "300": "#fde047", "400": "#facc15", "500": "#eab308", "600": "#ca8a04", "700": "#a16207", "800": "#854d0e", "900": "#713f12", "950": "#422006" },
    lime: { "50": "#f7fee7", "100": "#ecfccb", "200": "#d9f99d", "300": "#bef264", "400": "#a3e635", "500": "#84cc16", "600": "#65a30d", "700": "#4d7c0f", "800": "#3f6212", "900": "#365314", "950": "#1a2e05" },
    green: { "50": "#f0fdf4", "100": "#dcfce7", "200": "#bbf7d0", "300": "#86efac", "400": "#4ade80", "500": "#22c55e", "600": "#16a34a", "700": "#15803d", "800": "#166534", "900": "#14532d", "950": "#052e16" },
    emerald: { "50": "#ecfdf5", "100": "#d1fae5", "200": "#a7f3d0", "300": "#6ee7b7", "400": "#34d399", "500": "#10b981", "600": "#059669", "700": "#047857", "800": "#065f46", "900": "#064e3b", "950": "#022c22" },
    teal: { "50": "#f0fdfa", "100": "#ccfbf1", "200": "#99f6e4", "300": "#5eead4", "400": "#2dd4bf", "500": "#14b8a6", "600": "#0d9488", "700": "#0f766e", "800": "#115e59", "900": "#134e4a", "950": "#042f2e" },
    cyan: { "50": "#ecfeff", "100": "#cffafe", "200": "#a5f3fc", "300": "#67e8f9", "400": "#22d3ee", "500": "#06b6d4", "600": "#0891b2", "700": "#0e7490", "800": "#155e75", "900": "#164e63", "950": "#083344" },
    sky: { "50": "#f0f9ff", "100": "#e0f2fe", "200": "#bae6fd", "300": "#7dd3fc", "400": "#38bdf8", "500": "#0ea5e9", "600": "#0284c7", "700": "#0369a1", "800": "#075985", "900": "#0c4a6e", "950": "#082f49" },
    blue: { "50": "#eff6ff", "100": "#dbeafe", "200": "#bfdbfe", "300": "#93c5fd", "400": "#60a5fa", "500": "#3b82f6", "600": "#2563eb", "700": "#1d4ed8", "800": "#1e40af", "900": "#1e3a8a", "950": "#172554" },
    indigo: { "50": "#eef2ff", "100": "#e0e7ff", "200": "#c7d2fe", "300": "#a5b4fc", "400": "#818cf8", "500": "#6366f1", "600": "#4f46e5", "700": "#4338ca", "800": "#3730a3", "900": "#312e81", "950": "#1e1b4b" },
    violet: { "50": "#f5f3ff", "100": "#ede9fe", "200": "#ddd6fe", "300": "#c4b5fd", "400": "#a78bfa", "500": "#8b5cf6", "600": "#7c3aed", "700": "#6d28d9", "800": "#5b21b6", "900": "#4c1d95", "950": "#2e1065" },
    purple: { "50": "#faf5ff", "100": "#f3e8ff", "200": "#e9d5ff", "300": "#d8b4fe", "400": "#c084fc", "500": "#a855f7", "600": "#9333ea", "700": "#7e22ce", "800": "#6b21a8", "900": "#581c87", "950": "#3b0764" },
    fuchsia: { "50": "#fdf4ff", "100": "#fae8ff", "200": "#f5d0fe", "300": "#f0abfc", "400": "#e879f9", "500": "#d946ef", "600": "#c026d3", "700": "#a21caf", "800": "#86198f", "900": "#701a75", "950": "#4a044e" },
    pink: { "50": "#fdf2f8", "100": "#fce7f3", "200": "#fbcfe8", "300": "#f9a8d4", "400": "#f472b6", "500": "#ec4899", "600": "#db2777", "700": "#be185d", "800": "#9d174d", "900": "#831843", "950": "#500724" },
    rose: { "50": "#fff1f2", "100": "#ffe4e6", "200": "#fecdd3", "300": "#fda4af", "400": "#fb7185", "500": "#f43f5e", "600": "#e11d48", "700": "#be123c", "800": "#9f1239", "900": "#881337", "950": "#4c0519" }
  },
  spacing: {
    px: "1px",
    "0": "0px",
    "0.5": "0.125rem",
    "1": "0.25rem",
    "1.5": "0.375rem",
    "2": "0.5rem",
    "2.5": "0.625rem",
    "3": "0.75rem",
    "3.5": "0.875rem",
    "4": "1rem",
    "5": "1.25rem",
    "6": "1.5rem",
    "7": "1.75rem",
    "8": "2rem",
    "9": "2.25rem",
    "10": "2.5rem",
    "11": "2.75rem",
    "12": "3rem",
    "14": "3.5rem",
    "16": "4rem",
    "20": "5rem",
    "24": "6rem",
    "28": "7rem",
    "32": "8rem",
    "36": "9rem",
    "40": "10rem",
    "44": "11rem",
    "48": "12rem",
    "52": "13rem",
    "56": "14rem",
    "60": "15rem",
    "64": "16rem",
    "72": "18rem",
    "80": "20rem",
    "96": "24rem"
  },
  fontFamily: {
    display: ["var(--font-display)", '"Times New Roman"', "Times", "Georgia", "serif"],
    sans: ["var(--font-sans)", '"Inter"', "system-ui", "-apple-system", "BlinkMacSystemFont", '"Segoe UI"', "sans-serif"],
    mono: ["var(--font-mono)", '"JetBrains Mono"', "ui-monospace", "SFMono-Regular", "Menlo", "Consolas", "monospace"],
    serif: ['"Times New Roman"', "Times", "Georgia", "Cambria", "serif"]
  },
  fontSize: {
    xs: ["0.75rem", "1rem"],
    sm: ["0.875rem", "1.25rem"],
    base: ["1rem", "1.5rem"],
    lg: ["1.125rem", "1.75rem"],
    xl: ["1.25rem", "1.75rem"],
    "2xl": ["1.5rem", "2rem"],
    "3xl": ["1.875rem", "2.25rem"],
    "4xl": ["2.25rem", "2.5rem"],
    "5xl": ["3rem", "1"],
    "6xl": ["3.75rem", "1"],
    "7xl": ["4.5rem", "1"],
    "8xl": ["6rem", "1"],
    "9xl": ["8rem", "1"]
  },
  fontWeight: {
    thin: "100",
    extralight: "200",
    light: "300",
    normal: "400",
    medium: "500",
    semibold: "600",
    bold: "700",
    extrabold: "800",
    black: "900"
  },
  letterSpacing: {
    tighter: "-0.05em",
    tight: "-0.025em",
    normal: "0em",
    wide: "0.025em",
    wider: "0.05em",
    widest: "0.1em"
  },
  lineHeight: {
    none: "1",
    tight: "1.25",
    snug: "1.375",
    normal: "1.5",
    relaxed: "1.625",
    loose: "2",
    "3": "0.75rem",
    "4": "1rem",
    "5": "1.25rem",
    "6": "1.5rem",
    "7": "1.75rem",
    "8": "2rem",
    "9": "2.25rem",
    "10": "2.5rem"
  },
  borderRadius: {
    none: "0px",
    sm: "0.125rem",
    DEFAULT: "0.25rem",
    md: "0.375rem",
    lg: "0.5rem",
    xl: "0.75rem",
    "2xl": "1rem",
    "3xl": "1.5rem",
    full: "9999px",
    ui: "var(--ui-radius, 12px)",
    "ui-btn": "var(--ui-radius-btn, 10px)",
    "ui-media": "var(--ui-radius-media, 10px)"
  },
  boxShadow: {
    sm: "0 1px 2px 0 rgb(0 0 0 / 0.05)",
    DEFAULT: "0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1)",
    md: "0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)",
    lg: "0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)",
    xl: "0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1)",
    "2xl": "0 25px 50px -12px rgb(0 0 0 / 0.25)",
    inner: "inset 0 2px 4px 0 rgb(0 0 0 / 0.05)",
    none: "0 0 #0000",
    hard: "4px 4px 0 0 #000000",
    "hard-signal": "4px 4px 0 0 var(--signal)"
  },
  maxWidth: {
    none: "none",
    xs: "20rem",
    sm: "24rem",
    md: "28rem",
    lg: "32rem",
    xl: "36rem",
    "2xl": "42rem",
    "3xl": "48rem",
    "4xl": "56rem",
    "5xl": "64rem",
    "6xl": "72rem",
    "7xl": "80rem",
    full: "100%",
    min: "min-content",
    max: "max-content",
    fit: "fit-content",
    prose: "65ch",
    shell: "1320px"
  },
  zIndex: {
    auto: "auto",
    "0": "0",
    "10": "10",
    "20": "20",
    "30": "30",
    "40": "40",
    "50": "50"
  },
  blur: {
    none: "0",
    sm: "4px",
    DEFAULT: "8px",
    md: "12px",
    lg: "16px",
    xl: "24px",
    "2xl": "40px",
    "3xl": "64px"
  },
  keyframes: {
    spin: { to: { transform: "rotate(360deg)" } },
    ping: { "75%, 100%": { transform: "scale(2)", opacity: "0" } },
    pulse: { "50%": { opacity: ".5" } },
    bounce: {
      "0%, 100%": { transform: "translateY(-25%)", "animation-timing-function": "cubic-bezier(0.8,0,1,1)" },
      "50%": { transform: "none", "animation-timing-function": "cubic-bezier(0,0,0.2,1)" }
    },
    pulseLive: {
      "0%, 100%": { opacity: "1", transform: "scale(1)" },
      "50%": { opacity: "0.45", transform: "scale(0.85)" }
    },
    marquee: {
      "0%": { transform: "translateX(0)" },
      "100%": { transform: "translateX(-50%)" }
    },
    bar: {
      "0%, 100%": { transform: "scaleY(0.25)" },
      "50%": { transform: "scaleY(1)" }
    },
    spinSlow: {
      to: { transform: "rotate(360deg)" }
    }
  },
  animation: {
    none: "none",
    spin: "spin 1s linear infinite",
    ping: "ping 1s cubic-bezier(0, 0, 0.2, 1) infinite",
    pulse: "pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite",
    bounce: "bounce 1s infinite",
    "pulse-live": "pulseLive 1.8s ease-in-out infinite",
    marquee: "marquee 32s linear infinite",
    bar: "bar 900ms ease-in-out infinite",
    "spin-slow": "spinSlow 14s linear infinite"
  }
};
function resolveTheme(config = {}) {
  const base = DEFAULT_TAILWIND_THEME;
  const overrides = config.theme ?? {};
  const ext = overrides.extend ?? {};
  const mergeRecord = (def, ov, ex) => ({ ...ov ?? def, ...ex ?? {} });
  return {
    screens: mergeRecord(base.screens, overrides.screens, ext.screens),
    colors: mergeRecord(base.colors, overrides.colors, ext.colors),
    spacing: mergeRecord(base.spacing, overrides.spacing, ext.spacing),
    fontFamily: mergeRecord(base.fontFamily, overrides.fontFamily, ext.fontFamily),
    fontSize: mergeRecord(base.fontSize, overrides.fontSize, ext.fontSize),
    fontWeight: mergeRecord(base.fontWeight, overrides.fontWeight, ext.fontWeight),
    letterSpacing: mergeRecord(base.letterSpacing, overrides.letterSpacing, ext.letterSpacing),
    lineHeight: mergeRecord(base.lineHeight, overrides.lineHeight, ext.lineHeight),
    borderRadius: mergeRecord(base.borderRadius, overrides.borderRadius, ext.borderRadius),
    boxShadow: mergeRecord(base.boxShadow, overrides.boxShadow, ext.boxShadow),
    maxWidth: mergeRecord(base.maxWidth, overrides.maxWidth, ext.maxWidth),
    zIndex: mergeRecord(base.zIndex, overrides.zIndex, ext.zIndex),
    blur: mergeRecord(base.blur, overrides.blur, ext.blur),
    keyframes: mergeRecord(base.keyframes, overrides.keyframes, ext.keyframes),
    animation: mergeRecord(base.animation, overrides.animation, ext.animation)
  };
}
// src/design-system/tailwind-engine/compiler.ts
function escapeCssClass(className) {
  return className.replace(/([!"#$%&'()*+,./:;<=>?@[\\\]^`{|}~])/g, "\\$1");
}
function hexToRgbTriplet(hex) {
  const clean = hex.replace("#", "").trim();
  if (clean.length === 3) {
    const r = Number.parseInt(clean[0] + clean[0], 16);
    const g = Number.parseInt(clean[1] + clean[1], 16);
    const b = Number.parseInt(clean[2] + clean[2], 16);
    return `${r} ${g} ${b}`;
  }
  if (clean.length === 6) {
    const r = Number.parseInt(clean.slice(0, 2), 16);
    const g = Number.parseInt(clean.slice(2, 4), 16);
    const b = Number.parseInt(clean.slice(4, 6), 16);
    return `${r} ${g} ${b}`;
  }
  return null;
}
function parseArbitrary(raw) {
  if (!raw.startsWith("[") || !raw.endsWith("]"))
    return null;
  return raw.slice(1, -1).replace(/(?<!\\)_/g, " ").replace(/\\_/g, "_");
}
function splitTopLevelColons(token) {
  const parts = [];
  let buf = "";
  let bracketDepth = 0;
  let parenDepth = 0;
  for (let i = 0;i < token.length; i += 1) {
    const ch = token[i];
    if (ch === "[")
      bracketDepth += 1;
    else if (ch === "]")
      bracketDepth = Math.max(0, bracketDepth - 1);
    else if (ch === "(")
      parenDepth += 1;
    else if (ch === ")")
      parenDepth = Math.max(0, parenDepth - 1);
    if (ch === ":" && bracketDepth === 0 && parenDepth === 0) {
      parts.push(buf);
      buf = "";
    } else {
      buf += ch;
    }
  }
  parts.push(buf);
  return parts;
}
function splitOpacityModifier(raw) {
  let bracketDepth = 0;
  let slashIdx = -1;
  for (let i = 0;i < raw.length; i += 1) {
    const ch = raw[i];
    if (ch === "[")
      bracketDepth += 1;
    else if (ch === "]")
      bracketDepth = Math.max(0, bracketDepth - 1);
    else if (ch === "/" && bracketDepth === 0) {
      slashIdx = i;
    }
  }
  if (slashIdx === -1)
    return { base: raw, alpha: null };
  return { base: raw.slice(0, slashIdx), alpha: raw.slice(slashIdx + 1) };
}
function normalizeAlpha(alpha) {
  const arb = parseArbitrary(alpha);
  if (arb !== null)
    return arb;
  const num = Number(alpha);
  if (Number.isFinite(num)) {
    return String(Number((num / 100).toFixed(4)));
  }
  return alpha;
}
function resolveColor(raw, theme) {
  const { base, alpha } = splitOpacityModifier(raw);
  const arb = parseArbitrary(base);
  let colorVal = arb;
  if (!colorVal) {
    const direct = theme.colors[base];
    if (typeof direct === "string") {
      colorVal = direct;
    } else {
      const lastDash = base.lastIndexOf("-");
      if (lastDash > 0) {
        const groupKey = base.slice(0, lastDash);
        const shadeKey = base.slice(lastDash + 1);
        const group = theme.colors[groupKey];
        if (group && typeof group === "object" && typeof group[shadeKey] === "string") {
          colorVal = group[shadeKey];
        }
      }
    }
  }
  if (!colorVal)
    return null;
  if (colorVal.includes("<alpha-value>")) {
    return colorVal.replace("<alpha-value>", alpha ? normalizeAlpha(alpha) : "1");
  }
  if (alpha) {
    const a = normalizeAlpha(alpha);
    if (colorVal.startsWith("#")) {
      const rgb = hexToRgbTriplet(colorVal);
      if (rgb)
        return `rgb(${rgb} / ${a})`;
    }
    if (colorVal.startsWith("var(")) {
      return `color-mix(in srgb, ${colorVal} ${Math.round(Number(a) * 100)}%, transparent)`;
    }
  }
  return colorVal;
}
function resolveSpacing(raw, theme, negative = false) {
  const arb = parseArbitrary(raw);
  if (arb !== null) {
    return negative ? arb.startsWith("-") ? arb.slice(1) : `-${arb}` : arb;
  }
  if (raw === "auto")
    return "auto";
  if (raw === "full")
    return negative ? "-100%" : "100%";
  if (raw === "screen")
    return "100vh";
  if (raw === "dvh")
    return "100dvh";
  if (raw === "svh")
    return "100svh";
  if (raw === "lvh")
    return "100lvh";
  if (raw === "min")
    return "min-content";
  if (raw === "max")
    return "max-content";
  if (raw === "fit")
    return "fit-content";
  const fracMatch = raw.match(/^(\d+)\/(\d+)$/);
  if (fracMatch) {
    const pct = Number(fracMatch[1]) / Number(fracMatch[2]) * 100;
    const formatted = `${Number(pct.toFixed(6))}%`;
    return negative ? `-${formatted}` : formatted;
  }
  let val = theme.spacing[raw];
  if (!val && /^\d+(\.\d+)?$/.test(raw)) {
    val = `${Number(raw) * 0.25}rem`;
  }
  if (!val)
    return null;
  if (negative && val !== "0px" && val !== "0")
    return `-${val}`;
  return val;
}
function isFontSizeValue(val) {
  return /^(\d|\.)/.test(val) || /^(clamp|calc|min|max)\(/i.test(val) || /(px|rem|em|vw|vh|vmin|vmax|ch|ex|%)$/i.test(val);
}
function resolveUtilityDeclarations(rawUtil, theme) {
  if (rawUtil.startsWith("[") && rawUtil.endsWith("]") && rawUtil.includes(":")) {
    const inner = parseArbitrary(rawUtil);
    if (inner) {
      const idx = inner.indexOf(":");
      const prop = inner.slice(0, idx).trim();
      const val = inner.slice(idx + 1).trim();
      if (prop && val)
        return { declarations: { [prop]: val } };
    }
  }
  if (rawUtil === "group" || rawUtil === "peer") {
    return { declarations: {} };
  }
  const negative = rawUtil.startsWith("-");
  const util = negative ? rawUtil.slice(1) : rawUtil;
  const STATIC_MAP = {
    block: { display: "block" },
    "inline-block": { display: "inline-block" },
    inline: { display: "inline" },
    flex: { display: "flex" },
    "inline-flex": { display: "inline-flex" },
    grid: { display: "grid" },
    "inline-grid": { display: "inline-grid" },
    table: { display: "table" },
    "inline-table": { display: "inline-table" },
    contents: { display: "contents" },
    hidden: { display: "none" },
    static: { position: "static" },
    fixed: { position: "fixed" },
    absolute: { position: "absolute" },
    relative: { position: "relative" },
    sticky: { position: "sticky" },
    visible: { visibility: "visible" },
    invisible: { visibility: "hidden" },
    collapse: { visibility: "collapse" },
    isolate: { isolation: "isolate" },
    "isolation-auto": { isolation: "auto" },
    "box-border": { "box-sizing": "border-box" },
    "box-content": { "box-sizing": "content-box" },
    "sr-only": {
      position: "absolute",
      width: "1px",
      height: "1px",
      padding: "0",
      margin: "-1px",
      overflow: "hidden",
      clip: "rect(0, 0, 0, 0)",
      "white-space": "nowrap",
      "border-width": "0"
    },
    "not-sr-only": {
      position: "static",
      width: "auto",
      height: "auto",
      padding: "0",
      margin: "0",
      overflow: "visible",
      clip: "auto",
      "white-space": "normal"
    },
    container: { width: "100%" },
    "flex-row": { "flex-direction": "row" },
    "flex-row-reverse": { "flex-direction": "row-reverse" },
    "flex-col": { "flex-direction": "column" },
    "flex-col-reverse": { "flex-direction": "column-reverse" },
    "flex-wrap": { "flex-wrap": "wrap" },
    "flex-wrap-reverse": { "flex-wrap": "wrap-reverse" },
    "flex-nowrap": { "flex-wrap": "nowrap" },
    "flex-1": { flex: "1 1 0%" },
    "flex-auto": { flex: "1 1 auto" },
    "flex-initial": { flex: "0 1 auto" },
    "flex-none": { flex: "none" },
    grow: { "flex-grow": "1" },
    "grow-0": { "flex-grow": "0" },
    shrink: { "flex-shrink": "1" },
    "shrink-0": { "flex-shrink": "0" },
    "items-start": { "align-items": "flex-start" },
    "items-end": { "align-items": "flex-end" },
    "items-center": { "align-items": "center" },
    "items-baseline": { "align-items": "baseline" },
    "items-stretch": { "align-items": "stretch" },
    "self-auto": { "align-self": "auto" },
    "self-start": { "align-self": "flex-start" },
    "self-end": { "align-self": "flex-end" },
    "self-center": { "align-self": "center" },
    "self-stretch": { "align-self": "stretch" },
    "self-baseline": { "align-self": "baseline" },
    "justify-normal": { "justify-content": "normal" },
    "justify-start": { "justify-content": "flex-start" },
    "justify-end": { "justify-content": "flex-end" },
    "justify-center": { "justify-content": "center" },
    "justify-between": { "justify-content": "space-between" },
    "justify-around": { "justify-content": "space-around" },
    "justify-evenly": { "justify-content": "space-evenly" },
    "justify-stretch": { "justify-content": "stretch" },
    "place-items-start": { "place-items": "start" },
    "place-items-end": { "place-items": "end" },
    "place-items-center": { "place-items": "center" },
    "place-items-stretch": { "place-items": "stretch" },
    "place-content-center": { "place-content": "center" },
    "place-content-between": { "place-content": "space-between" },
    "place-content-start": { "place-content": "start" },
    "place-content-end": { "place-content": "end" },
    "content-start": { "align-content": "flex-start" },
    "content-center": { "align-content": "center" },
    "content-end": { "align-content": "flex-end" },
    "content-between": { "align-content": "space-between" },
    "overflow-auto": { overflow: "auto" },
    "overflow-hidden": { overflow: "hidden" },
    "overflow-clip": { overflow: "clip" },
    "overflow-visible": { overflow: "visible" },
    "overflow-scroll": { overflow: "scroll" },
    "overflow-x-auto": { "overflow-x": "auto" },
    "overflow-x-hidden": { "overflow-x": "hidden" },
    "overflow-x-visible": { "overflow-x": "visible" },
    "overflow-y-auto": { "overflow-y": "auto" },
    "overflow-y-hidden": { "overflow-y": "hidden" },
    "overflow-y-visible": { "overflow-y": "visible" },
    "overscroll-contain": { "overscroll-behavior": "contain" },
    "overscroll-none": { "overscroll-behavior": "none" },
    italic: { "font-style": "italic" },
    "not-italic": { "font-style": "normal" },
    "tabular-nums": { "font-variant-numeric": "tabular-nums" },
    "lining-nums": { "font-variant-numeric": "lining-nums" },
    "normal-nums": { "font-variant-numeric": "normal" },
    uppercase: { "text-transform": "uppercase" },
    lowercase: { "text-transform": "lowercase" },
    capitalize: { "text-transform": "capitalize" },
    "normal-case": { "text-transform": "none" },
    underline: { "text-decoration-line": "underline" },
    overline: { "text-decoration-line": "overline" },
    "line-through": { "text-decoration-line": "line-through" },
    "no-underline": { "text-decoration-line": "none" },
    truncate: { overflow: "hidden", "text-overflow": "ellipsis", "white-space": "nowrap" },
    "text-ellipsis": { "text-overflow": "ellipsis" },
    "text-clip": { "text-overflow": "clip" },
    "text-wrap": { "text-wrap": "wrap" },
    "text-nowrap": { "text-wrap": "nowrap" },
    "text-balance": { "text-wrap": "balance" },
    "text-pretty": { "text-wrap": "pretty" },
    "text-left": { "text-align": "left" },
    "text-center": { "text-align": "center" },
    "text-right": { "text-align": "right" },
    "text-justify": { "text-align": "justify" },
    "text-start": { "text-align": "start" },
    "text-end": { "text-align": "end" },
    "align-baseline": { "vertical-align": "baseline" },
    "align-top": { "vertical-align": "top" },
    "align-middle": { "vertical-align": "middle" },
    "align-bottom": { "vertical-align": "bottom" },
    "whitespace-normal": { "white-space": "normal" },
    "whitespace-nowrap": { "white-space": "nowrap" },
    "whitespace-pre": { "white-space": "pre" },
    "whitespace-pre-line": { "white-space": "pre-line" },
    "whitespace-pre-wrap": { "white-space": "pre-wrap" },
    "whitespace-break-spaces": { "white-space": "break-spaces" },
    "break-normal": { "overflow-wrap": "normal", "word-break": "normal" },
    "break-words": { "overflow-wrap": "break-word" },
    "break-all": { "word-break": "break-all" },
    "break-keep": { "word-break": "keep-all" },
    "list-none": { "list-style-type": "none" },
    "list-disc": { "list-style-type": "disc" },
    "list-decimal": { "list-style-type": "decimal" },
    "list-inside": { "list-style-position": "inside" },
    "list-outside": { "list-style-position": "outside" },
    "border-collapse": { "border-collapse": "collapse" },
    "border-separate": { "border-collapse": "separate" },
    "border-solid": { "border-style": "solid" },
    "border-dashed": { "border-style": "dashed" },
    "border-dotted": { "border-style": "dotted" },
    "border-double": { "border-style": "double" },
    "border-none": { "border-style": "none" },
    border: { "border-width": "1px" },
    "border-t": { "border-top-width": "1px" },
    "border-r": { "border-right-width": "1px" },
    "border-b": { "border-bottom-width": "1px" },
    "border-l": { "border-left-width": "1px" },
    "border-x": { "border-left-width": "1px", "border-right-width": "1px" },
    "border-y": { "border-top-width": "1px", "border-bottom-width": "1px" },
    "outline-none": { outline: "2px solid transparent", "outline-offset": "2px" },
    outline: { "outline-style": "solid" },
    "outline-dashed": { "outline-style": "dashed" },
    "pointer-events-none": { "pointer-events": "none" },
    "pointer-events-auto": { "pointer-events": "auto" },
    "select-none": { "user-select": "none" },
    "select-text": { "user-select": "text" },
    "select-all": { "user-select": "all" },
    "select-auto": { "user-select": "auto" },
    resize: { resize: "both" },
    "resize-none": { resize: "none" },
    "resize-x": { resize: "horizontal" },
    "resize-y": { resize: "vertical" },
    "appearance-none": { appearance: "none" },
    "appearance-auto": { appearance: "auto" },
    "scroll-auto": { "scroll-behavior": "auto" },
    "scroll-smooth": { "scroll-behavior": "smooth" },
    "object-contain": { "object-fit": "contain" },
    "object-cover": { "object-fit": "cover" },
    "object-fill": { "object-fit": "fill" },
    "object-none": { "object-fit": "none" },
    "object-scale-down": { "object-fit": "scale-down" },
    "object-center": { "object-position": "center" },
    "object-top": { "object-position": "top" },
    "object-bottom": { "object-position": "bottom" },
    "object-left": { "object-position": "left" },
    "object-right": { "object-position": "right" },
    "aspect-auto": { "aspect-ratio": "auto" },
    "aspect-square": { "aspect-ratio": "1 / 1" },
    "aspect-video": { "aspect-ratio": "16 / 9" },
    "will-change-auto": { "will-change": "auto" },
    "will-change-scroll": { "will-change": "scroll-position" },
    "will-change-contents": { "will-change": "contents" },
    "will-change-transform": { "will-change": "transform" },
    transition: {
      "transition-property": "color, background-color, border-color, text-decoration-color, fill, stroke, opacity, box-shadow, transform, filter, backdrop-filter",
      "transition-timing-function": "cubic-bezier(0.4, 0, 0.2, 1)",
      "transition-duration": "150ms"
    },
    "transition-none": { "transition-property": "none" },
    "transition-all": {
      "transition-property": "all",
      "transition-timing-function": "cubic-bezier(0.4, 0, 0.2, 1)",
      "transition-duration": "150ms"
    },
    "transition-colors": {
      "transition-property": "color, background-color, border-color, text-decoration-color, fill, stroke",
      "transition-timing-function": "cubic-bezier(0.4, 0, 0.2, 1)",
      "transition-duration": "150ms"
    },
    "transition-opacity": {
      "transition-property": "opacity",
      "transition-timing-function": "cubic-bezier(0.4, 0, 0.2, 1)",
      "transition-duration": "150ms"
    },
    "transition-shadow": {
      "transition-property": "box-shadow",
      "transition-timing-function": "cubic-bezier(0.4, 0, 0.2, 1)",
      "transition-duration": "150ms"
    },
    "transition-transform": {
      "transition-property": "transform",
      "transition-timing-function": "cubic-bezier(0.4, 0, 0.2, 1)",
      "transition-duration": "150ms"
    },
    "ease-linear": { "transition-timing-function": "linear" },
    "ease-in": { "transition-timing-function": "cubic-bezier(0.4, 0, 1, 1)" },
    "ease-out": { "transition-timing-function": "cubic-bezier(0, 0, 0.2, 1)" },
    "ease-in-out": { "transition-timing-function": "cubic-bezier(0.4, 0, 0.2, 1)" },
    "bg-none": { "background-image": "none" },
    "bg-cover": { "background-size": "cover" },
    "bg-contain": { "background-size": "contain" },
    "bg-center": { "background-position": "center" },
    "bg-no-repeat": { "background-repeat": "no-repeat" },
    "bg-gradient-to-t": { "background-image": "linear-gradient(to top, var(--tw-gradient-stops))" },
    "bg-gradient-to-tr": { "background-image": "linear-gradient(to top right, var(--tw-gradient-stops))" },
    "bg-gradient-to-r": { "background-image": "linear-gradient(to right, var(--tw-gradient-stops))" },
    "bg-gradient-to-br": { "background-image": "linear-gradient(to bottom right, var(--tw-gradient-stops))" },
    "bg-gradient-to-b": { "background-image": "linear-gradient(to bottom, var(--tw-gradient-stops))" },
    "bg-gradient-to-bl": { "background-image": "linear-gradient(to bottom left, var(--tw-gradient-stops))" },
    "bg-gradient-to-l": { "background-image": "linear-gradient(to left, var(--tw-gradient-stops))" },
    "bg-gradient-to-tl": { "background-image": "linear-gradient(to top left, var(--tw-gradient-stops))" },
    "mix-blend-difference": { "mix-blend-mode": "difference" },
    "mix-blend-multiply": { "mix-blend-mode": "multiply" },
    "mix-blend-screen": { "mix-blend-mode": "screen" },
    "mix-blend-overlay": { "mix-blend-mode": "overlay" },
    "mix-blend-normal": { "mix-blend-mode": "normal" },
    grayscale: { filter: "grayscale(100%)" },
    "grayscale-0": { filter: "grayscale(0)" }
  };
  if (!negative && util in STATIC_MAP) {
    return { declarations: { ...STATIC_MAP[util] } };
  }
  if (util.startsWith("aspect-")) {
    const arb = parseArbitrary(util.slice(7));
    if (arb)
      return { declarations: { "aspect-ratio": arb } };
  }
  if (util.startsWith("cursor-")) {
    const val = parseArbitrary(util.slice(7)) ?? util.slice(7);
    return { declarations: { cursor: val } };
  }
  const posPrefixes = [
    ["inset-x-", ["left", "right"]],
    ["inset-y-", ["top", "bottom"]],
    ["inset-", ["inset"]],
    ["top-", ["top"]],
    ["right-", ["right"]],
    ["bottom-", ["bottom"]],
    ["left-", ["left"]]
  ];
  for (const [prefix, props] of posPrefixes) {
    if (util.startsWith(prefix)) {
      const val = resolveSpacing(util.slice(prefix.length), theme, negative);
      if (val) {
        const declarations = {};
        for (const p of props)
          declarations[p] = val;
        return { declarations };
      }
    }
  }
  if (util.startsWith("z-")) {
    const rest = util.slice(2);
    const arb = parseArbitrary(rest);
    const baseVal = arb ?? theme.zIndex[rest] ?? (/^\d+$/.test(rest) ? rest : null);
    if (baseVal !== null) {
      const val = negative && baseVal !== "auto" && !baseVal.startsWith("-") ? `-${baseVal}` : baseVal;
      return { declarations: { "z-index": val } };
    }
  }
  const spacingPrefixes = [
    ["scroll-mt-", ["scroll-margin-top"]],
    ["scroll-mb-", ["scroll-margin-bottom"]],
    ["scroll-ml-", ["scroll-margin-left"]],
    ["scroll-mr-", ["scroll-margin-right"]],
    ["scroll-mx-", ["scroll-margin-left", "scroll-margin-right"]],
    ["scroll-my-", ["scroll-margin-top", "scroll-margin-bottom"]],
    ["scroll-m-", ["scroll-margin"]],
    ["px-", ["padding-left", "padding-right"]],
    ["py-", ["padding-top", "padding-bottom"]],
    ["pt-", ["padding-top"]],
    ["pr-", ["padding-right"]],
    ["pb-", ["padding-bottom"]],
    ["pl-", ["padding-left"]],
    ["ps-", ["padding-inline-start"]],
    ["pe-", ["padding-inline-end"]],
    ["p-", ["padding"]],
    ["mx-", ["margin-left", "margin-right"]],
    ["my-", ["margin-top", "margin-bottom"]],
    ["mt-", ["margin-top"]],
    ["mr-", ["margin-right"]],
    ["mb-", ["margin-bottom"]],
    ["ml-", ["margin-left"]],
    ["ms-", ["margin-inline-start"]],
    ["me-", ["margin-inline-end"]],
    ["m-", ["margin"]],
    ["gap-x-", ["column-gap"]],
    ["gap-y-", ["row-gap"]],
    ["gap-", ["gap"]]
  ];
  for (const [prefix, props] of spacingPrefixes) {
    if (util.startsWith(prefix)) {
      const val = resolveSpacing(util.slice(prefix.length), theme, negative);
      if (val) {
        const declarations = {};
        for (const p of props)
          declarations[p] = val;
        return { declarations };
      }
    }
  }
  if (util.startsWith("space-y-")) {
    const val = resolveSpacing(util.slice(8), theme, negative);
    if (val) {
      return {
        selectorSuffix: " > :not([hidden]) ~ :not([hidden])",
        declarations: { "margin-top": val }
      };
    }
  }
  if (util.startsWith("space-x-")) {
    const val = resolveSpacing(util.slice(8), theme, negative);
    if (val) {
      return {
        selectorSuffix: " > :not([hidden]) ~ :not([hidden])",
        declarations: { "margin-left": val }
      };
    }
  }
  if (util === "divide-x") {
    return {
      selectorSuffix: " > :not([hidden]) ~ :not([hidden])",
      declarations: { "border-left-width": "1px" }
    };
  }
  if (util === "divide-y") {
    return {
      selectorSuffix: " > :not([hidden]) ~ :not([hidden])",
      declarations: { "border-top-width": "1px" }
    };
  }
  if (util.startsWith("divide-x-")) {
    const w = util.slice(9);
    if (/^\d+$/.test(w)) {
      return {
        selectorSuffix: " > :not([hidden]) ~ :not([hidden])",
        declarations: { "border-left-width": `${w}px` }
      };
    }
  }
  if (util.startsWith("divide-y-")) {
    const w = util.slice(9);
    if (/^\d+$/.test(w)) {
      return {
        selectorSuffix: " > :not([hidden]) ~ :not([hidden])",
        declarations: { "border-top-width": `${w}px` }
      };
    }
  }
  if (util.startsWith("divide-")) {
    const col = resolveColor(util.slice(7), theme);
    if (col) {
      return {
        selectorSuffix: " > :not([hidden]) ~ :not([hidden])",
        declarations: { "border-color": col }
      };
    }
  }
  if (util.startsWith("max-w-")) {
    const rest = util.slice(6);
    const val = parseArbitrary(rest) ?? theme.maxWidth[rest] ?? resolveSpacing(rest, theme);
    if (val)
      return { declarations: { "max-width": val } };
  }
  if (util.startsWith("min-w-")) {
    const rest = util.slice(6);
    const val = resolveSpacing(rest, theme);
    if (val)
      return { declarations: { "min-width": val } };
  }
  if (util.startsWith("w-")) {
    const rest = util.slice(2);
    const val = rest === "screen" ? "100vw" : resolveSpacing(rest, theme);
    if (val)
      return { declarations: { width: val } };
  }
  if (util.startsWith("max-h-")) {
    const val = resolveSpacing(util.slice(6), theme);
    if (val)
      return { declarations: { "max-height": val } };
  }
  if (util.startsWith("min-h-")) {
    const val = resolveSpacing(util.slice(6), theme);
    if (val)
      return { declarations: { "min-height": val } };
  }
  if (util.startsWith("h-")) {
    const val = resolveSpacing(util.slice(2), theme);
    if (val)
      return { declarations: { height: val } };
  }
  if (util.startsWith("size-")) {
    const val = resolveSpacing(util.slice(5), theme);
    if (val)
      return { declarations: { width: val, height: val } };
  }
  if (util.startsWith("grid-cols-")) {
    const rest = util.slice(10);
    const arb = parseArbitrary(rest);
    if (arb)
      return { declarations: { "grid-template-columns": arb } };
    if (rest === "none")
      return { declarations: { "grid-template-columns": "none" } };
    if (rest === "subgrid")
      return { declarations: { "grid-template-columns": "subgrid" } };
    if (/^\d+$/.test(rest)) {
      return { declarations: { "grid-template-columns": `repeat(${rest}, minmax(0, 1fr))` } };
    }
  }
  if (util.startsWith("grid-rows-")) {
    const rest = util.slice(10);
    const arb = parseArbitrary(rest);
    if (arb)
      return { declarations: { "grid-template-rows": arb } };
    if (/^\d+$/.test(rest)) {
      return { declarations: { "grid-template-rows": `repeat(${rest}, minmax(0, 1fr))` } };
    }
  }
  if (util.startsWith("col-span-")) {
    const rest = util.slice(9);
    if (rest === "full")
      return { declarations: { "grid-column": "1 / -1" } };
    if (/^\d+$/.test(rest))
      return { declarations: { "grid-column": `span ${rest} / span ${rest}` } };
  }
  if (util.startsWith("row-span-")) {
    const rest = util.slice(9);
    if (rest === "full")
      return { declarations: { "grid-row": "1 / -1" } };
    if (/^\d+$/.test(rest))
      return { declarations: { "grid-row": `span ${rest} / span ${rest}` } };
  }
  if (util.startsWith("font-")) {
    const rest = util.slice(5);
    if (rest in theme.fontWeight) {
      return { declarations: { "font-weight": theme.fontWeight[rest] } };
    }
    if (rest in theme.fontFamily) {
      const fam = theme.fontFamily[rest];
      return { declarations: { "font-family": Array.isArray(fam) ? fam.join(", ") : fam } };
    }
  }
  if (util.startsWith("text-")) {
    const rest = util.slice(5);
    if (rest in theme.fontSize) {
      const entry = theme.fontSize[rest];
      if (Array.isArray(entry)) {
        return { declarations: { "font-size": entry[0], "line-height": entry[1] } };
      }
      return { declarations: { "font-size": entry } };
    }
    const arb = parseArbitrary(rest);
    if (arb !== null) {
      if (isFontSizeValue(arb))
        return { declarations: { "font-size": arb } };
      return { declarations: { color: arb } };
    }
    const col = resolveColor(rest, theme);
    if (col)
      return { declarations: { color: col } };
  }
  if (util.startsWith("leading-")) {
    const rest = util.slice(8);
    const val = parseArbitrary(rest) ?? theme.lineHeight[rest];
    if (val)
      return { declarations: { "line-height": val } };
  }
  if (util.startsWith("tracking-")) {
    const rest = util.slice(9);
    const val = parseArbitrary(rest) ?? theme.letterSpacing[rest];
    if (val)
      return { declarations: { "letter-spacing": val } };
  }
  if (util.startsWith("line-clamp-")) {
    const rest = util.slice(11);
    if (rest === "none") {
      return {
        declarations: {
          overflow: "visible",
          display: "block",
          "-webkit-box-orient": "horizontal",
          "-webkit-line-clamp": "none"
        }
      };
    }
    if (/^\d+$/.test(rest)) {
      return {
        declarations: {
          overflow: "hidden",
          display: "-webkit-box",
          "-webkit-box-orient": "vertical",
          "-webkit-line-clamp": rest
        }
      };
    }
  }
  if (util.startsWith("underline-offset-")) {
    const rest = util.slice(17);
    const val = parseArbitrary(rest) ?? (rest === "auto" ? "auto" : /^\d+$/.test(rest) ? `${rest}px` : null);
    if (val)
      return { declarations: { "text-underline-offset": val } };
  }
  if (util.startsWith("bg-")) {
    const col = resolveColor(util.slice(3), theme);
    if (col)
      return { declarations: { "background-color": col } };
  }
  if (util.startsWith("accent-")) {
    const rest = util.slice(7);
    const val = rest === "auto" ? "auto" : resolveColor(rest, theme);
    if (val)
      return { declarations: { "accent-color": val } };
  }
  if (util.startsWith("border-")) {
    const rest = util.slice(7);
    if (/^\d+$/.test(rest))
      return { declarations: { "border-width": `${rest}px` } };
    const sideMatch = rest.match(/^(t|r|b|l|x|y)-(\d+)$/);
    if (sideMatch) {
      const side = sideMatch[1];
      const w = `${sideMatch[2]}px`;
      const map = {
        t: { "border-top-width": w },
        r: { "border-right-width": w },
        b: { "border-bottom-width": w },
        l: { "border-left-width": w },
        x: { "border-left-width": w, "border-right-width": w },
        y: { "border-top-width": w, "border-bottom-width": w }
      };
      return { declarations: map[side] };
    }
    const col = resolveColor(rest, theme);
    if (col)
      return { declarations: { "border-color": col } };
  }
  if (util === "rounded") {
    return { declarations: { "border-radius": theme.borderRadius.DEFAULT } };
  }
  if (util.startsWith("rounded-")) {
    const rest = util.slice(8);
    const direct = parseArbitrary(rest) ?? theme.borderRadius[rest];
    if (direct)
      return { declarations: { "border-radius": direct } };
    const sideMatch = rest.match(/^(t|r|b|l|tl|tr|bl|br)(?:-(.+))?$/);
    if (sideMatch) {
      const side = sideMatch[1];
      const sizeKey = sideMatch[2] ?? "DEFAULT";
      const val = parseArbitrary(sizeKey) ?? theme.borderRadius[sizeKey];
      if (val) {
        const map = {
          t: { "border-top-left-radius": val, "border-top-right-radius": val },
          r: { "border-top-right-radius": val, "border-bottom-right-radius": val },
          b: { "border-bottom-right-radius": val, "border-bottom-left-radius": val },
          l: { "border-top-left-radius": val, "border-bottom-left-radius": val },
          tl: { "border-top-left-radius": val },
          tr: { "border-top-right-radius": val },
          bl: { "border-bottom-left-radius": val },
          br: { "border-bottom-right-radius": val }
        };
        return { declarations: map[side] };
      }
    }
  }
  if (util === "shadow") {
    return { declarations: { "box-shadow": theme.boxShadow.DEFAULT } };
  }
  if (util.startsWith("shadow-")) {
    const rest = util.slice(7);
    const val = parseArbitrary(rest) ?? theme.boxShadow[rest];
    if (val)
      return { declarations: { "box-shadow": val } };
  }
  if (util === "ring") {
    return { declarations: { "box-shadow": "0 0 0 3px rgb(var(--signal-rgb, 59 130 246) / 0.5)" } };
  }
  if (util.startsWith("ring-")) {
    const rest = util.slice(5);
    if (/^\d+$/.test(rest)) {
      return { declarations: { "box-shadow": `0 0 0 ${rest}px var(--tw-ring-color, rgb(var(--signal-rgb, 59 130 246) / 0.5))` } };
    }
    const col = resolveColor(rest, theme);
    if (col)
      return { declarations: { "--tw-ring-color": col } };
  }
  if (util.startsWith("opacity-")) {
    const rest = util.slice(8);
    const arb = parseArbitrary(rest);
    if (arb)
      return { declarations: { opacity: arb } };
    if (/^\d+(\.\d+)?$/.test(rest)) {
      return { declarations: { opacity: String(Number((Number(rest) / 100).toFixed(4))) } };
    }
  }
  if (util === "blur")
    return { declarations: { filter: `blur(${theme.blur.DEFAULT})` } };
  if (util.startsWith("blur-")) {
    const rest = util.slice(5);
    const val = parseArbitrary(rest) ?? theme.blur[rest];
    if (val)
      return { declarations: { filter: val === "0" ? "blur(0)" : `blur(${val})` } };
  }
  if (util === "backdrop-blur") {
    return {
      declarations: {
        "backdrop-filter": `blur(${theme.blur.DEFAULT})`,
        "-webkit-backdrop-filter": `blur(${theme.blur.DEFAULT})`
      }
    };
  }
  if (util.startsWith("backdrop-blur-")) {
    const rest = util.slice(14);
    const val = parseArbitrary(rest) ?? theme.blur[rest];
    if (val) {
      const fn = val === "0" ? "blur(0)" : `blur(${val})`;
      return { declarations: { "backdrop-filter": fn, "-webkit-backdrop-filter": fn } };
    }
  }
  if (util.startsWith("transition-")) {
    const arb = parseArbitrary(util.slice(11));
    if (arb) {
      return {
        declarations: {
          "transition-property": arb,
          "transition-timing-function": "cubic-bezier(0.4, 0, 0.2, 1)",
          "transition-duration": "150ms"
        }
      };
    }
  }
  if (util.startsWith("duration-")) {
    const rest = util.slice(9);
    const val = parseArbitrary(rest) ?? (/^\d+$/.test(rest) ? `${rest}ms` : null);
    if (val)
      return { declarations: { "transition-duration": val } };
  }
  if (util.startsWith("delay-")) {
    const rest = util.slice(6);
    const val = parseArbitrary(rest) ?? (/^\d+$/.test(rest) ? `${rest}ms` : null);
    if (val)
      return { declarations: { "transition-delay": val } };
  }
  if (util.startsWith("animate-")) {
    const rest = util.slice(8);
    const val = parseArbitrary(rest) ?? theme.animation[rest];
    if (val)
      return { declarations: { animation: val } };
  }
  if (util.startsWith("from-")) {
    const col = resolveColor(util.slice(5), theme);
    if (col) {
      return {
        declarations: {
          "--tw-gradient-from": col,
          "--tw-gradient-to": "rgb(255 255 255 / 0)",
          "--tw-gradient-stops": "var(--tw-gradient-from), var(--tw-gradient-to)"
        }
      };
    }
  }
  if (util.startsWith("via-")) {
    const col = resolveColor(util.slice(4), theme);
    if (col) {
      return {
        declarations: {
          "--tw-gradient-to": "rgb(255 255 255 / 0)",
          "--tw-gradient-stops": `var(--tw-gradient-from), ${col}, var(--tw-gradient-to)`
        }
      };
    }
  }
  if (util.startsWith("to-")) {
    const col = resolveColor(util.slice(3), theme);
    if (col) {
      return {
        declarations: {
          "--tw-gradient-to": col
        }
      };
    }
  }
  const TW_TRANSFORM = "translate(var(--tw-translate-x, 0), var(--tw-translate-y, 0)) rotate(var(--tw-rotate, 0)) scaleX(var(--tw-scale-x, 1)) scaleY(var(--tw-scale-y, 1))";
  if (util.startsWith("scale-x-")) {
    const rest = util.slice(8);
    const val = parseArbitrary(rest) ?? (/^\d+$/.test(rest) ? String(Number(rest) / 100) : null);
    if (val)
      return { declarations: { "--tw-scale-x": val, transform: TW_TRANSFORM } };
  }
  if (util.startsWith("scale-y-")) {
    const rest = util.slice(8);
    const val = parseArbitrary(rest) ?? (/^\d+$/.test(rest) ? String(Number(rest) / 100) : null);
    if (val)
      return { declarations: { "--tw-scale-y": val, transform: TW_TRANSFORM } };
  }
  if (util.startsWith("scale-")) {
    const rest = util.slice(6);
    const val = parseArbitrary(rest) ?? (/^\d+$/.test(rest) ? String(Number(rest) / 100) : null);
    if (val)
      return { declarations: { "--tw-scale-x": val, "--tw-scale-y": val, transform: TW_TRANSFORM } };
  }
  if (util.startsWith("rotate-")) {
    const rest = util.slice(7);
    const base = parseArbitrary(rest) ?? (/^\d+$/.test(rest) ? `${rest}deg` : null);
    if (base) {
      return {
        declarations: { "--tw-rotate": negative ? `-${base}` : base, transform: TW_TRANSFORM }
      };
    }
  }
  if (util.startsWith("translate-x-")) {
    const val = resolveSpacing(util.slice(12), theme, negative);
    if (val)
      return { declarations: { "--tw-translate-x": val, transform: TW_TRANSFORM } };
  }
  if (util.startsWith("translate-y-")) {
    const val = resolveSpacing(util.slice(12), theme, negative);
    if (val)
      return { declarations: { "--tw-translate-y": val, transform: TW_TRANSFORM } };
  }
  return null;
}
var PSEUDO_VARIANTS = {
  hover: ":hover",
  focus: ":focus",
  "focus-visible": ":focus-visible",
  "focus-within": ":focus-within",
  active: ":active",
  visited: ":visited",
  disabled: ":disabled",
  enabled: ":enabled",
  checked: ":checked",
  required: ":required",
  invalid: ":invalid",
  first: ":first-child",
  last: ":last-child",
  odd: ":nth-child(odd)",
  even: ":nth-child(even)",
  empty: ":empty",
  placeholder: "::placeholder",
  before: "::before",
  after: "::after",
  selection: "::selection",
  "aria-checked": '[aria-checked="true"]',
  "aria-selected": '[aria-selected="true"]',
  "aria-expanded": '[aria-expanded="true"]',
  "aria-disabled": '[aria-disabled="true"]',
  "aria-current": '[aria-current="page"]'
};
var SCREEN_ORDER = {
  sm: 10,
  md: 20,
  lg: 30,
  xl: 40,
  "2xl": 50
};
var CONTAINER_SCREENS = {
  "@xs": "20rem",
  "@sm": "24rem",
  "@md": "28rem",
  "@lg": "32rem",
  "@xl": "36rem",
  "@2xl": "42rem"
};
function compileUtility(rawToken, config = {}, customSelector) {
  const token = rawToken.trim();
  if (!token)
    return null;
  const theme = resolveTheme(config);
  const parts = splitTopLevelColons(token);
  let utilityPart = parts.pop() ?? "";
  const variants = parts;
  let important = Boolean(config.important);
  if (utilityPart.startsWith("!")) {
    important = true;
    utilityPart = utilityPart.slice(1);
  }
  const resolved = resolveUtilityDeclarations(utilityPart, theme);
  if (!resolved)
    return null;
  const mapSelectors = (sel, transform) => sel.split(",").map((s) => transform(s.trim())).join(", ");
  let selector = customSelector ?? `.${escapeCssClass(token)}`;
  if (resolved.selectorSuffix) {
    selector = mapSelectors(selector, (s) => `${s}${resolved.selectorSuffix}`);
  }
  const mediaQueries = [];
  const containerQueries = [];
  const supportsQueries = [];
  let order = 0;
  for (const v of variants) {
    if (v in theme.screens) {
      mediaQueries.push(`(min-width: ${theme.screens[v]})`);
      order = Math.max(order, SCREEN_ORDER[v] ?? 60);
    } else if (v in CONTAINER_SCREENS) {
      containerQueries.push(`(min-width: ${CONTAINER_SCREENS[v]})`);
      order = Math.max(order, 65);
    } else if (v === "dark") {
      selector = mapSelectors(selector, (s) => `[data-mode="dark"] ${s}, .dark ${s}`);
      order = Math.max(order, 5);
    } else if (v === "motion-reduce") {
      mediaQueries.push("(prefers-reduced-motion: reduce)");
      order = Math.max(order, 70);
    } else if (v === "motion-safe") {
      mediaQueries.push("(prefers-reduced-motion: no-preference)");
      order = Math.max(order, 70);
    } else if (v === "group-hover") {
      selector = mapSelectors(selector, (s) => `.group:hover ${s}`);
      order = Math.max(order, 4);
    } else if (v === "group-focus") {
      selector = mapSelectors(selector, (s) => `.group:focus ${s}`);
      order = Math.max(order, 4);
    } else if (v === "peer-checked") {
      selector = mapSelectors(selector, (s) => `.peer:checked ~ ${s}`);
      order = Math.max(order, 4);
    } else if (v.startsWith("data-[") && v.endsWith("]")) {
      const attr = v.slice(6, -1);
      selector = mapSelectors(selector, (s) => `${s}[data-${attr}]`);
      order = Math.max(order, 4);
    } else if (v.startsWith("supports-[") && v.endsWith("]")) {
      const cond = parseArbitrary(v.slice(9)) ?? "";
      if (cond)
        supportsQueries.push(`(${cond})`);
      order = Math.max(order, 75);
    } else if (v in PSEUDO_VARIANTS) {
      selector = mapSelectors(selector, (s) => `${s}${PSEUDO_VARIANTS[v]}`);
      order = Math.max(order, 3);
    } else {
      return null;
    }
  }
  const declarations = {};
  for (const [k, val] of Object.entries(resolved.declarations)) {
    declarations[k] = important ? `${val} !important` : val;
  }
  return {
    token,
    selector,
    declarations,
    mediaQueries,
    containerQueries,
    supportsQueries,
    order
  };
}
function renderRule(rule) {
  const entries = Object.entries(rule.declarations);
  if (entries.length === 0)
    return "";
  const body = entries.map(([k, v]) => `${k}: ${v};`).join(" ");
  let css = `${rule.selector} { ${body} }`;
  for (const cq of rule.containerQueries) {
    css = `@container ${cq} { ${css} }`;
  }
  for (const sq of rule.supportsQueries) {
    css = `@supports ${sq} { ${css} }`;
  }
  for (const mq of rule.mediaQueries) {
    css = `@media ${mq} { ${css} }`;
  }
  return css;
}
function extractCandidates(source) {
  const out = new Set;
  const tokenRe = /[A-Za-z0-9_:@[\]().,/%#!-]+/g;
  let m;
  while (m = tokenRe.exec(source)) {
    const raw = m[0];
    if (raw.length < 2 || raw.length > 96)
      continue;
    if (raw.startsWith("http") || raw.includes("://"))
      continue;
    const clean = raw.replace(/^['"`(]+|['"`,;.)]+$/g, "");
    if (clean.length >= 2)
      out.add(clean);
  }
  return out;
}
function compileClasses(candidates, config = {}) {
  const theme = resolveTheme(config);
  const rules = [];
  const seen = new Set;
  const usedKeyframes = new Set;
  for (const raw of candidates) {
    if (seen.has(raw))
      continue;
    seen.add(raw);
    const rule = compileUtility(raw, config);
    if (!rule)
      continue;
    if (Object.keys(rule.declarations).length > 0) {
      rules.push(rule);
      if (rule.declarations.animation) {
        const kfName = rule.declarations.animation.split(/\s+/)[0];
        if (kfName && kfName in theme.keyframes) {
          usedKeyframes.add(kfName);
        }
      }
    }
  }
  rules.sort((a, b) => a.order - b.order);
  const chunks = [];
  for (const kfName of usedKeyframes) {
    const steps = theme.keyframes[kfName];
    const body = Object.entries(steps).map(([stop, decls]) => {
      const props = Object.entries(decls).map(([p, v]) => `${p}: ${v};`).join(" ");
      return `${stop} { ${props} }`;
    }).join(" ");
    chunks.push(`@keyframes ${kfName} { ${body} }`);
  }
  for (const r of rules) {
    const rendered = renderRule(r);
    if (rendered)
      chunks.push(rendered);
  }
  return chunks.join(`
`);
}
function expandApplyDirectives(css, config = {}) {
  const blockRe = /([^{}@]+)\{([^{}]*@apply[^{}]*)\}/g;
  return css.replace(blockRe, (fullMatch, rawPrefix, rawBody) => {
    let leadingComments = "";
    let selectorRaw = rawPrefix;
    const commentMatch = selectorRaw.match(/^(\s*(?:\/\*[\s\S]*?\*\/\s*)+)([\s\S]*)$/);
    if (commentMatch) {
      leadingComments = commentMatch[1];
      selectorRaw = commentMatch[2];
    }
    const selector = selectorRaw.trim();
    if (!selector)
      return fullMatch;
    const extraRules = [];
    const replacedBody = rawBody.replace(/@apply\s+([^;]+);/g, (_m, listRaw) => {
      const tokens = listRaw.trim().split(/\s+/).filter(Boolean);
      const inlineDecls = [];
      for (const tok of tokens) {
        const compiled = compileUtility(tok, config, selector);
        if (!compiled)
          continue;
        const isPlain = compiled.selector === selector && compiled.mediaQueries.length === 0 && compiled.containerQueries.length === 0 && compiled.supportsQueries.length === 0;
        if (isPlain) {
          for (const [k, v] of Object.entries(compiled.declarations)) {
            inlineDecls.push(`${k}: ${v};`);
          }
        } else {
          const rendered = renderRule(compiled);
          if (rendered)
            extraRules.push(rendered);
        }
      }
      return inlineDecls.join(" ");
    });
    if (extraRules.length === 0 && replacedBody === rawBody)
      return fullMatch;
    return `${leadingComments}${selector} {${replacedBody}}${extraRules.length ? `
${extraRules.join(`
`)}` : ""}`;
  });
}
function extractNamedLayerBlocks(css) {
  const layers = { base: [], components: [], utilities: [] };
  let out = "";
  let i = 0;
  while (i < css.length) {
    const rest = css.slice(i);
    const match = rest.match(/^@layer\s+(base|components|utilities)\s*\{/);
    if (!match) {
      out += css[i];
      i += 1;
      continue;
    }
    const layerName = match[1];
    const openBracePos = i + match[0].length - 1;
    let depth = 0;
    let endPos = openBracePos;
    let inComment = false;
    for (let j = openBracePos;j < css.length; j += 1) {
      if (!inComment && css[j] === "/" && css[j + 1] === "*") {
        inComment = true;
        j += 1;
        continue;
      }
      if (inComment && css[j] === "*" && css[j + 1] === "/") {
        inComment = false;
        j += 1;
        continue;
      }
      if (inComment)
        continue;
      if (css[j] === "{")
        depth += 1;
      else if (css[j] === "}") {
        depth -= 1;
        if (depth === 0) {
          endPos = j;
          break;
        }
      }
    }
    if (depth === 0 && endPos > openBracePos) {
      layers[layerName].push(css.slice(openBracePos + 1, endPos).trim());
      i = endPos + 1;
    } else {
      out += css[i];
      i += 1;
    }
  }
  return { strippedCss: out, layers };
}
function processCssDirectives(inputCss, candidates, config = {}, preflightCss = "") {
  const expanded = expandApplyDirectives(inputCss, config);
  const utilitiesCss = compileClasses(candidates, config);
  const hasBaseDirective = /@(?:tailwind|nostalgia)\s+base\s*;/.test(expanded);
  const hasComponentsDirective = /@(?:tailwind|nostalgia)\s+components\s*;/.test(expanded);
  const hasUtilitiesDirective = /@(?:tailwind|nostalgia)\s+utilities\s*;/.test(expanded);
  const { strippedCss, layers } = hasBaseDirective || hasComponentsDirective || hasUtilitiesDirective ? extractNamedLayerBlocks(expanded) : { strippedCss: expanded, layers: { base: [], components: [], utilities: [] } };
  const baseChunk = [preflightCss, ...layers.base].filter(Boolean).join(`

`);
  const componentsChunk = layers.components.length ? `/* Nostalgia Tailwind Engine: components */
${layers.components.join(`

`)}` : "/* Nostalgia Tailwind Engine: components */";
  const utilitiesChunk = [
    "/* Nostalgia Tailwind Engine: utilities */",
    utilitiesCss,
    ...layers.utilities
  ].filter(Boolean).join(`

`);
  let result = strippedCss;
  if (hasBaseDirective) {
    result = result.replace(/@(?:tailwind|nostalgia)\s+base\s*;/g, () => baseChunk);
  }
  if (hasComponentsDirective) {
    result = result.replace(/@(?:tailwind|nostalgia)\s+components\s*;/g, () => componentsChunk);
  }
  if (hasUtilitiesDirective) {
    result = result.replace(/@(?:tailwind|nostalgia)\s+utilities\s*;/g, () => utilitiesChunk);
  }
  return result;
}
