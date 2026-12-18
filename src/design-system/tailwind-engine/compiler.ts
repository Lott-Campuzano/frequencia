/**
 * Nostalgia Tailwind Engine — Compilador JIT de utilidades CSS, variantes, valores arbitrarios,
 * `@apply` y directivas `@tailwind` / `@nostalgia`.
 *
 * Créditos y atribución obligatoria:
 * Basado en Tailwind CSS (Tailwind Labs Inc., licencia MIT — https://github.com/tailwindlabs/tailwindcss).
 */

import { resolveTheme } from "./theme";
import type { CompiledUtilityRule, NostalgiaTailwindConfig, NostalgiaTailwindTheme } from "./types";

/** Escapa un nombre de clase Tailwind para generar un selector CSS 100% válido. */
export function escapeCssClass(className: string): string {
  return className.replace(/([!"#$%&'()*+,./:;<=>?@[\\\]^`{|}~])/g, "\\$1");
}

function hexToRgbTriplet(hex: string): string | null {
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

function parseArbitrary(raw: string): string | null {
  if (!raw.startsWith("[") || !raw.endsWith("]")) return null;
  // En Tailwind los guiones bajos dentro de [...] representan espacios (salvo si están escapados).
  return raw.slice(1, -1).replace(/(?<!\\)_/g, " ").replace(/\\_/g, "_");
}

function splitTopLevelColons(token: string): string[] {
  const parts: string[] = [];
  let buf = "";
  let bracketDepth = 0;
  let parenDepth = 0;
  for (let i = 0; i < token.length; i += 1) {
    const ch = token[i];
    if (ch === "[") bracketDepth += 1;
    else if (ch === "]") bracketDepth = Math.max(0, bracketDepth - 1);
    else if (ch === "(") parenDepth += 1;
    else if (ch === ")") parenDepth = Math.max(0, parenDepth - 1);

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

function splitOpacityModifier(raw: string): { base: string; alpha: string | null } {
  let bracketDepth = 0;
  let slashIdx = -1;
  for (let i = 0; i < raw.length; i += 1) {
    const ch = raw[i];
    if (ch === "[") bracketDepth += 1;
    else if (ch === "]") bracketDepth = Math.max(0, bracketDepth - 1);
    else if (ch === "/" && bracketDepth === 0) {
      slashIdx = i;
    }
  }
  if (slashIdx === -1) return { base: raw, alpha: null };
  return { base: raw.slice(0, slashIdx), alpha: raw.slice(slashIdx + 1) };
}

function normalizeAlpha(alpha: string): string {
  const arb = parseArbitrary(alpha);
  if (arb !== null) return arb;
  const num = Number(alpha);
  if (Number.isFinite(num)) {
    return String(Number((num / 100).toFixed(4)));
  }
  return alpha;
}

function resolveColor(raw: string, theme: NostalgiaTailwindTheme): string | null {
  const { base, alpha } = splitOpacityModifier(raw);
  const arb = parseArbitrary(base);
  let colorVal: string | null = arb;

  if (!colorVal) {
    const direct = theme.colors[base];
    if (typeof direct === "string") {
      colorVal = direct;
    } else {
      // Buscar paleta-tono como `slate-900` o `surface-2`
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

  if (!colorVal) return null;

  if (colorVal.includes("<alpha-value>")) {
    return colorVal.replace("<alpha-value>", alpha ? normalizeAlpha(alpha) : "1");
  }
  if (alpha) {
    const a = normalizeAlpha(alpha);
    if (colorVal.startsWith("#")) {
      const rgb = hexToRgbTriplet(colorVal);
      if (rgb) return `rgb(${rgb} / ${a})`;
    }
    if (colorVal.startsWith("var(")) {
      return `color-mix(in srgb, ${colorVal} ${Math.round(Number(a) * 100)}%, transparent)`;
    }
  }
  return colorVal;
}

function resolveSpacing(raw: string, theme: NostalgiaTailwindTheme, negative = false): string | null {
  const arb = parseArbitrary(raw);
  if (arb !== null) {
    return negative ? (arb.startsWith("-") ? arb.slice(1) : `-${arb}`) : arb;
  }
  if (raw === "auto") return "auto";
  if (raw === "full") return negative ? "-100%" : "100%";
  if (raw === "screen") return "100vh";
  if (raw === "dvh") return "100dvh";
  if (raw === "svh") return "100svh";
  if (raw === "lvh") return "100lvh";
  if (raw === "min") return "min-content";
  if (raw === "max") return "max-content";
  if (raw === "fit") return "fit-content";

  // Fracciones: 1/2, 2/3, 3/4, 11/12...
  const fracMatch = raw.match(/^(\d+)\/(\d+)$/);
  if (fracMatch) {
    const pct = (Number(fracMatch[1]) / Number(fracMatch[2])) * 100;
    const formatted = `${Number(pct.toFixed(6))}%`;
    return negative ? `-${formatted}` : formatted;
  }

  let val = theme.spacing[raw];
  if (!val && /^\d+(\.\d+)?$/.test(raw)) {
    val = `${Number(raw) * 0.25}rem`;
  }
  if (!val) return null;
  if (negative && val !== "0px" && val !== "0") return `-${val}`;
  return val;
}

function isFontSizeValue(val: string): boolean {
  return (
    /^(\d|\.)/.test(val) ||
    /^(clamp|calc|min|max)\(/i.test(val) ||
    /(px|rem|em|vw|vh|vmin|vmax|ch|ex|%)$/i.test(val)
  );
}

interface UtilityOutput {
  declarations: Record<string, string>;
  selectorSuffix?: string;
}

function resolveUtilityDeclarations(
  rawUtil: string,
  theme: NostalgiaTailwindTheme,
): UtilityOutput | null {
  // Propiedad CSS arbitraria directa: `[mask-type:luminance]` o `[--foo:12px]`
  if (rawUtil.startsWith("[") && rawUtil.endsWith("]") && rawUtil.includes(":")) {
    const inner = parseArbitrary(rawUtil);
    if (inner) {
      const idx = inner.indexOf(":");
      const prop = inner.slice(0, idx).trim();
      const val = inner.slice(idx + 1).trim();
      if (prop && val) return { declarations: { [prop]: val } };
    }
  }

  // Marcadores de estado sin declaraciones propias (válidos en Tailwind)
  if (rawUtil === "group" || rawUtil === "peer") {
    return { declarations: {} };
  }

  const negative = rawUtil.startsWith("-");
  const util = negative ? rawUtil.slice(1) : rawUtil;

  // 1. Utilidades estáticas frecuentes
  const STATIC_MAP: Record<string, Record<string, string>> = {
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
      "border-width": "0",
    },
    "not-sr-only": {
      position: "static",
      width: "auto",
      height: "auto",
      padding: "0",
      margin: "0",
      overflow: "visible",
      clip: "auto",
      "white-space": "normal",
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
      "transition-duration": "150ms",
    },
    "transition-none": { "transition-property": "none" },
    "transition-all": {
      "transition-property": "all",
      "transition-timing-function": "cubic-bezier(0.4, 0, 0.2, 1)",
      "transition-duration": "150ms",
    },
    "transition-colors": {
      "transition-property": "color, background-color, border-color, text-decoration-color, fill, stroke",
      "transition-timing-function": "cubic-bezier(0.4, 0, 0.2, 1)",
      "transition-duration": "150ms",
    },
    "transition-opacity": {
      "transition-property": "opacity",
      "transition-timing-function": "cubic-bezier(0.4, 0, 0.2, 1)",
      "transition-duration": "150ms",
    },
    "transition-shadow": {
      "transition-property": "box-shadow",
      "transition-timing-function": "cubic-bezier(0.4, 0, 0.2, 1)",
      "transition-duration": "150ms",
    },
    "transition-transform": {
      "transition-property": "transform",
      "transition-timing-function": "cubic-bezier(0.4, 0, 0.2, 1)",
      "transition-duration": "150ms",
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
    "grayscale-0": { filter: "grayscale(0)" },
  };

  if (!negative && util in STATIC_MAP) {
    return { declarations: { ...STATIC_MAP[util] } };
  }

  // 2. Utilidades con prefijo / dinámicas
  // Aspect ratio arbitrario: `aspect-[3/4]`
  if (util.startsWith("aspect-")) {
    const arb = parseArbitrary(util.slice(7));
    if (arb) return { declarations: { "aspect-ratio": arb } };
  }

  // Cursor
  if (util.startsWith("cursor-")) {
    const val = parseArbitrary(util.slice(7)) ?? util.slice(7);
    return { declarations: { cursor: val } };
  }

  // Inset / Top / Right / Bottom / Left
  const posPrefixes: Array<[string, string[]]> = [
    ["inset-x-", ["left", "right"]],
    ["inset-y-", ["top", "bottom"]],
    ["inset-", ["inset"]],
    ["top-", ["top"]],
    ["right-", ["right"]],
    ["bottom-", ["bottom"]],
    ["left-", ["left"]],
  ];
  for (const [prefix, props] of posPrefixes) {
    if (util.startsWith(prefix)) {
      const val = resolveSpacing(util.slice(prefix.length), theme, negative);
      if (val) {
        const declarations: Record<string, string> = {};
        for (const p of props) declarations[p] = val;
        return { declarations };
      }
    }
  }

  // Z-index
  if (util.startsWith("z-")) {
    const rest = util.slice(2);
    const arb = parseArbitrary(rest);
    const baseVal = arb ?? theme.zIndex[rest] ?? (/^\d+$/.test(rest) ? rest : null);
    if (baseVal !== null) {
      const val = negative && baseVal !== "auto" && !baseVal.startsWith("-") ? `-${baseVal}` : baseVal;
      return { declarations: { "z-index": val } };
    }
  }

  // Padding & Margin & Scroll Margin
  const spacingPrefixes: Array<[string, string[]]> = [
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
    ["gap-", ["gap"]],
  ];
  for (const [prefix, props] of spacingPrefixes) {
    if (util.startsWith(prefix)) {
      const val = resolveSpacing(util.slice(prefix.length), theme, negative);
      if (val) {
        const declarations: Record<string, string> = {};
        for (const p of props) declarations[p] = val;
        return { declarations };
      }
    }
  }

  // Space-x / Space-y (combinador hermano directo estilo Tailwind)
  if (util.startsWith("space-y-")) {
    const val = resolveSpacing(util.slice(8), theme, negative);
    if (val) {
      return {
        selectorSuffix: " > :not([hidden]) ~ :not([hidden])",
        declarations: { "margin-top": val },
      };
    }
  }
  if (util.startsWith("space-x-")) {
    const val = resolveSpacing(util.slice(8), theme, negative);
    if (val) {
      return {
        selectorSuffix: " > :not([hidden]) ~ :not([hidden])",
        declarations: { "margin-left": val },
      };
    }
  }

  // Divide-x / Divide-y / Divide-<color>
  if (util === "divide-x") {
    return {
      selectorSuffix: " > :not([hidden]) ~ :not([hidden])",
      declarations: { "border-left-width": "1px" },
    };
  }
  if (util === "divide-y") {
    return {
      selectorSuffix: " > :not([hidden]) ~ :not([hidden])",
      declarations: { "border-top-width": "1px" },
    };
  }
  if (util.startsWith("divide-x-")) {
    const w = util.slice(9);
    if (/^\d+$/.test(w)) {
      return {
        selectorSuffix: " > :not([hidden]) ~ :not([hidden])",
        declarations: { "border-left-width": `${w}px` },
      };
    }
  }
  if (util.startsWith("divide-y-")) {
    const w = util.slice(9);
    if (/^\d+$/.test(w)) {
      return {
        selectorSuffix: " > :not([hidden]) ~ :not([hidden])",
        declarations: { "border-top-width": `${w}px` },
      };
    }
  }
  if (util.startsWith("divide-")) {
    const col = resolveColor(util.slice(7), theme);
    if (col) {
      return {
        selectorSuffix: " > :not([hidden]) ~ :not([hidden])",
        declarations: { "border-color": col },
      };
    }
  }

  // Sizing: w, min-w, max-w, h, min-h, max-h, size
  if (util.startsWith("max-w-")) {
    const rest = util.slice(6);
    const val = parseArbitrary(rest) ?? theme.maxWidth[rest] ?? resolveSpacing(rest, theme);
    if (val) return { declarations: { "max-width": val } };
  }
  if (util.startsWith("min-w-")) {
    const rest = util.slice(6);
    const val = resolveSpacing(rest, theme);
    if (val) return { declarations: { "min-width": val } };
  }
  if (util.startsWith("w-")) {
    const rest = util.slice(2);
    const val = rest === "screen" ? "100vw" : resolveSpacing(rest, theme);
    if (val) return { declarations: { width: val } };
  }
  if (util.startsWith("max-h-")) {
    const val = resolveSpacing(util.slice(6), theme);
    if (val) return { declarations: { "max-height": val } };
  }
  if (util.startsWith("min-h-")) {
    const val = resolveSpacing(util.slice(6), theme);
    if (val) return { declarations: { "min-height": val } };
  }
  if (util.startsWith("h-")) {
    const val = resolveSpacing(util.slice(2), theme);
    if (val) return { declarations: { height: val } };
  }
  if (util.startsWith("size-")) {
    const val = resolveSpacing(util.slice(5), theme);
    if (val) return { declarations: { width: val, height: val } };
  }

  // Grid columns / rows / spans
  if (util.startsWith("grid-cols-")) {
    const rest = util.slice(10);
    const arb = parseArbitrary(rest);
    if (arb) return { declarations: { "grid-template-columns": arb } };
    if (rest === "none") return { declarations: { "grid-template-columns": "none" } };
    if (rest === "subgrid") return { declarations: { "grid-template-columns": "subgrid" } };
    if (/^\d+$/.test(rest)) {
      return { declarations: { "grid-template-columns": `repeat(${rest}, minmax(0, 1fr))` } };
    }
  }
  if (util.startsWith("grid-rows-")) {
    const rest = util.slice(10);
    const arb = parseArbitrary(rest);
    if (arb) return { declarations: { "grid-template-rows": arb } };
    if (/^\d+$/.test(rest)) {
      return { declarations: { "grid-template-rows": `repeat(${rest}, minmax(0, 1fr))` } };
    }
  }
  if (util.startsWith("col-span-")) {
    const rest = util.slice(9);
    if (rest === "full") return { declarations: { "grid-column": "1 / -1" } };
    if (/^\d+$/.test(rest)) return { declarations: { "grid-column": `span ${rest} / span ${rest}` } };
  }
  if (util.startsWith("row-span-")) {
    const rest = util.slice(9);
    if (rest === "full") return { declarations: { "grid-row": "1 / -1" } };
    if (/^\d+$/.test(rest)) return { declarations: { "grid-row": `span ${rest} / span ${rest}` } };
  }

  // Typography: font family & weight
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

  // Text size vs Text color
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
      if (isFontSizeValue(arb)) return { declarations: { "font-size": arb } };
      return { declarations: { color: arb } };
    }
    const col = resolveColor(rest, theme);
    if (col) return { declarations: { color: col } };
  }

  // Line height (`leading-*`)
  if (util.startsWith("leading-")) {
    const rest = util.slice(8);
    const val = parseArbitrary(rest) ?? theme.lineHeight[rest];
    if (val) return { declarations: { "line-height": val } };
  }

  // Letter spacing (`tracking-*`)
  if (util.startsWith("tracking-")) {
    const rest = util.slice(9);
    const val = parseArbitrary(rest) ?? theme.letterSpacing[rest];
    if (val) return { declarations: { "letter-spacing": val } };
  }

  // Line clamp (`line-clamp-2`, `line-clamp-3`, `line-clamp-none`)
  if (util.startsWith("line-clamp-")) {
    const rest = util.slice(11);
    if (rest === "none") {
      return {
        declarations: {
          overflow: "visible",
          display: "block",
          "-webkit-box-orient": "horizontal",
          "-webkit-line-clamp": "none",
        },
      };
    }
    if (/^\d+$/.test(rest)) {
      return {
        declarations: {
          overflow: "hidden",
          display: "-webkit-box",
          "-webkit-box-orient": "vertical",
          "-webkit-line-clamp": rest,
        },
      };
    }
  }

  // Underline offset
  if (util.startsWith("underline-offset-")) {
    const rest = util.slice(17);
    const val = parseArbitrary(rest) ?? (rest === "auto" ? "auto" : /^\d+$/.test(rest) ? `${rest}px` : null);
    if (val) return { declarations: { "text-underline-offset": val } };
  }

  // Background color (`bg-*`)
  if (util.startsWith("bg-")) {
    const col = resolveColor(util.slice(3), theme);
    if (col) return { declarations: { "background-color": col } };
  }

  // Accent color (`accent-*`)
  if (util.startsWith("accent-")) {
    const rest = util.slice(7);
    const val = rest === "auto" ? "auto" : resolveColor(rest, theme);
    if (val) return { declarations: { "accent-color": val } };
  }

  // Border widths & border colors
  if (util.startsWith("border-")) {
    const rest = util.slice(7);
    if (/^\d+$/.test(rest)) return { declarations: { "border-width": `${rest}px` } };
    const sideMatch = rest.match(/^(t|r|b|l|x|y)-(\d+)$/);
    if (sideMatch) {
      const side = sideMatch[1];
      const w = `${sideMatch[2]}px`;
      const map: Record<string, Record<string, string>> = {
        t: { "border-top-width": w },
        r: { "border-right-width": w },
        b: { "border-bottom-width": w },
        l: { "border-left-width": w },
        x: { "border-left-width": w, "border-right-width": w },
        y: { "border-top-width": w, "border-bottom-width": w },
      };
      return { declarations: map[side] };
    }
    const col = resolveColor(rest, theme);
    if (col) return { declarations: { "border-color": col } };
  }

  // Border radius (`rounded`, `rounded-*`)
  if (util === "rounded") {
    return { declarations: { "border-radius": theme.borderRadius.DEFAULT } };
  }
  if (util.startsWith("rounded-")) {
    const rest = util.slice(8);
    const direct = parseArbitrary(rest) ?? theme.borderRadius[rest];
    if (direct) return { declarations: { "border-radius": direct } };

    const sideMatch = rest.match(/^(t|r|b|l|tl|tr|bl|br)(?:-(.+))?$/);
    if (sideMatch) {
      const side = sideMatch[1];
      const sizeKey = sideMatch[2] ?? "DEFAULT";
      const val = parseArbitrary(sizeKey) ?? theme.borderRadius[sizeKey];
      if (val) {
        const map: Record<string, Record<string, string>> = {
          t: { "border-top-left-radius": val, "border-top-right-radius": val },
          r: { "border-top-right-radius": val, "border-bottom-right-radius": val },
          b: { "border-bottom-right-radius": val, "border-bottom-left-radius": val },
          l: { "border-top-left-radius": val, "border-bottom-left-radius": val },
          tl: { "border-top-left-radius": val },
          tr: { "border-top-right-radius": val },
          bl: { "border-bottom-left-radius": val },
          br: { "border-bottom-right-radius": val },
        };
        return { declarations: map[side] };
      }
    }
  }

  // Box shadow (`shadow`, `shadow-*`)
  if (util === "shadow") {
    return { declarations: { "box-shadow": theme.boxShadow.DEFAULT } };
  }
  if (util.startsWith("shadow-")) {
    const rest = util.slice(7);
    const val = parseArbitrary(rest) ?? theme.boxShadow[rest];
    if (val) return { declarations: { "box-shadow": val } };
  }

  // Ring (`ring`, `ring-*`)
  if (util === "ring") {
    return { declarations: { "box-shadow": "0 0 0 3px rgb(var(--signal-rgb, 59 130 246) / 0.5)" } };
  }
  if (util.startsWith("ring-")) {
    const rest = util.slice(5);
    if (/^\d+$/.test(rest)) {
      return { declarations: { "box-shadow": `0 0 0 ${rest}px var(--tw-ring-color, rgb(var(--signal-rgb, 59 130 246) / 0.5))` } };
    }
    const col = resolveColor(rest, theme);
    if (col) return { declarations: { "--tw-ring-color": col } };
  }

  // Opacity (`opacity-*`)
  if (util.startsWith("opacity-")) {
    const rest = util.slice(8);
    const arb = parseArbitrary(rest);
    if (arb) return { declarations: { opacity: arb } };
    if (/^\d+(\.\d+)?$/.test(rest)) {
      return { declarations: { opacity: String(Number((Number(rest) / 100).toFixed(4))) } };
    }
  }

  // Blur & Backdrop Blur
  if (util === "blur") return { declarations: { filter: `blur(${theme.blur.DEFAULT})` } };
  if (util.startsWith("blur-")) {
    const rest = util.slice(5);
    const val = parseArbitrary(rest) ?? theme.blur[rest];
    if (val) return { declarations: { filter: val === "0" ? "blur(0)" : `blur(${val})` } };
  }
  if (util === "backdrop-blur") {
    return {
      declarations: {
        "backdrop-filter": `blur(${theme.blur.DEFAULT})`,
        "-webkit-backdrop-filter": `blur(${theme.blur.DEFAULT})`,
      },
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

  // Transitions & Duration & Delay & Animation
  if (util.startsWith("transition-")) {
    const arb = parseArbitrary(util.slice(11));
    if (arb) {
      return {
        declarations: {
          "transition-property": arb,
          "transition-timing-function": "cubic-bezier(0.4, 0, 0.2, 1)",
          "transition-duration": "150ms",
        },
      };
    }
  }
  if (util.startsWith("duration-")) {
    const rest = util.slice(9);
    const val = parseArbitrary(rest) ?? (/^\d+$/.test(rest) ? `${rest}ms` : null);
    if (val) return { declarations: { "transition-duration": val } };
  }
  if (util.startsWith("delay-")) {
    const rest = util.slice(6);
    const val = parseArbitrary(rest) ?? (/^\d+$/.test(rest) ? `${rest}ms` : null);
    if (val) return { declarations: { "transition-delay": val } };
  }
  if (util.startsWith("animate-")) {
    const rest = util.slice(8);
    const val = parseArbitrary(rest) ?? theme.animation[rest];
    if (val) return { declarations: { animation: val } };
  }

  // Gradient color stops (`from-*`, `via-*`, `to-*`)
  if (util.startsWith("from-")) {
    const col = resolveColor(util.slice(5), theme);
    if (col) {
      return {
        declarations: {
          "--tw-gradient-from": col,
          "--tw-gradient-to": "rgb(255 255 255 / 0)",
          "--tw-gradient-stops": "var(--tw-gradient-from), var(--tw-gradient-to)",
        },
      };
    }
  }
  if (util.startsWith("via-")) {
    const col = resolveColor(util.slice(4), theme);
    if (col) {
      return {
        declarations: {
          "--tw-gradient-to": "rgb(255 255 255 / 0)",
          "--tw-gradient-stops": `var(--tw-gradient-from), ${col}, var(--tw-gradient-to)`,
        },
      };
    }
  }
  if (util.startsWith("to-")) {
    const col = resolveColor(util.slice(3), theme);
    if (col) {
      return {
        declarations: {
          "--tw-gradient-to": col,
        },
      };
    }
  }

  // Transforms: scale, rotate, translate-x/y (componibles vía variables CSS con fallback)
  const TW_TRANSFORM =
    "translate(var(--tw-translate-x, 0), var(--tw-translate-y, 0)) rotate(var(--tw-rotate, 0)) scaleX(var(--tw-scale-x, 1)) scaleY(var(--tw-scale-y, 1))";

  if (util.startsWith("scale-x-")) {
    const rest = util.slice(8);
    const val = parseArbitrary(rest) ?? (/^\d+$/.test(rest) ? String(Number(rest) / 100) : null);
    if (val) return { declarations: { "--tw-scale-x": val, transform: TW_TRANSFORM } };
  }
  if (util.startsWith("scale-y-")) {
    const rest = util.slice(8);
    const val = parseArbitrary(rest) ?? (/^\d+$/.test(rest) ? String(Number(rest) / 100) : null);
    if (val) return { declarations: { "--tw-scale-y": val, transform: TW_TRANSFORM } };
  }
  if (util.startsWith("scale-")) {
    const rest = util.slice(6);
    const val = parseArbitrary(rest) ?? (/^\d+$/.test(rest) ? String(Number(rest) / 100) : null);
    if (val) return { declarations: { "--tw-scale-x": val, "--tw-scale-y": val, transform: TW_TRANSFORM } };
  }
  if (util.startsWith("rotate-")) {
    const rest = util.slice(7);
    const base = parseArbitrary(rest) ?? (/^\d+$/.test(rest) ? `${rest}deg` : null);
    if (base) {
      return {
        declarations: { "--tw-rotate": negative ? `-${base}` : base, transform: TW_TRANSFORM },
      };
    }
  }
  if (util.startsWith("translate-x-")) {
    const val = resolveSpacing(util.slice(12), theme, negative);
    if (val) return { declarations: { "--tw-translate-x": val, transform: TW_TRANSFORM } };
  }
  if (util.startsWith("translate-y-")) {
    const val = resolveSpacing(util.slice(12), theme, negative);
    if (val) return { declarations: { "--tw-translate-y": val, transform: TW_TRANSFORM } };
  }

  return null;
}

const PSEUDO_VARIANTS: Record<string, string> = {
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
  "aria-current": '[aria-current="page"]',
};

const SCREEN_ORDER: Record<string, number> = {
  sm: 10,
  md: 20,
  lg: 30,
  xl: 40,
  "2xl": 50,
};

const CONTAINER_SCREENS: Record<string, string> = {
  "@xs": "20rem",
  "@sm": "24rem",
  "@md": "28rem",
  "@lg": "32rem",
  "@xl": "36rem",
  "@2xl": "42rem",
};

/**
 * Compila un único token de clase Tailwind (con variantes, negativos, opacidad y valores arbitrarios)
 * en una regla CSS estructurada lista para emitir.
 */
export function compileUtility(
  rawToken: string,
  config: NostalgiaTailwindConfig = {},
  customSelector?: string,
): CompiledUtilityRule | null {
  const token = rawToken.trim();
  if (!token) return null;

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
  if (!resolved) return null;

  const mapSelectors = (sel: string, transform: (single: string) => string): string =>
    sel
      .split(",")
      .map((s) => transform(s.trim()))
      .join(", ");

  let selector = customSelector ?? `.${escapeCssClass(token)}`;
  if (resolved.selectorSuffix) {
    selector = mapSelectors(selector, (s) => `${s}${resolved.selectorSuffix}`);
  }

  const mediaQueries: string[] = [];
  const containerQueries: string[] = [];
  const supportsQueries: string[] = [];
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
      if (cond) supportsQueries.push(`(${cond})`);
      order = Math.max(order, 75);
    } else if (v in PSEUDO_VARIANTS) {
      selector = mapSelectors(selector, (s) => `${s}${PSEUDO_VARIANTS[v]}`);
      order = Math.max(order, 3);
    } else {
      return null;
    }
  }

  const declarations: Record<string, string> = {};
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
    order,
  };
}

export function renderRule(rule: CompiledUtilityRule): string {
  const entries = Object.entries(rule.declarations);
  if (entries.length === 0) return "";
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

/** Extrae candidatos de clases Tailwind desde código TSX, TS, JS, HTML o CSS (`@apply`). */
export function extractCandidates(source: string): Set<string> {
  const out = new Set<string>();
  // Escaneo general estilo Oxide/Tailwind: captura tokens seguros en strings, plantillas y HTML
  const tokenRe = /[A-Za-z0-9_:@[\]().,/%#!-]+/g;
  let m: RegExpExecArray | null;
  while ((m = tokenRe.exec(source))) {
    const raw = m[0];
    if (raw.length < 2 || raw.length > 96) continue;
    if (raw.startsWith("http") || raw.includes("://")) continue;
    // Limpiar comillas o puntuación residual en los extremos
    const clean = raw.replace(/^['"`(]+|['"`,;.)]+$/g, "");
    if (clean.length >= 2) out.add(clean);
  }
  return out;
}

/** Compila una lista o conjunto de tokens de utilidades a una hoja CSS ordenada por breakpoints. */
export function compileClasses(
  candidates: Iterable<string>,
  config: NostalgiaTailwindConfig = {},
): string {
  const theme = resolveTheme(config);
  const rules: CompiledUtilityRule[] = [];
  const seen = new Set<string>();
  const usedKeyframes = new Set<string>();

  for (const raw of candidates) {
    if (seen.has(raw)) continue;
    seen.add(raw);
    const rule = compileUtility(raw, config);
    if (!rule) continue;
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

  const chunks: string[] = [];
  for (const kfName of usedKeyframes) {
    const steps = theme.keyframes[kfName];
    const body = Object.entries(steps)
      .map(([stop, decls]) => {
        const props = Object.entries(decls)
          .map(([p, v]) => `${p}: ${v};`)
          .join(" ");
        return `${stop} { ${props} }`;
      })
      .join(" ");
    chunks.push(`@keyframes ${kfName} { ${body} }`);
  }

  for (const r of rules) {
    const rendered = renderRule(r);
    if (rendered) chunks.push(rendered);
  }

  return chunks.join("\n");
}

/**
 * Expande directivas `@apply ...;` dentro de cualquier hoja CSS.
 * Soporta tanto utilidades base como variantes responsivas y de estado (`sm:px-6`, `disabled:opacity-45`)
 * y preserva comentarios CSS previos sin contaminar los selectores.
 */
export function expandApplyDirectives(css: string, config: NostalgiaTailwindConfig = {}): string {
  const blockRe = /([^{}@]+)\{([^{}]*@apply[^{}]*)\}/g;
  return css.replace(blockRe, (fullMatch, rawPrefix: string, rawBody: string) => {
    // Separar comentarios iniciales (p. ej. `/* Comentario */`) del selector real
    let leadingComments = "";
    let selectorRaw = rawPrefix;
    const commentMatch = selectorRaw.match(/^(\s*(?:\/\*[\s\S]*?\*\/\s*)+)([\s\S]*)$/);
    if (commentMatch) {
      leadingComments = commentMatch[1];
      selectorRaw = commentMatch[2];
    }
    const selector = selectorRaw.trim();
    if (!selector) return fullMatch;

    const extraRules: string[] = [];

    const replacedBody = rawBody.replace(/@apply\s+([^;]+);/g, (_m, listRaw: string) => {
      const tokens = listRaw.trim().split(/\s+/).filter(Boolean);
      const inlineDecls: string[] = [];

      for (const tok of tokens) {
        const compiled = compileUtility(tok, config, selector);
        if (!compiled) continue;
        const isPlain =
          compiled.selector === selector &&
          compiled.mediaQueries.length === 0 &&
          compiled.containerQueries.length === 0 &&
          compiled.supportsQueries.length === 0;

        if (isPlain) {
          for (const [k, v] of Object.entries(compiled.declarations)) {
            inlineDecls.push(`${k}: ${v};`);
          }
        } else {
          const rendered = renderRule(compiled);
          if (rendered) extraRules.push(rendered);
        }
      }

      return inlineDecls.join(" ");
    });

    if (extraRules.length === 0 && replacedBody === rawBody) return fullMatch;
    return `${leadingComments}${selector} {${replacedBody}}${extraRules.length ? `\n${extraRules.join("\n")}` : ""}`;
  });
}

/** Extrae bloques `@layer base|components|utilities { ... }` balanceando llaves para hoisting estilo Tailwind v3. */
function extractNamedLayerBlocks(css: string): {
  strippedCss: string;
  layers: { base: string[]; components: string[]; utilities: string[] };
} {
  const layers = { base: [] as string[], components: [] as string[], utilities: [] as string[] };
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

    const layerName = match[1] as "base" | "components" | "utilities";
    const openBracePos = i + match[0].length - 1;
    let depth = 0;
    let endPos = openBracePos;
    let inComment = false;

    for (let j = openBracePos; j < css.length; j += 1) {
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
      if (inComment) continue;

      if (css[j] === "{") depth += 1;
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

/**
 * Procesa una hoja CSS completa reemplazando `@tailwind base|components|utilities`
 * (y alias `@nostalgia base|components|utilities`), haciendo hoisting de `@layer base|components|utilities`
 * con precedencia exacta de Tailwind CSS v3 y expandiendo `@apply`.
 */
export function processCssDirectives(
  inputCss: string,
  candidates: Iterable<string>,
  config: NostalgiaTailwindConfig = {},
  preflightCss = "",
): string {
  const expanded = expandApplyDirectives(inputCss, config);
  const utilitiesCss = compileClasses(candidates, config);

  const hasBaseDirective = /@(?:tailwind|nostalgia)\s+base\s*;/.test(expanded);
  const hasComponentsDirective = /@(?:tailwind|nostalgia)\s+components\s*;/.test(expanded);
  const hasUtilitiesDirective = /@(?:tailwind|nostalgia)\s+utilities\s*;/.test(expanded);

  const { strippedCss, layers } =
    hasBaseDirective || hasComponentsDirective || hasUtilitiesDirective
      ? extractNamedLayerBlocks(expanded)
      : { strippedCss: expanded, layers: { base: [], components: [], utilities: [] } };

  const baseChunk = [preflightCss, ...layers.base].filter(Boolean).join("\n\n");
  const componentsChunk = layers.components.length
    ? `/* Nostalgia Tailwind Engine: components */\n${layers.components.join("\n\n")}`
    : "/* Nostalgia Tailwind Engine: components */";
  const utilitiesChunk = [
    "/* Nostalgia Tailwind Engine: utilities */",
    utilitiesCss,
    ...layers.utilities,
  ]
    .filter(Boolean)
    .join("\n\n");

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
