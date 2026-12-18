/**
 * Nostalgia UI — Motor Unificado para La Freqüencia:
 * - Catálogo canónico de 30 presets con alias geográficos, reemplazos obligatorios
 *   (Nintendo Wii [Metepec], Nintendo GameCube [Ixtapan], Xbox Original 1ra Gen [Toluca])
 *   y desambiguaciones (BeOS [Acapulco], webOS Palm [Madero]).
 * - Pigmento: escalas perceptuales OKLCH claro/oscuro + validación dual WCAG 2.1 AA y APCA + modo seguridad.
 * - Fractal: 24 tipos de cristal, aberración cromática en bordes y refracción efecto popote.
 * - Bokeh: 7 modos ópticos (movimiento, radial, miniatura, gaussiano, fondo, selectivo, de-lente) + bajo consumo.
 * - Serifa: máximo 3 tipografías por paleta (cero Helvetica), 3 kits de 3 fuentes + enlaces de búsqueda y
 *   30 presets de tipografía cruzada (`data-font-preset` independiente de `data-theme`).
 */

export type ThemePref = "auto" | "light" | "dark";
export type ResolvedMode = "light" | "dark";
export type ResolvedTheme = ResolvedMode;

export type CanonicalPresetId =
  | "editorial-clasico"
  | "nintendo-wii"
  | "nintendo-gamecube"
  | "xbox-original"
  | "spotify"
  | "soundcloud"
  | "ios-27"
  | "android-16"
  | "nothing-os"
  | "ios-7"
  | "macos-x-aqua"
  | "coloros-14"
  | "emui-8"
  | "windows-xp"
  | "catppuccin-gnome"
  | "opencode-tui"
  | "mac-system-1"
  | "windows-95"
  | "beos"
  | "windows-aero"
  | "iphone-os-1"
  | "webos"
  | "windows-phone-metro"
  | "android-lollipop"
  | "arch-kde"
  | "teletext-crt"
  | "deezer"
  | "fl-studio"
  | "framer"
  | "apple-music";

export type UiPresetId = CanonicalPresetId;
export type FontPresetId = "theme-default" | CanonicalPresetId;
export type BackgroundStyleId = "solid" | "tonal" | "warm-glow" | "editorial-grain";

export type ThemeCategory =
  | "editorial"
  | "console"
  | "streaming"
  | "modern-os"
  | "mobile-classic"
  | "retro-os"
  | "studio"
  | "tui";

export type FractalGlassId =
  | "extra-claro"
  | "acanalado"
  | "lluvia-cascada"
  | "martillado"
  | "esmerilado"
  | "laminado-malla"
  | "lacado"
  | "tintado"
  | "arenado"
  | "escarchado"
  | "crackelado"
  | "burbuja"
  | "piel-de-naranja"
  | "martele-fino"
  | "estuco"
  | "enrejado"
  | "diacroico"
  | "espejo-antiguo"
  | "antirreflejante"
  | "serigrafiado"
  | "biselado"
  | "laminado-tela-papel"
  | "fundido-molde"
  | "opalino";

export type BokehModeId =
  | "movimiento"
  | "radial"
  | "miniatura"
  | "gaussiano"
  | "fondo"
  | "selectivo"
  | "de-lente";

export type SerifaMood = "editorial" | "moderno" | "expresivo" | "retro" | "tecnico";

export interface FractalGlassSpec {
  id: FractalGlassId;
  label: string;
  ior: number;
  blurPx: number;
  chromaEdge: number;
  strawWarp: number;
  specular: number;
  description: string;
}

export interface BokehModeSpec {
  id: BokehModeId;
  label: string;
  description: string;
  defaultRadius: number;
  aperture: number;
  lowPowerCap: number;
  motionSensitive: boolean;
}

export interface FontSearchLink {
  provider: "Google Fonts" | "Fontshare" | "Typewolf" | "Fontjoy" | "Typescale";
  label: string;
  url: string;
}

export interface SerifaFontKit {
  id: string;
  name: string;
  mood: SerifaMood;
  rationale: string;
  fonts: readonly [string, string, string];
  displayStack: string;
  sansStack: string;
  monoStack: string;
  googleFontsHref: string | null;
  searchLinks: FontSearchLink[];
}

export type ThemePalette = {
  ink: string;
  surface: string;
  surface2: string;
  surface3: string;
  paper: string;
  paperDim: string;
  muted: string;
  line: string;
  lineStrong: string;
  signal: string;
  onSignal: string;
  ipodShell: string;
  ipodShellEdge: string;
  ipodScreen: string;
  ipodWheel: string;
};

export type ThemePresetMeta = {
  order: number;
  id: CanonicalPresetId;
  label: string;
  alias: string;
  category: ThemeCategory;
  replacedLegacy?: string;
  inspiration: string;
  description: string;
  fonts: readonly [string, string, string];
  fontsLabel: string;
  displayStack: string;
  sansStack: string;
  monoStack: string;
  googleFontsHref: string | null;
  showcaseMode: ResolvedMode;
  serifaMood: SerifaMood;
  defaultTransparency: number;
  defaultBackground: BackgroundStyleId;
  defaultRadius: "compact" | "balanced" | "pill";
  defaultCornerRadius: number;
  defaultMediaRadius: number;
  defaultFractalGlass: FractalGlassId;
  defaultBokehMode: BokehModeId;
  refractiveGlass?: boolean;
  flatHardware?: boolean;
  beveledBorders?: boolean;
  tuiMode?: boolean;
  crtScanlines?: boolean;
  light: ThemePalette;
  dark: ThemePalette;
};

export type UiCustomization = {
  themePref: ThemePref;
  preset: CanonicalPresetId;
  /** Tipografía cruzada independiente de data-theme ("theme-default" o cualquiera de los 30 presets) */
  fontPreset: FontPresetId;
  /** Kit Serifa opcional (3 fuentes) */
  serifaKitId: string | null;
  accentHex: string | null;
  /** Nivel de transparencia 0..100 (0 = opaco 1.0, 100 = traslúcido 0.10 en --ui-opacity) */
  transparency: number;
  backgroundStyle: BackgroundStyleId;
  radiusScale: "compact" | "balanced" | "pill";
  /** Redondeo global 0..100 -> --ui-radius y --ui-radius-btn */
  cornerRadius: number;
  /** Redondeo global de medios 0..100 -> --ui-radius-media (miniaturas, portadas, fotos, avatares, embeds) */
  mediaRadius: number;
  magneticCursor: boolean;
  /** Motor Fractal */
  fractalEnabled: boolean;
  fractalGlass: FractalGlassId;
  fractalChroma: number;
  fractalStraw: number;
  /** Motor Bokeh */
  bokehEnabled: boolean;
  bokehMode: BokehModeId;
  bokehRadius: number;
  bokehLowPower: boolean;
  /** Modo seguridad Pigmento automático */
  autoSafeContrast: boolean;
};

/* =================== PIGMENTO: OKLCH + WCAG 2.1 AA + APCA =================== */

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export function hexToRgbTuple(hex: string): [number, number, number] {
  const clean = hex.replace("#", "").trim();
  if (/^[0-9a-fA-F]{3}$/.test(clean)) {
    return [
      Number.parseInt(clean[0] + clean[0], 16),
      Number.parseInt(clean[1] + clean[1], 16),
      Number.parseInt(clean[2] + clean[2], 16),
    ];
  }
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return [184, 61, 13];
  return [
    Number.parseInt(clean.slice(0, 2), 16),
    Number.parseInt(clean.slice(2, 4), 16),
    Number.parseInt(clean.slice(4, 6), 16),
  ];
}

export function rgbTupleToString([r, g, b]: [number, number, number]): string {
  return `${r} ${g} ${b}`;
}

function rgbToHex(r: number, g: number, b: number): string {
  const c = (n: number) => clamp(Math.round(n), 0, 255).toString(16).padStart(2, "0");
  return `#${c(r)}${c(g)}${c(b)}`;
}

function srgbToLinear(c255: number): number {
  const s = c255 / 255;
  return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
}

function linearToSrgb(lin: number): number {
  const v = clamp(lin, 0, 1);
  const s = v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055;
  return Math.round(clamp(s, 0, 1) * 255);
}

export function hexToOklch(hex: string): { l: number; c: number; h: number } {
  const [r255, g255, b255] = hexToRgbTuple(hex);
  const r = srgbToLinear(r255);
  const g = srgbToLinear(g255);
  const b = srgbToLinear(b255);

  const l_ = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m_ = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s_ = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);

  const L = 0.2104542553 * l_ + 0.793617785 * m_ - 0.0040720468 * s_;
  const a = 1.9779984951 * l_ - 2.428592205 * m_ + 0.4505937099 * s_;
  const bb = 0.0259040371 * l_ + 0.7827717662 * m_ - 0.808675766 * s_;

  const C = Math.sqrt(a * a + bb * bb);
  let H = (Math.atan2(bb, a) * 180) / Math.PI;
  if (H < 0) H += 360;
  return { l: clamp(L, 0, 1), c: Math.max(0, C), h: Number.isFinite(H) ? H : 0 };
}

function oklchToLinearRgb(ok: { l: number; c: number; h: number }): [number, number, number] {
  const hRad = (ok.h * Math.PI) / 180;
  const a = ok.c * Math.cos(hRad);
  const b = ok.c * Math.sin(hRad);
  const l_ = ok.l + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = ok.l - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = ok.l - 0.0894841775 * a - 1.291485548 * b;
  const l = l_ * l_ * l_;
  const m = m_ * m_ * m_;
  const s = s_ * s_ * s_;
  return [
    +4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
}

export function oklchToHex(ok: { l: number; c: number; h: number }): string {
  const L = clamp(ok.l, 0, 1);
  const H = ((ok.h % 360) + 360) % 360;
  let rgb = oklchToLinearRgb({ l: L, c: Math.max(0, ok.c), h: H });
  const inGamut = ([r, g, b]: [number, number, number]) =>
    r >= -1e-4 && r <= 1.0001 && g >= -1e-4 && g <= 1.0001 && b >= -1e-4 && b <= 1.0001;
  if (!inGamut(rgb)) {
    let lo = 0;
    let hi = Math.max(0, ok.c);
    for (let i = 0; i < 16; i += 1) {
      const mid = (lo + hi) / 2;
      const cand = oklchToLinearRgb({ l: L, c: mid, h: H });
      if (inGamut(cand)) {
        lo = mid;
        rgb = cand;
      } else {
        hi = mid;
      }
    }
    rgb = oklchToLinearRgb({ l: L, c: lo, h: H });
  }
  return rgbToHex(linearToSrgb(rgb[0]), linearToSrgb(rgb[1]), linearToSrgb(rgb[2]));
}

function linearizeChannel(channel255: number): number {
  const s = channel255 / 255;
  return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
}

export function relativeLuminance(hex: string): number {
  const [r, g, b] = hexToRgbTuple(hex);
  return 0.2126 * linearizeChannel(r) + 0.7152 * linearizeChannel(g) + 0.0722 * linearizeChannel(b);
}

export function contrastRatio(hexA: string, hexB: string): number {
  const l1 = relativeLuminance(hexA);
  const l2 = relativeLuminance(hexB);
  const bright = Math.max(l1, l2);
  const dark = Math.min(l1, l2);
  return Number(((bright + 0.05) / (dark + 0.05)).toFixed(2));
}

/** Contraste perceptual APCA W3 (0.0.98G-4g). */
export function apcaContrast(textHex: string, bgHex: string): number {
  const [tr, tg, tb] = hexToRgbTuple(textHex);
  const [br, bg, bb] = hexToRgbTuple(bgHex);
  let yTxt =
    Math.pow(tr / 255, 2.4) * 0.2126729 +
    Math.pow(tg / 255, 2.4) * 0.7151522 +
    Math.pow(tb / 255, 2.4) * 0.072175;
  let yBg =
    Math.pow(br / 255, 2.4) * 0.2126729 +
    Math.pow(bg / 255, 2.4) * 0.7151522 +
    Math.pow(bb / 255, 2.4) * 0.072175;
  if (yTxt < 0.022) yTxt += Math.pow(0.022 - yTxt, 1.414);
  if (yBg < 0.022) yBg += Math.pow(0.022 - yBg, 1.414);
  if (Math.abs(yBg - yTxt) < 0.0005) return 0;
  const sapc =
    yBg > yTxt
      ? (Math.pow(yBg, 0.56) - Math.pow(yTxt, 0.57)) * 1.14
      : (Math.pow(yBg, 0.65) - Math.pow(yTxt, 0.62)) * 1.14;
  const out = yBg > yTxt ? (sapc < 0.1 ? 0 : sapc - 0.027) : sapc > -0.1 ? 0 : sapc + 0.027;
  return Number((out * 100).toFixed(1));
}

export function compositeAlphaOver(fgHex: string, alpha: number, bgHex: string): string {
  const a = clamp(alpha, 0, 1);
  const [fr, fg, fb] = hexToRgbTuple(fgHex);
  const [br, bg, bb] = hexToRgbTuple(bgHex);
  return rgbToHex(fr * a + br * (1 - a), fg * a + bg * (1 - a), fb * a + bb * (1 - a));
}

export function ensureDualContrast(
  fgHex: string,
  bgHex: string,
  minWcag = 4.5,
  minApca = 60,
): { hex: string; ratio: number; apcaLc: number; apcaAbs: number } {
  let ratio = contrastRatio(fgHex, bgHex);
  let lc = apcaContrast(fgHex, bgHex);
  if (ratio >= minWcag && Math.abs(lc) >= minApca) {
    return { hex: fgHex, ratio, apcaLc: lc, apcaAbs: Math.abs(lc) };
  }
  const baseOk = hexToOklch(fgHex);
  const goLighter = relativeLuminance(bgHex) < 0.36;
  let bestHex = fgHex;
  let bestRatio = ratio;
  let bestLc = lc;

  for (let i = 1; i <= 48; i += 1) {
    const t = i / 48;
    const nextL = goLighter ? clamp(baseOk.l + (0.985 - baseOk.l) * t, 0, 0.99) : clamp(baseOk.l * (1 - t), 0.04, 1);
    const cand = oklchToHex({ l: nextL, c: baseOk.c * (1 - t * 0.32), h: baseOk.h });
    const r = contrastRatio(cand, bgHex);
    const a = apcaContrast(cand, bgHex);
    if (r > bestRatio || Math.abs(a) > Math.abs(bestLc)) {
      bestHex = cand;
      bestRatio = r;
      bestLc = a;
    }
    if (r >= minWcag && Math.abs(a) >= minApca) {
      return { hex: cand, ratio: r, apcaLc: a, apcaAbs: Math.abs(a) };
    }
  }

  const wR = contrastRatio("#ffffff", bgHex);
  const bR = contrastRatio("#090909", bgHex);
  const finalHex = wR >= bR ? "#ffffff" : "#090909";
  const finalLc = apcaContrast(finalHex, bgHex);
  return { hex: finalHex, ratio: Math.max(wR, bR), apcaLc: finalLc, apcaAbs: Math.abs(finalLc) };
}

export function ensureWcagAAContrast(
  fgHex: string,
  bgHex: string,
  minRatio = 4.5,
): { hex: string; ratio: number; apcaLc: number } {
  const res = ensureDualContrast(fgHex, bgHex, minRatio, minRatio >= 7 ? 75 : 60);
  return { hex: res.hex, ratio: res.ratio, apcaLc: res.apcaLc };
}

export function adaptAccentForTheme(
  hex: string,
  resolved: ResolvedMode,
  surfaceHex?: string,
): {
  hex: string;
  rgb: string;
  onAccent: string;
  contrastOnSurface: number;
  contrastOnAccent: number;
  apcaOnSurface: number;
  apcaOnAccent: number;
} {
  const bg = surfaceHex ?? (resolved === "dark" ? "#151514" : "#ffffff");
  const adjusted = ensureDualContrast(hex, bg, 4.5, 60);
  const wR = contrastRatio("#ffffff", adjusted.hex);
  const bR = contrastRatio("#090909", adjusted.hex);
  const onAccent = wR >= bR ? "#ffffff" : "#090909";
  return {
    hex: adjusted.hex,
    rgb: rgbTupleToString(hexToRgbTuple(adjusted.hex)),
    onAccent,
    contrastOnSurface: adjusted.ratio,
    contrastOnAccent: Math.max(wR, bR),
    apcaOnSurface: adjusted.apcaLc,
    apcaOnAccent: apcaContrast(onAccent, adjusted.hex),
  };
}

export interface SurfaceSafetyReport {
  safeModeActive: boolean;
  severity: "ok" | "warning" | "critical";
  warning: string | null;
  wcagRatio: number;
  apcaLc: number;
  apcaAbs: number;
  recommendedTransparency: number;
  effectiveOpacity: number;
}

export function evaluateSurfaceSafety(params: {
  palette: ThemePalette;
  accentHex: string;
  transparency: number;
  autoSafeContrast: boolean;
}): SurfaceSafetyReport {
  const rawOpacity = Number((1 - 0.9 * (clamp(params.transparency, 0, 100) / 100)).toFixed(2));
  const effSurface = compositeAlphaOver(params.palette.surface, rawOpacity, params.palette.ink);
  const wcagRatio = contrastRatio(params.palette.paper, effSurface);
  const apcaLc = apcaContrast(params.palette.paper, effSurface);
  const apcaAbs = Number(Math.abs(apcaLc).toFixed(1));
  const accentWcag = contrastRatio(params.accentHex, effSurface);

  const extreme = rawOpacity < 0.36 || wcagRatio < 4.5 || apcaAbs < 60 || accentWcag < 4.5;
  const severity: SurfaceSafetyReport["severity"] =
    wcagRatio < 4.5 || apcaAbs < 60 || rawOpacity < 0.24 ? "critical" : extreme ? "warning" : "ok";

  const safeOpacity = extreme && params.autoSafeContrast ? Math.max(rawOpacity, 0.56) : rawOpacity;
  const warning =
    severity === "critical"
      ? `Modo seguridad Pigmento: transparencia extrema (${params.transparency}%) detectada (WCAG ${wcagRatio}:1 · APCA Lc ${apcaAbs}). ${params.autoSafeContrast ? "Compensación automática activa para proteger lectura AA/APCA." : "Pulsa Ajustar contraste AA/APCA."}`
      : severity === "warning"
        ? `Aviso Pigmento: traslucidez alta (${params.transparency}%, WCAG ${wcagRatio}:1 · APCA Lc ${apcaAbs}).`
        : null;

  return {
    safeModeActive: extreme,
    severity,
    warning,
    wcagRatio,
    apcaLc,
    apcaAbs,
    recommendedTransparency: 48,
    effectiveOpacity: Number(safeOpacity.toFixed(2)),
  };
}

export function resolveThemeByClock(pref: ThemePref, date = new Date()): ResolvedMode {
  if (pref === "light" || pref === "dark") return pref;
  const h = date.getHours();
  return h >= 7 && h < 19 ? "light" : "dark";
}

function makePalette(p: {
  ink: string;
  surface: string;
  surface2: string;
  surface3: string;
  paper: string;
  paperDim: string;
  muted: string;
  line: string;
  lineStrong: string;
  signal: string;
  ipodShell?: string;
  ipodShellEdge?: string;
  ipodScreen?: string;
  ipodWheel?: string;
}): ThemePalette {
  const safeSignal = ensureDualContrast(p.signal, p.surface, 4.5, 60).hex;
  const wR = contrastRatio("#ffffff", safeSignal);
  const bR = contrastRatio("#090909", safeSignal);
  const onSignal = wR >= bR ? "#ffffff" : "#090909";
  const safePaper = ensureDualContrast(p.paper, p.surface, 7.0, 75).hex;
  const safePaperDim = ensureDualContrast(p.paperDim, p.surface, 4.8, 62).hex;
  const safeMuted = ensureDualContrast(p.muted, p.surface, 4.5, 60).hex;
  return {
    ink: p.ink,
    surface: p.surface,
    surface2: p.surface2,
    surface3: p.surface3,
    paper: safePaper,
    paperDim: safePaperDim,
    muted: safeMuted,
    line: p.line,
    lineStrong: p.lineStrong,
    signal: safeSignal,
    onSignal,
    ipodShell: p.ipodShell ?? p.surface2,
    ipodShellEdge: p.ipodShellEdge ?? p.lineStrong,
    ipodScreen: p.ipodScreen ?? p.surface,
    ipodWheel: p.ipodWheel ?? p.surface3,
  };
}

/* =================== FRACTAL: 24 TIPOS DE CRISTAL =================== */

export const FRACTAL_GLASS_TYPES: readonly FractalGlassSpec[] = [
  { id: "extra-claro", label: "Extra claro", ior: 1.52, blurPx: 8, chromaEdge: 0.14, strawWarp: 0.35, specular: 0.62, description: "Máxima claridad con borde prismático limpio." },
  { id: "acanalado", label: "Acanalado", ior: 1.54, blurPx: 10, chromaEdge: 0.22, strawWarp: 0.85, specular: 0.7, description: "Estrías paralelas con distorsión cilíndrica." },
  { id: "lluvia-cascada", label: "Lluvia o cascada", ior: 1.48, blurPx: 12, chromaEdge: 0.18, strawWarp: 0.68, specular: 0.66, description: "Vetas líquidas verticales." },
  { id: "martillado", label: "Martillado", ior: 1.53, blurPx: 10, chromaEdge: 0.2, strawWarp: 0.62, specular: 0.64, description: "Facetas cóncavas irregulares." },
  { id: "esmerilado", label: "Esmerilado", ior: 1.45, blurPx: 22, chromaEdge: 0.08, strawWarp: 0.2, specular: 0.28, description: "Difusión satinada al ácido." },
  { id: "laminado-malla", label: "Laminado con malla", ior: 1.51, blurPx: 11, chromaEdge: 0.12, strawWarp: 0.32, specular: 0.45, description: "Retícula metálica encapsulada." },
  { id: "lacado", label: "Lacado", ior: 1.56, blurPx: 4, chromaEdge: 0.06, strawWarp: 0.12, specular: 0.85, description: "Vitrificado de brillo profundo." },
  { id: "tintado", label: "Tintado", ior: 1.52, blurPx: 14, chromaEdge: 0.16, strawWarp: 0.4, specular: 0.56, description: "Ahumado en masa antirreflejo." },
  { id: "arenado", label: "Arenado", ior: 1.44, blurPx: 24, chromaEdge: 0.07, strawWarp: 0.18, specular: 0.22, description: "Micrograno mate mineral." },
  { id: "escarchado", label: "Escarchado", ior: 1.49, blurPx: 18, chromaEdge: 0.24, strawWarp: 0.5, specular: 0.58, description: "Cristalización invernal brillante." },
  { id: "crackelado", label: "Crackelado", ior: 1.58, blurPx: 10, chromaEdge: 0.32, strawWarp: 0.72, specular: 0.78, description: "Red de fracturas templadas." },
  { id: "burbuja", label: "Burbuja", ior: 1.5, blurPx: 9, chromaEdge: 0.21, strawWarp: 0.64, specular: 0.68, description: "Inclusiones esféricas micro-lente." },
  { id: "piel-de-naranja", label: "Piel de naranja", ior: 1.49, blurPx: 15, chromaEdge: 0.14, strawWarp: 0.44, specular: 0.52, description: "Relieve nodular compacto." },
  { id: "martele-fino", label: "Martele fino", ior: 1.51, blurPx: 13, chromaEdge: 0.16, strawWarp: 0.48, specular: 0.58, description: "Golpeado artesanal fino." },
  { id: "estuco", label: "Estuco", ior: 1.46, blurPx: 19, chromaEdge: 0.1, strawWarp: 0.3, specular: 0.34, description: "Relieve arquitectónico rugoso." },
  { id: "enrejado", label: "Enrejado", ior: 1.53, blurPx: 10, chromaEdge: 0.19, strawWarp: 0.55, specular: 0.6, description: "Trama ortogonal refractiva." },
  { id: "diacroico", label: "Diacroico", ior: 1.66, blurPx: 8, chromaEdge: 0.52, strawWarp: 0.58, specular: 0.9, description: "Iridiscencia prismática multicapa." },
  { id: "espejo-antiguo", label: "Espejo antiguo", ior: 1.6, blurPx: 12, chromaEdge: 0.15, strawWarp: 0.25, specular: 0.82, description: "Azogue envejecido con pátina." },
  { id: "antirreflejante", label: "Antirreflejante", ior: 1.38, blurPx: 6, chromaEdge: 0.05, strawWarp: 0.22, specular: 0.14, description: "Mínima reflectancia y máxima nitidez." },
  { id: "serigrafiado", label: "Serigrafiado", ior: 1.5, blurPx: 13, chromaEdge: 0.11, strawWarp: 0.26, specular: 0.46, description: "Micro-trama cerámica impresa." },
  { id: "biselado", label: "Biselado", ior: 1.57, blurPx: 8, chromaEdge: 0.36, strawWarp: 0.78, specular: 0.88, description: "Borde tallado con fuerte efecto popote." },
  { id: "laminado-tela-papel", label: "Laminado con tela o papel", ior: 1.47, blurPx: 18, chromaEdge: 0.09, strawWarp: 0.22, specular: 0.32, description: "Intercapa textil o papel washi." },
  { id: "fundido-molde", label: "Fundido en molde", ior: 1.55, blurPx: 11, chromaEdge: 0.25, strawWarp: 0.82, specular: 0.74, description: "Bloque colado de ondas lentas." },
  { id: "opalino", label: "Opalino", ior: 1.48, blurPx: 26, chromaEdge: 0.12, strawWarp: 0.24, specular: 0.4, description: "Difusión lechosa suave." },
] as const;

export function getFractalGlassSpec(id: string | null | undefined): FractalGlassSpec {
  return FRACTAL_GLASS_TYPES.find((g) => g.id === id) ?? FRACTAL_GLASS_TYPES[0];
}

/* =================== BOKEH: 7 MODOS ÓPTICOS =================== */

export const BOKEH_MODES: readonly BokehModeSpec[] = [
  { id: "movimiento", label: "Movimiento", description: "Estela direccional suave.", defaultRadius: 14, aperture: 2.8, lowPowerCap: 6, motionSensitive: true },
  { id: "radial", label: "Radial", description: "Desenfoque concéntrico desde el centro.", defaultRadius: 16, aperture: 2.0, lowPowerCap: 7, motionSensitive: true },
  { id: "miniatura", label: "Miniatura", description: "Tilt-shift con franja enfocada.", defaultRadius: 12, aperture: 1.8, lowPowerCap: 6, motionSensitive: false },
  { id: "gaussiano", label: "Gaussiano", description: "Difusión isotrópica uniforme.", defaultRadius: 14, aperture: 2.8, lowPowerCap: 8, motionSensitive: false },
  { id: "fondo", label: "Fondo", description: "Separa la atmósfera posterior del primer plano.", defaultRadius: 20, aperture: 1.4, lowPowerCap: 10, motionSensitive: false },
  { id: "selectivo", label: "Selectivo", description: "Máscara focal en el contenido principal.", defaultRadius: 18, aperture: 1.6, lowPowerCap: 8, motionSensitive: false },
  { id: "de-lente", label: "De lente", description: "Discos de confusión con altas luces.", defaultRadius: 22, aperture: 1.2, lowPowerCap: 9, motionSensitive: false },
] as const;

export function getBokehModeSpec(id: string | null | undefined): BokehModeSpec {
  return BOKEH_MODES.find((m) => m.id === id) ?? BOKEH_MODES[4];
}

/* =================== SERIFA: 3 KITS DE 3 FUENTES + ENLACES =================== */

function buildKitSearchLinks(fonts: readonly [string, string, string]): FontSearchLink[] {
  const [display, ui, mono] = fonts;
  return [
    { provider: "Google Fonts", label: `Google Fonts: ${display}`, url: `https://fonts.google.com/?query=${encodeURIComponent(display)}` },
    { provider: "Google Fonts", label: `Google Fonts: ${ui}`, url: `https://fonts.google.com/?query=${encodeURIComponent(ui)}` },
    { provider: "Google Fonts", label: `Google Fonts: ${mono}`, url: `https://fonts.google.com/?query=${encodeURIComponent(mono)}` },
    { provider: "Fontjoy", label: "Fontjoy", url: "https://fontjoy.com/" },
    { provider: "Typescale", label: "Typescale", url: "https://typescale.com/" },
    { provider: "Typewolf", label: `Typewolf: ${display}`, url: `https://www.typewolf.com/?s=${encodeURIComponent(display)}` },
  ];
}

const RAW_SERIFA_KITS: readonly Omit<SerifaFontKit, "searchLinks">[] = [
  {
    id: "serifa-editorial",
    name: "Kit Editorial Clásico",
    mood: "editorial",
    rationale: "Titulares serif con personalidad y cuerpo sans ultra legible.",
    fonts: ["Fraunces", "Inter", "JetBrains Mono"],
    displayStack: '"Fraunces", "Times New Roman", Georgia, serif',
    sansStack: '"Inter", system-ui, sans-serif',
    monoStack: '"JetBrains Mono", ui-monospace, monospace',
    googleFontsHref: "https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,600;9..144,700&family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap",
  },
  {
    id: "serifa-moderno",
    name: "Kit Estudio Moderno",
    mood: "moderno",
    rationale: "Geometría de producto limpia con números tabulares nítidos.",
    fonts: ["Space Grotesk", "DM Sans", "IBM Plex Mono"],
    displayStack: '"Space Grotesk", "DM Sans", system-ui, sans-serif',
    sansStack: '"DM Sans", "Inter", system-ui, sans-serif',
    monoStack: '"IBM Plex Mono", ui-monospace, monospace',
    googleFontsHref: "https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@600;700&family=DM+Sans:wght@400;500;700&family=IBM+Plex+Mono:wght@400;500&display=swap",
  },
  {
    id: "serifa-expresivo",
    name: "Kit Revista Sonora",
    mood: "expresivo",
    rationale: "Contraste musical elegante para portadas y programación.",
    fonts: ["Playfair Display", "Manrope", "Fira Code"],
    displayStack: '"Playfair Display", Georgia, serif',
    sansStack: '"Manrope", "Inter", system-ui, sans-serif',
    monoStack: '"Fira Code", ui-monospace, monospace',
    googleFontsHref: "https://fonts.googleapis.com/css2?family=Playfair+Display:wght@600;700&family=Manrope:wght@400;500;600;700&family=Fira+Code:wght@400;500&display=swap",
  },
  {
    id: "serifa-retro",
    name: "Kit Consola y Hardware",
    mood: "retro",
    rationale: "Estética de consola y sistemas clásicos manteniendo lectura AA.",
    fonts: ["Chakra Petch", "Work Sans", "Space Mono"],
    displayStack: '"Chakra Petch", "Work Sans", system-ui, sans-serif',
    sansStack: '"Work Sans", system-ui, sans-serif',
    monoStack: '"Space Mono", ui-monospace, monospace',
    googleFontsHref: "https://fonts.googleapis.com/css2?family=Chakra+Petch:wght@600;700&family=Work+Sans:wght@400;500;600&family=Space+Mono:wght@400;700&display=swap",
  },
  {
    id: "serifa-tecnico",
    name: "Kit Estudio TUI / DAW",
    mood: "tecnico",
    rationale: "Alta densidad técnica y legibilidad en consolas de audio.",
    fonts: ["Syne", "Barlow", "JetBrains Mono"],
    displayStack: '"Syne", "Barlow", system-ui, sans-serif',
    sansStack: '"Barlow", "Inter", system-ui, sans-serif',
    monoStack: '"JetBrains Mono", ui-monospace, monospace',
    googleFontsHref: "https://fonts.googleapis.com/css2?family=Syne:wght@600;700;800&family=Barlow:wght@400;500;600&family=JetBrains+Mono:wght@400;500&display=swap",
  },
];

export const SERIFA_KITS: readonly SerifaFontKit[] = RAW_SERIFA_KITS.map((k) => ({
  ...k,
  searchLinks: buildKitSearchLinks(k.fonts),
}));

export function generateSerifaKits(preferredMood: SerifaMood = "editorial"): [SerifaFontKit, SerifaFontKit, SerifaFontKit] {
  const ordered = [
    ...SERIFA_KITS.filter((k) => k.mood === preferredMood),
    ...SERIFA_KITS.filter((k) => k.mood !== preferredMood),
  ].slice(0, 3);
  return [ordered[0], ordered[1], ordered[2]];
}

/* =================== CATÁLOGO CANÓNICO DE LOS 30 PRESETS =================== */

export const ALL_THEME_PRESETS: ThemePresetMeta[] = [
  // 1. Editorial Clásico (Portales)
  {
    order: 1,
    id: "editorial-clasico",
    label: "Editorial Clásico (Portales)",
    alias: "Portales",
    category: "editorial",
    inspiration: "La Freqüencia · Base editorial",
    description: "Papel cálido, titulares en Times New Roman, interfaz en Inter y precisión editorial.",
    fonts: ["Times New Roman", "Inter", "JetBrains Mono"],
    fontsLabel: "Times New Roman + Inter + JetBrains Mono",
    displayStack: '"Times New Roman", Times, Georgia, serif',
    sansStack: '"Inter", system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    monoStack: '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
    googleFontsHref: null,
    showcaseMode: "light",
    serifaMood: "editorial",
    defaultTransparency: 8,
    defaultBackground: "editorial-grain",
    defaultRadius: "balanced",
    defaultCornerRadius: 42,
    defaultMediaRadius: 36,
    defaultFractalGlass: "antirreflejante",
    defaultBokehMode: "fondo",
    light: makePalette({
      ink: "#f7f6f2", surface: "#ffffff", surface2: "#f1f0ea", surface3: "#e5e4dc",
      paper: "#151514", paperDim: "#3a3a36", muted: "#54544e", line: "#dfded6", lineStrong: "#c4c3b9", signal: "#b83d0d",
    }),
    dark: makePalette({
      ink: "#10100f", surface: "#181817", surface2: "#222220", surface3: "#2d2d2a",
      paper: "#f3f2ee", paperDim: "#c7c6bf", muted: "#a6a69e", line: "#2b2b28", lineStrong: "#44443f", signal: "#ff7a3d",
    }),
  },
  // 2. Nintendo Wii (Metepec) — reemplaza Material You Expressive
  {
    order: 2,
    id: "nintendo-wii",
    label: "Nintendo Wii (Metepec)",
    alias: "Metepec",
    category: "console",
    replacedLegacy: "Material You Expressive",
    inspiration: "Menú de Canales Wii · Porcelana luminosa",
    description: "Canales redondeados suaves, halo celeste Wii y controles táctiles de porcelana.",
    fonts: ["M PLUS Rounded 1c", "Nunito", "Roboto Mono"],
    fontsLabel: "M PLUS Rounded 1c + Nunito + Roboto Mono",
    displayStack: '"M PLUS Rounded 1c", "Nunito", system-ui, sans-serif',
    sansStack: '"Nunito", "Inter", system-ui, sans-serif',
    monoStack: '"Roboto Mono", ui-monospace, monospace',
    googleFontsHref: "https://fonts.googleapis.com/css2?family=M+PLUS+Rounded+1c:wght@500;700;800&family=Nunito:wght@400;600;700&family=Roboto+Mono:wght@400;500&display=swap",
    showcaseMode: "light",
    serifaMood: "moderno",
    defaultTransparency: 10,
    defaultBackground: "tonal",
    defaultRadius: "pill",
    defaultCornerRadius: 82,
    defaultMediaRadius: 72,
    defaultFractalGlass: "opalino",
    defaultBokehMode: "fondo",
    light: makePalette({
      ink: "#eef4f8", surface: "#ffffff", surface2: "#e6eff6", surface3: "#d4e4f0",
      paper: "#132230", paperDim: "#30475c", muted: "#465e73", line: "#c4d7e6", lineStrong: "#7eb6da", signal: "#00699c",
    }),
    dark: makePalette({
      ink: "#0d161f", surface: "#152230", surface2: "#1e3042", surface3: "#283f56",
      paper: "#edf6fc", paperDim: "#bcd4e6", muted: "#95b4cc", line: "#294159", lineStrong: "#48749c", signal: "#49c6ff",
    }),
  },
  // 3. Nintendo GameCube (Ixtapan) — reemplaza Liquid Glass
  {
    order: 3,
    id: "nintendo-gamecube",
    label: "Nintendo GameCube (Ixtapan)",
    alias: "Ixtapan",
    category: "console",
    replacedLegacy: "Liquid Glass",
    inspiration: "BIOS cúbica 3D GameCube · Motor Fractal",
    description: "Cubos translúcidos índigo-violeta con motor Fractal activo y refracción en bisel.",
    fonts: ["Orbitron", "Plus Jakarta Sans", "JetBrains Mono"],
    fontsLabel: "Orbitron + Plus Jakarta Sans + JetBrains Mono",
    displayStack: '"Orbitron", "Plus Jakarta Sans", system-ui, sans-serif',
    sansStack: '"Plus Jakarta Sans", "Inter", system-ui, sans-serif',
    monoStack: '"JetBrains Mono", ui-monospace, monospace',
    googleFontsHref: "https://fonts.googleapis.com/css2?family=Orbitron:wght@600;700;800&family=Plus+Jakarta+Sans:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap",
    showcaseMode: "dark",
    serifaMood: "retro",
    defaultTransparency: 38,
    defaultBackground: "warm-glow",
    defaultRadius: "balanced",
    defaultCornerRadius: 58,
    defaultMediaRadius: 54,
    defaultFractalGlass: "biselado",
    defaultBokehMode: "de-lente",
    refractiveGlass: true,
    light: makePalette({
      ink: "#eeeaf8", surface: "#faf8ff", surface2: "#e8e2f6", surface3: "#d8cef0",
      paper: "#19142b", paperDim: "#3c335c", muted: "#534878", line: "#cdc2e8", lineStrong: "#9b87cf", signal: "#5638b8",
    }),
    dark: makePalette({
      ink: "#0b0916", surface: "#141028", surface2: "#1f193c", surface3: "#2b2352",
      paper: "#f1edff", paperDim: "#c8beef", muted: "#a497d6", line: "#332963", lineStrong: "#6452b5", signal: "#9d8cff",
    }),
  },
  // 4. Xbox Original (1ra Gen) (Toluca) — reemplaza Nothing
  {
    order: 4,
    id: "xbox-original",
    label: "Xbox Original (1ra Gen) (Toluca)",
    alias: "Toluca",
    category: "console",
    replacedLegacy: "Nothing",
    inspiration: "Dashboard Xbox 2001 · Hardware verde neón",
    description: "Chasis oscuro industrial de consola original con verde técnico de alta visibilidad.",
    fonts: ["Chakra Petch", "Exo 2", "Share Tech Mono"],
    fontsLabel: "Chakra Petch + Exo 2 + Share Tech Mono",
    displayStack: '"Chakra Petch", "Exo 2", system-ui, sans-serif',
    sansStack: '"Exo 2", "Inter", system-ui, sans-serif',
    monoStack: '"Share Tech Mono", ui-monospace, monospace',
    googleFontsHref: "https://fonts.googleapis.com/css2?family=Chakra+Petch:wght@600;700&family=Exo+2:wght@400;500;600;700&family=Share+Tech+Mono&display=swap",
    showcaseMode: "dark",
    serifaMood: "retro",
    defaultTransparency: 6,
    defaultBackground: "solid",
    defaultRadius: "compact",
    defaultCornerRadius: 20,
    defaultMediaRadius: 16,
    defaultFractalGlass: "laminado-malla",
    defaultBokehMode: "selectivo",
    beveledBorders: true,
    light: makePalette({
      ink: "#eff4ee", surface: "#ffffff", surface2: "#e4ede2", surface3: "#d4e3d1",
      paper: "#0f190e", paperDim: "#2d402b", muted: "#425940", line: "#c4d6c0", lineStrong: "#2c6e1f", signal: "#1f6b14",
    }),
    dark: makePalette({
      ink: "#070b07", surface: "#0f160f", surface2: "#172217", surface3: "#203020",
      paper: "#ecfaea", paperDim: "#b8d6b4", muted: "#8fb88a", line: "#243b24", lineStrong: "#498f3a", signal: "#72eb54",
    }),
  },
  // 5. Spotify Style (Pedregal)
  {
    order: 5,
    id: "spotify",
    label: "Spotify Style (Pedregal)",
    alias: "Pedregal",
    category: "streaming",
    inspiration: "Spotify · Catálogo de alto contraste",
    description: "Tarjetas densas de alto contraste con acento esmeralda directo.",
    fonts: ["Plus Jakarta Sans", "Inter", "JetBrains Mono"],
    fontsLabel: "Plus Jakarta Sans + Inter + JetBrains Mono",
    displayStack: '"Plus Jakarta Sans", "Inter", system-ui, sans-serif',
    sansStack: '"Inter", system-ui, sans-serif',
    monoStack: '"JetBrains Mono", ui-monospace, monospace',
    googleFontsHref: "https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@600;700;800&display=swap",
    showcaseMode: "dark",
    serifaMood: "moderno",
    defaultTransparency: 4,
    defaultBackground: "solid",
    defaultRadius: "balanced",
    defaultCornerRadius: 42,
    defaultMediaRadius: 32,
    defaultFractalGlass: "tintado",
    defaultBokehMode: "fondo",
    light: makePalette({
      ink: "#f4f6f4", surface: "#ffffff", surface2: "#edf2ee", surface3: "#dfe8e1",
      paper: "#121212", paperDim: "#3a3f3b", muted: "#4f5951", line: "#d6dfd8", lineStrong: "#b1c2b5", signal: "#0e7332",
    }),
    dark: makePalette({
      ink: "#0b0b0b", surface: "#121212", surface2: "#1e1e1e", surface3: "#2a2a2a",
      paper: "#ffffff", paperDim: "#d1d5db", muted: "#a8a8a8", line: "#262626", lineStrong: "#3f3f3f", signal: "#1ed760",
    }),
  },
  // 6. SoundCloud Style (Matorrales)
  {
    order: 6,
    id: "soundcloud",
    label: "SoundCloud Style (Matorrales)",
    alias: "Matorrales",
    category: "streaming",
    inspiration: "SoundCloud · Estudio independiente",
    description: "Energía naranja de forma de onda y sensación de equipo físico.",
    fonts: ["Archivo", "Inter", "Space Mono"],
    fontsLabel: "Archivo + Inter + Space Mono",
    displayStack: '"Archivo", "Inter", system-ui, sans-serif',
    sansStack: '"Inter", system-ui, sans-serif',
    monoStack: '"Space Mono", ui-monospace, monospace',
    googleFontsHref: "https://fonts.googleapis.com/css2?family=Archivo:wght@600;700;800&family=Space+Mono:wght@400;700&display=swap",
    showcaseMode: "light",
    serifaMood: "expresivo",
    defaultTransparency: 6,
    defaultBackground: "editorial-grain",
    defaultRadius: "compact",
    defaultCornerRadius: 18,
    defaultMediaRadius: 14,
    defaultFractalGlass: "arenado",
    defaultBokehMode: "gaussiano",
    light: makePalette({
      ink: "#f5f4f0", surface: "#ffffff", surface2: "#efede6", surface3: "#e4e1d7",
      paper: "#181818", paperDim: "#3d3d3d", muted: "#575757", line: "#dcd9cf", lineStrong: "#bdb9ac", signal: "#ba3e00",
    }),
    dark: makePalette({
      ink: "#111111", surface: "#181818", surface2: "#222222", surface3: "#2e2e2e",
      paper: "#f5f5f5", paperDim: "#cccccc", muted: "#a6a6a6", line: "#2b2b2b", lineStrong: "#444444", signal: "#ff7230",
    }),
  },
  // 7. iOS 27 (Tenancingo)
  {
    order: 7,
    id: "ios-27",
    label: "iOS 27 (Tenancingo)",
    alias: "Tenancingo",
    category: "modern-os",
    inspiration: "Vidrio espacial contemporáneo",
    description: "Refracción Fractal extra clara, radios amplios y tipografía nítida.",
    fonts: ["Plus Jakarta Sans", "Inter", "JetBrains Mono"],
    fontsLabel: "Plus Jakarta Sans + Inter + JetBrains Mono",
    displayStack: '"Plus Jakarta Sans", system-ui, sans-serif',
    sansStack: '"Inter", "Plus Jakarta Sans", system-ui, sans-serif',
    monoStack: '"JetBrains Mono", ui-monospace, monospace',
    googleFontsHref: "https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap",
    showcaseMode: "light",
    serifaMood: "moderno",
    defaultTransparency: 42,
    defaultBackground: "warm-glow",
    defaultRadius: "pill",
    defaultCornerRadius: 100,
    defaultMediaRadius: 88,
    defaultFractalGlass: "extra-claro",
    defaultBokehMode: "fondo",
    refractiveGlass: true,
    light: makePalette({
      ink: "#eef3fb", surface: "#fafcff", surface2: "#e8f0fc", surface3: "#d9e6fa",
      paper: "#0e1726", paperDim: "#324159", muted: "#475873", line: "#cbd8ee", lineStrong: "#9ab3dc", signal: "#0052c2",
    }),
    dark: makePalette({
      ink: "#090e19", surface: "#11192b", surface2: "#1a253d", surface3: "#233252",
      paper: "#f1f6ff", paperDim: "#bfd0ec", muted: "#9ab0d4", line: "#263757", lineStrong: "#415d8f", signal: "#66b0ff",
    }),
  },
  // 8. Android 16 (Bosques)
  {
    order: 8,
    id: "android-16",
    label: "Android 16 (Bosques)",
    alias: "Bosques",
    category: "modern-os",
    inspiration: "Material Expressive dinámico",
    description: "Geometría expresiva con paleta tonal mineral y controles suaves.",
    fonts: ["Outfit", "DM Sans", "Roboto Mono"],
    fontsLabel: "Outfit + DM Sans + Roboto Mono",
    displayStack: '"Outfit", system-ui, sans-serif',
    sansStack: '"DM Sans", "Outfit", system-ui, sans-serif',
    monoStack: '"Roboto Mono", ui-monospace, monospace',
    googleFontsHref: "https://fonts.googleapis.com/css2?family=Outfit:wght@500;600;700&family=DM+Sans:wght@400;500;700&family=Roboto+Mono:wght@400;500&display=swap",
    showcaseMode: "light",
    serifaMood: "moderno",
    defaultTransparency: 10,
    defaultBackground: "tonal",
    defaultRadius: "pill",
    defaultCornerRadius: 84,
    defaultMediaRadius: 68,
    defaultFractalGlass: "esmerilado",
    defaultBokehMode: "fondo",
    light: makePalette({
      ink: "#f3f6f4", surface: "#fbfdfb", surface2: "#e5eee9", surface3: "#d4e3db",
      paper: "#131c17", paperDim: "#36463d", muted: "#475a50", line: "#ceddd4", lineStrong: "#9bb8a8", signal: "#0c694c",
    }),
    dark: makePalette({
      ink: "#0d1411", surface: "#151f1b", surface2: "#1f2d27", surface3: "#2a3b34",
      paper: "#e8f2ec", paperDim: "#baccc2", muted: "#97b0a2", line: "#293b33", lineStrong: "#446154", signal: "#67dfa9",
    }),
  },
  // 9. Nothing OS (Lerma)
  {
    order: 9,
    id: "nothing-os",
    label: "Nothing OS (Lerma)",
    alias: "Lerma",
    category: "modern-os",
    inspiration: "Dot-matrix industrial",
    description: "OLED puro o papel mate, cero sombras ni blur, matriz Silkscreen y rojo #D71921.",
    fonts: ["Silkscreen", "Space Grotesk", "Space Mono"],
    fontsLabel: "Silkscreen + Space Grotesk + Space Mono",
    displayStack: '"Silkscreen", "Space Grotesk", monospace',
    sansStack: '"Space Grotesk", system-ui, sans-serif',
    monoStack: '"Space Mono", ui-monospace, monospace',
    googleFontsHref: "https://fonts.googleapis.com/css2?family=Silkscreen:wght@400;700&family=Space+Grotesk:wght@400;500;700&family=Space+Mono:wght@400;700&display=swap",
    showcaseMode: "dark",
    serifaMood: "tecnico",
    defaultTransparency: 0,
    defaultBackground: "solid",
    defaultRadius: "compact",
    defaultCornerRadius: 12,
    defaultMediaRadius: 12,
    defaultFractalGlass: "antirreflejante",
    defaultBokehMode: "gaussiano",
    flatHardware: true,
    light: makePalette({
      ink: "#f5f5f5", surface: "#ffffff", surface2: "#ebebeb", surface3: "#dedede",
      paper: "#000000", paperDim: "#2e2e2e", muted: "#525252", line: "#d0d0d0", lineStrong: "#000000", signal: "#c4141c",
    }),
    dark: makePalette({
      ink: "#000000", surface: "#111111", surface2: "#1a1a1a", surface3: "#242424",
      paper: "#ffffff", paperDim: "#cccccc", muted: "#a3a3a3", line: "#242424", lineStrong: "#4a4a4a", signal: "#ff525a",
    }),
  },
  // 10. iOS 7 (Villa)
  {
    order: 10,
    id: "ios-7",
    label: "iOS 7 (Villa)",
    alias: "Villa",
    category: "mobile-classic",
    inspiration: "Flat translucency 2013",
    description: "Minimalismo plano con filetes 1px, azul eléctrico limpio y capas esmeriladas.",
    fonts: ["Work Sans", "Inter", "IBM Plex Mono"],
    fontsLabel: "Work Sans + Inter + IBM Plex Mono",
    displayStack: '"Work Sans", system-ui, sans-serif',
    sansStack: '"Work Sans", "Inter", system-ui, sans-serif',
    monoStack: '"IBM Plex Mono", ui-monospace, monospace',
    googleFontsHref: "https://fonts.googleapis.com/css2?family=Work+Sans:wght@300;400;500;600;700&family=IBM+Plex+Mono:wght@400;500&display=swap",
    showcaseMode: "light",
    serifaMood: "moderno",
    defaultTransparency: 24,
    defaultBackground: "solid",
    defaultRadius: "balanced",
    defaultCornerRadius: 70,
    defaultMediaRadius: 56,
    defaultFractalGlass: "esmerilado",
    defaultBokehMode: "gaussiano",
    light: makePalette({
      ink: "#f2f2f7", surface: "#ffffff", surface2: "#f5f5fa", surface3: "#e5e5ea",
      paper: "#111111", paperDim: "#3c3c43", muted: "#54545e", line: "#d1d1d6", lineStrong: "#aeaeb2", signal: "#0056b8",
    }),
    dark: makePalette({
      ink: "#0e0e11", surface: "#19191f", surface2: "#24242c", surface3: "#30303b",
      paper: "#f5f5fa", paperDim: "#c6c6d1", muted: "#a3a3b2", line: "#2f2f39", lineStrong: "#4a4a59", signal: "#5aaaff",
    }),
  },
  // 11. Mac OS X Aqua (Manantiales)
  {
    order: 11,
    id: "macos-x-aqua",
    label: "Mac OS X Aqua (Manantiales)",
    alias: "Manantiales",
    category: "retro-os",
    inspiration: "Pinstripe y cápsulas de cristal Aqua",
    description: "Superficies pinstripe, cápsulas cristalinas y brillo especular Fractal.",
    fonts: ["Nunito Sans", "Inter", "Source Code Pro"],
    fontsLabel: "Nunito Sans + Inter + Source Code Pro",
    displayStack: '"Nunito Sans", system-ui, sans-serif',
    sansStack: '"Nunito Sans", system-ui, sans-serif',
    monoStack: '"Source Code Pro", ui-monospace, monospace',
    googleFontsHref: "https://fonts.googleapis.com/css2?family=Nunito+Sans:wght@400;600;700;800&family=Source+Code+Pro:wght@400;600&display=swap",
    showcaseMode: "light",
    serifaMood: "retro",
    defaultTransparency: 26,
    defaultBackground: "tonal",
    defaultRadius: "pill",
    defaultCornerRadius: 70,
    defaultMediaRadius: 56,
    defaultFractalGlass: "extra-claro",
    defaultBokehMode: "de-lente",
    refractiveGlass: true,
    light: makePalette({
      ink: "#e6ecf3", surface: "#f8fbff", surface2: "#e8eff8", surface3: "#d4e0ee",
      paper: "#141d28", paperDim: "#334254", muted: "#48596d", line: "#becde0", lineStrong: "#8ea8c7", signal: "#1053b0",
    }),
    dark: makePalette({
      ink: "#101721", surface: "#182230", surface2: "#212e40", surface3: "#2b3b52",
      paper: "#edf4fc", paperDim: "#bfd0e3", muted: "#9bb2cc", line: "#2e4058", lineStrong: "#4b668a", signal: "#6bb8ff",
    }),
  },
  // 12. ColorOS 14 (Guerrero)
  {
    order: 12,
    id: "coloros-14",
    label: "ColorOS 14 (Guerrero)",
    alias: "Guerrero",
    category: "modern-os",
    inspiration: "Aquamorphic fluido",
    description: "Paleta acuática serena y tarjetas limpias de jerarquía equilibrada.",
    fonts: ["Manrope", "Inter", "Fira Code"],
    fontsLabel: "Manrope + Inter + Fira Code",
    displayStack: '"Manrope", system-ui, sans-serif',
    sansStack: '"Manrope", "Inter", system-ui, sans-serif',
    monoStack: '"Fira Code", ui-monospace, monospace',
    googleFontsHref: "https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700&family=Fira+Code:wght@400;500&display=swap",
    showcaseMode: "light",
    serifaMood: "moderno",
    defaultTransparency: 12,
    defaultBackground: "tonal",
    defaultRadius: "balanced",
    defaultCornerRadius: 64,
    defaultMediaRadius: 56,
    defaultFractalGlass: "lluvia-cascada",
    defaultBokehMode: "fondo",
    light: makePalette({
      ink: "#f0f7f7", surface: "#ffffff", surface2: "#e5f2f2", surface3: "#d2e8e8",
      paper: "#102022", paperDim: "#2d4548", muted: "#445f63", line: "#c7dfe0", lineStrong: "#8cb8ba", signal: "#09686e",
    }),
    dark: makePalette({
      ink: "#0b1416", surface: "#121f22", surface2: "#1b2d31", surface3: "#253d42",
      paper: "#eaf6f7", paperDim: "#b8d2d5", muted: "#93b5b9", line: "#243b40", lineStrong: "#3e646c", signal: "#56dce4",
    }),
  },
  // 13. EMUI 8 (Malinalco)
  {
    order: 13,
    id: "emui-8",
    label: "EMUI 8 (Malinalco)",
    alias: "Malinalco",
    category: "mobile-classic",
    inspiration: "Ingeniería clara cerúlea",
    description: "Tarjetas ordenadas en azul cerúleo limpio y densidad técnica.",
    fonts: ["Roboto", "Inter", "Roboto Mono"],
    fontsLabel: "Roboto + Inter + Roboto Mono",
    displayStack: '"Roboto", system-ui, sans-serif',
    sansStack: '"Roboto", "Inter", system-ui, sans-serif',
    monoStack: '"Roboto Mono", ui-monospace, monospace',
    googleFontsHref: "https://fonts.googleapis.com/css2?family=Roboto:wght@400;500;700&family=Roboto+Mono:wght@400;500&display=swap",
    showcaseMode: "light",
    serifaMood: "moderno",
    defaultTransparency: 6,
    defaultBackground: "solid",
    defaultRadius: "balanced",
    defaultCornerRadius: 36,
    defaultMediaRadius: 28,
    defaultFractalGlass: "lacado",
    defaultBokehMode: "gaussiano",
    light: makePalette({
      ink: "#f2f5f9", surface: "#ffffff", surface2: "#e8eef5", surface3: "#d7e2ee",
      paper: "#141d29", paperDim: "#364559", muted: "#4c5c70", line: "#cdd9e7", lineStrong: "#95aecb", signal: "#1059a8",
    }),
    dark: makePalette({
      ink: "#0d131a", surface: "#151e29", surface2: "#1e2b3a", surface3: "#28394d",
      paper: "#edf3fa", paperDim: "#becde0", muted: "#99aec7", line: "#29394d", lineStrong: "#486382", signal: "#66b2ff",
    }),
  },
  // 14. Windows XP Luna (Teneria)
  {
    order: 14,
    id: "windows-xp",
    label: "Windows XP Luna (Teneria)",
    alias: "Teneria",
    category: "retro-os",
    inspiration: "Escritorio Luna 2001",
    description: "Beige clásico Luna, bordes cobalto definidos y tacto 2001.",
    fonts: ["Noto Sans", "Tahoma", "Courier Prime"],
    fontsLabel: "Noto Sans + Tahoma + Courier Prime",
    displayStack: '"Noto Sans", Tahoma, system-ui, sans-serif',
    sansStack: 'Tahoma, "Noto Sans", system-ui, sans-serif',
    monoStack: '"Courier Prime", ui-monospace, monospace',
    googleFontsHref: "https://fonts.googleapis.com/css2?family=Noto+Sans:wght@400;600;700&family=Courier+Prime:wght@400;700&display=swap",
    showcaseMode: "light",
    serifaMood: "retro",
    defaultTransparency: 2,
    defaultBackground: "solid",
    defaultRadius: "compact",
    defaultCornerRadius: 25,
    defaultMediaRadius: 16,
    defaultFractalGlass: "lacado",
    defaultBokehMode: "gaussiano",
    beveledBorders: true,
    light: makePalette({
      ink: "#ece9d8", surface: "#fcfbf6", surface2: "#ece9d8", surface3: "#dfd9c3",
      paper: "#141a24", paperDim: "#323d4f", muted: "#4a5568", line: "#b9c4d6", lineStrong: "#245edb", signal: "#1c52c7",
    }),
    dark: makePalette({
      ink: "#111622", surface: "#192133", surface2: "#222d45", surface3: "#2c3a59",
      paper: "#f1f4fa", paperDim: "#c3cde0", muted: "#9aa9c7", line: "#2f3e5e", lineStrong: "#5983db", signal: "#72a7ff",
    }),
  },
  // 15. GNOME / Catppuccin (Zitacuaro)
  {
    order: 15,
    id: "catppuccin-gnome",
    label: "GNOME / Catppuccin (Zitacuaro)",
    alias: "Zitacuaro",
    category: "modern-os",
    inspiration: "Catppuccin Latte & Mocha",
    description: "Paleta pastel Catppuccin oficial sobre paneles limpios Libadwaita.",
    fonts: ["Cantarell", "Inter", "JetBrains Mono"],
    fontsLabel: "Cantarell + Inter + JetBrains Mono",
    displayStack: '"Cantarell", "Inter", system-ui, sans-serif',
    sansStack: '"Inter", "Cantarell", system-ui, sans-serif',
    monoStack: '"JetBrains Mono", ui-monospace, monospace',
    googleFontsHref: "https://fonts.googleapis.com/css2?family=Cantarell:wght@400;700&family=JetBrains+Mono:wght@400;500&display=swap",
    showcaseMode: "dark",
    serifaMood: "tecnico",
    defaultTransparency: 8,
    defaultBackground: "tonal",
    defaultRadius: "balanced",
    defaultCornerRadius: 48,
    defaultMediaRadius: 36,
    defaultFractalGlass: "opalino",
    defaultBokehMode: "fondo",
    light: makePalette({
      ink: "#eff1f5", surface: "#fcfcfe", surface2: "#e6e9ef", surface3: "#dce0e8",
      paper: "#2c2f42", paperDim: "#4c4f69", muted: "#595d78", line: "#ccd0da", lineStrong: "#9ca0b0", signal: "#7229d6",
    }),
    dark: makePalette({
      ink: "#181825", surface: "#1e1e2e", surface2: "#28283d", surface3: "#313244",
      paper: "#cdd6f4", paperDim: "#bac2de", muted: "#a6adc8", line: "#313244", lineStrong: "#585b70", signal: "#cba6f7",
    }),
  },
  // 16. OpenCode TUI (Cienega)
  {
    order: 16,
    id: "opencode-tui",
    label: "OpenCode TUI (Cienega)",
    alias: "Cienega",
    category: "tui",
    inspiration: "Terminal TUI moderna",
    description: "Rejilla monoespaciada 0px y barras de estado [STATUS].",
    fonts: ["JetBrains Mono", "IBM Plex Mono", "Fira Code"],
    fontsLabel: "JetBrains Mono + IBM Plex Mono + Fira Code",
    displayStack: '"JetBrains Mono", ui-monospace, monospace',
    sansStack: '"IBM Plex Mono", "JetBrains Mono", ui-monospace, monospace',
    monoStack: '"Fira Code", "JetBrains Mono", ui-monospace, monospace',
    googleFontsHref: "https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;600;700&family=IBM+Plex+Mono:wght@400;500&family=Fira+Code:wght@400;500&display=swap",
    showcaseMode: "dark",
    serifaMood: "tecnico",
    defaultTransparency: 0,
    defaultBackground: "solid",
    defaultRadius: "compact",
    defaultCornerRadius: 0,
    defaultMediaRadius: 0,
    defaultFractalGlass: "enrejado",
    defaultBokehMode: "selectivo",
    tuiMode: true,
    flatHardware: true,
    light: makePalette({
      ink: "#f4f5f0", surface: "#fcfdf9", surface2: "#e8eae2", surface3: "#dadcd2",
      paper: "#111411", paperDim: "#2d352d", muted: "#475247", line: "#bcc2b6", lineStrong: "#2c382c", signal: "#146346",
    }),
    dark: makePalette({
      ink: "#0b0e12", surface: "#11161d", surface2: "#18202a", surface3: "#212c39",
      paper: "#e6edf3", paperDim: "#b6c4d4", muted: "#8ea1b8", line: "#263242", lineStrong: "#4b627d", signal: "#4fd6a8",
    }),
  },
  // 17. Macintosh System 1 (Trinidad)
  {
    order: 17,
    id: "mac-system-1",
    label: "Macintosh System 1 (Trinidad)",
    alias: "Trinidad",
    category: "retro-os",
    inspiration: "Macintosh 1984 · 1-bit",
    description: "Contraste binario 1-bit, bordes 2px puros y sombra sólida.",
    fonts: ["Pixelify Sans", "VT323", "Silkscreen"],
    fontsLabel: "Pixelify Sans + VT323 + Silkscreen",
    displayStack: '"Pixelify Sans", "VT323", monospace',
    sansStack: '"VT323", "Pixelify Sans", monospace',
    monoStack: '"Silkscreen", ui-monospace, monospace',
    googleFontsHref: "https://fonts.googleapis.com/css2?family=Pixelify+Sans:wght@500;700&family=VT323&family=Silkscreen:wght@400;700&display=swap",
    showcaseMode: "light",
    serifaMood: "retro",
    defaultTransparency: 0,
    defaultBackground: "solid",
    defaultRadius: "compact",
    defaultCornerRadius: 0,
    defaultMediaRadius: 0,
    defaultFractalGlass: "serigrafiado",
    defaultBokehMode: "gaussiano",
    flatHardware: true,
    light: makePalette({
      ink: "#f0f0f0", surface: "#ffffff", surface2: "#e8e8e8", surface3: "#dcdcdc",
      paper: "#000000", paperDim: "#222222", muted: "#444444", line: "#000000", lineStrong: "#000000", signal: "#000000",
    }),
    dark: makePalette({
      ink: "#000000", surface: "#0d0d0d", surface2: "#1a1a1a", surface3: "#262626",
      paper: "#ffffff", paperDim: "#dcdcdc", muted: "#b5b5b5", line: "#ffffff", lineStrong: "#ffffff", signal: "#ffffff",
    }),
  },
  // 18. Windows 95 (Ixtapita)
  {
    order: 18,
    id: "windows-95",
    label: "Windows 95 (Ixtapita)",
    alias: "Ixtapita",
    category: "retro-os",
    inspiration: "Escritorio Win95 clásico",
    description: "Superficies #D4D0C8 con bisel 3D clásico y azul #000080.",
    fonts: ["Work Sans", "Noto Sans", "Courier Prime"],
    fontsLabel: "Work Sans + Noto Sans + Courier Prime",
    displayStack: '"Work Sans", "Noto Sans", system-ui, sans-serif',
    sansStack: '"Noto Sans", "Work Sans", system-ui, sans-serif',
    monoStack: '"Courier Prime", ui-monospace, monospace',
    googleFontsHref: "https://fonts.googleapis.com/css2?family=Work+Sans:wght@500;700&family=Noto+Sans:wght@400;600&family=Courier+Prime:wght@400;700&display=swap",
    showcaseMode: "light",
    serifaMood: "retro",
    defaultTransparency: 0,
    defaultBackground: "solid",
    defaultRadius: "compact",
    defaultCornerRadius: 0,
    defaultMediaRadius: 0,
    defaultFractalGlass: "estuco",
    defaultBokehMode: "gaussiano",
    beveledBorders: true,
    light: makePalette({
      ink: "#c0c0c0", surface: "#e4e2dc", surface2: "#d4d0c8", surface3: "#c3bfb6",
      paper: "#000000", paperDim: "#202020", muted: "#3f3f3f", line: "#808080", lineStrong: "#000080", signal: "#000080",
    }),
    dark: makePalette({
      ink: "#15191f", surface: "#202630", surface2: "#2a3240", surface3: "#354052",
      paper: "#f0f2f5", paperDim: "#c5ccd6", muted: "#9ca8b8", line: "#49566b", lineStrong: "#7896c8", signal: "#7fa8ff",
    }),
  },
  // 19. BeOS (Acapulco) — Desambiguación obligatoria
  {
    order: 19,
    id: "beos",
    label: "BeOS (Acapulco)",
    alias: "Acapulco",
    category: "retro-os",
    inspiration: "BeOS R5 · Acero industrial y pestaña amarilla",
    description: "Acero limpio con pestaña superior amarilla BeOS y geometría directa.",
    fonts: ["Archivo", "DM Sans", "Space Mono"],
    fontsLabel: "Archivo + DM Sans + Space Mono",
    displayStack: '"Archivo", system-ui, sans-serif',
    sansStack: '"DM Sans", "Archivo", system-ui, sans-serif',
    monoStack: '"Space Mono", ui-monospace, monospace',
    googleFontsHref: "https://fonts.googleapis.com/css2?family=Archivo:wght@600;700&family=DM+Sans:wght@400;500;700&family=Space+Mono:wght@400;700&display=swap",
    showcaseMode: "light",
    serifaMood: "retro",
    defaultTransparency: 2,
    defaultBackground: "solid",
    defaultRadius: "compact",
    defaultCornerRadius: 5,
    defaultMediaRadius: 4,
    defaultFractalGlass: "martele-fino",
    defaultBokehMode: "gaussiano",
    beveledBorders: true,
    light: makePalette({
      ink: "#dcdcdc", surface: "#f4f4f2", surface2: "#e4e4e0", surface3: "#d4d4cf",
      paper: "#141414", paperDim: "#333333", muted: "#4d4d4d", line: "#a8a8a2", lineStrong: "#5e5e58", signal: "#8a5a00",
    }),
    dark: makePalette({
      ink: "#16171a", surface: "#202226", surface2: "#2a2d33", surface3: "#353940",
      paper: "#f2f3f5", paperDim: "#c8cbd1", muted: "#a3a7b0", line: "#3e424a", lineStrong: "#c79a26", signal: "#ffd24d",
    }),
  },
  // 20. Windows Vista / 7 (Tonatico)
  {
    order: 20,
    id: "windows-aero",
    label: "Windows Vista / 7 (Tonatico)",
    alias: "Tonatico",
    category: "retro-os",
    inspiration: "Windows Aero Glass",
    description: "Cristal celeste refractado con motor Fractal y reflejo especular Aero.",
    fonts: ["Open Sans", "Segoe UI", "Inconsolata"],
    fontsLabel: "Open Sans + Segoe UI + Inconsolata",
    displayStack: '"Open Sans", "Segoe UI", system-ui, sans-serif',
    sansStack: '"Segoe UI", "Open Sans", system-ui, sans-serif',
    monoStack: '"Inconsolata", ui-monospace, monospace',
    googleFontsHref: "https://fonts.googleapis.com/css2?family=Open+Sans:wght@400;600;700&family=Inconsolata:wght@400;600&display=swap",
    showcaseMode: "light",
    serifaMood: "moderno",
    defaultTransparency: 38,
    defaultBackground: "warm-glow",
    defaultRadius: "balanced",
    defaultCornerRadius: 34,
    defaultMediaRadius: 24,
    defaultFractalGlass: "acanalado",
    defaultBokehMode: "de-lente",
    refractiveGlass: true,
    light: makePalette({
      ink: "#ddebf7", surface: "#f5faff", surface2: "#e1effb", surface3: "#cde2f5",
      paper: "#0f2030", paperDim: "#2d455c", muted: "#435d75", line: "#adcce6", lineStrong: "#649ad1", signal: "#0b5ba8",
    }),
    dark: makePalette({
      ink: "#091521", surface: "#102133", surface2: "#182f47", surface3: "#213f5e",
      paper: "#eef6ff", paperDim: "#bdd4eb", muted: "#95b4d4", line: "#274769", lineStrong: "#4e84bd", signal: "#6bc2ff",
    }),
  },
  // 21. iPhone OS 1 (Coatepec)
  {
    order: 21,
    id: "iphone-os-1",
    label: "iPhone OS 1 (Coatepec)",
    alias: "Coatepec",
    category: "mobile-classic",
    inspiration: "Listas agrupadas 2007",
    description: "Listas agrupadas en gris azulado con acento brillante clásico.",
    fonts: ["Inter", "DM Sans", "IBM Plex Mono"],
    fontsLabel: "Inter + DM Sans + IBM Plex Mono",
    displayStack: '"Inter", system-ui, sans-serif',
    sansStack: '"DM Sans", "Inter", system-ui, sans-serif',
    monoStack: '"IBM Plex Mono", ui-monospace, monospace',
    googleFontsHref: "https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;600;700&family=IBM+Plex+Mono:wght@400;500&display=swap",
    showcaseMode: "light",
    serifaMood: "retro",
    defaultTransparency: 6,
    defaultBackground: "tonal",
    defaultRadius: "balanced",
    defaultCornerRadius: 60,
    defaultMediaRadius: 48,
    defaultFractalGlass: "lacado",
    defaultBokehMode: "gaussiano",
    light: makePalette({
      ink: "#cbd2d8", surface: "#ffffff", surface2: "#eef2f5", surface3: "#dfe6ec",
      paper: "#121a24", paperDim: "#334254", muted: "#4b5a6b", line: "#b6c2ce", lineStrong: "#6d84a2", signal: "#1c4ea6",
    }),
    dark: makePalette({
      ink: "#10151c", surface: "#18202b", surface2: "#222c3b", surface3: "#2c394d",
      paper: "#edf3fa", paperDim: "#c0cddb", muted: "#99abbf", line: "#304057", lineStrong: "#59759c", signal: "#72b0ff",
    }),
  },
  // 22. webOS Palm (Madero) — Desambiguación obligatoria
  {
    order: 22,
    id: "webos",
    label: "webOS Palm (Madero)",
    alias: "Madero",
    category: "mobile-classic",
    inspiration: "Palm Pre webOS · Tarjetas flotantes",
    description: "Tarjetas redondeadas fluidas sobre carbón cálido con brillo ámbar Palm.",
    fonts: ["Montserrat", "Inter", "Fira Code"],
    fontsLabel: "Montserrat + Inter + Fira Code",
    displayStack: '"Montserrat", system-ui, sans-serif',
    sansStack: '"Inter", "Montserrat", system-ui, sans-serif',
    monoStack: '"Fira Code", ui-monospace, monospace',
    googleFontsHref: "https://fonts.googleapis.com/css2?family=Montserrat:wght@500;600;700&family=Fira+Code:wght@400;500&display=swap",
    showcaseMode: "dark",
    serifaMood: "moderno",
    defaultTransparency: 10,
    defaultBackground: "warm-glow",
    defaultRadius: "pill",
    defaultCornerRadius: 68,
    defaultMediaRadius: 56,
    defaultFractalGlass: "burbuja",
    defaultBokehMode: "fondo",
    light: makePalette({
      ink: "#f3f1ec", surface: "#ffffff", surface2: "#eae7df", surface3: "#ddd8cc",
      paper: "#1a1917", paperDim: "#3d3a35", muted: "#57534c", line: "#d4cec2", lineStrong: "#a69c88", signal: "#9a4f00",
    }),
    dark: makePalette({
      ink: "#111214", surface: "#1a1c20", surface2: "#24272c", surface3: "#30343b",
      paper: "#f5f4f0", paperDim: "#cbc9c2", muted: "#a4a199", line: "#2f333a", lineStrong: "#525864", signal: "#ffad42",
    }),
  },
  // 23. Windows Phone Frutiger Metro (Cerrito)
  {
    order: 23,
    id: "windows-phone-metro",
    label: "Windows Phone Frutiger Metro (Cerrito)",
    alias: "Cerrito",
    category: "mobile-classic",
    inspiration: "Live Tiles Metro · Tipografía monumental",
    description: "Geometría 0px, títulos en minúscula y cero sombras.",
    fonts: ["Oswald", "Work Sans", "Roboto Mono"],
    fontsLabel: "Oswald + Work Sans + Roboto Mono",
    displayStack: '"Oswald", "Work Sans", system-ui, sans-serif',
    sansStack: '"Work Sans", system-ui, sans-serif',
    monoStack: '"Roboto Mono", ui-monospace, monospace',
    googleFontsHref: "https://fonts.googleapis.com/css2?family=Oswald:wght@400;500;600&family=Work+Sans:wght@400;500;600&family=Roboto+Mono:wght@400;500&display=swap",
    showcaseMode: "dark",
    serifaMood: "expresivo",
    defaultTransparency: 0,
    defaultBackground: "solid",
    defaultRadius: "compact",
    defaultCornerRadius: 0,
    defaultMediaRadius: 0,
    defaultFractalGlass: "antirreflejante",
    defaultBokehMode: "gaussiano",
    flatHardware: true,
    light: makePalette({
      ink: "#f4f4f4", surface: "#ffffff", surface2: "#eaeaea", surface3: "#dcdcdc",
      paper: "#0a0a0a", paperDim: "#2e2e2e", muted: "#525252", line: "#cccccc", lineStrong: "#00699c", signal: "#006399",
    }),
    dark: makePalette({
      ink: "#000000", surface: "#0d0d0d", surface2: "#181818", surface3: "#242424",
      paper: "#ffffff", paperDim: "#d4d4d4", muted: "#a6a6a6", line: "#262626", lineStrong: "#1ba1e2", signal: "#39c0ff",
    }),
  },
  // 24. Android 5.0 Lollipop (Quiroga)
  {
    order: 24,
    id: "android-lollipop",
    label: "Android 5.0 Lollipop (Quiroga)",
    alias: "Quiroga",
    category: "mobile-classic",
    inspiration: "Material Design 1.0",
    description: "Papel táctil con sombras z-elevation marcadas y acento índigo/teal.",
    fonts: ["Roboto", "Noto Sans", "Roboto Mono"],
    fontsLabel: "Roboto + Noto Sans + Roboto Mono",
    displayStack: '"Roboto", system-ui, sans-serif',
    sansStack: '"Roboto", "Noto Sans", system-ui, sans-serif',
    monoStack: '"Roboto Mono", ui-monospace, monospace',
    googleFontsHref: "https://fonts.googleapis.com/css2?family=Roboto:wght@400;500;700&family=Roboto+Mono:wght@400;500&display=swap",
    showcaseMode: "light",
    serifaMood: "moderno",
    defaultTransparency: 2,
    defaultBackground: "solid",
    defaultRadius: "compact",
    defaultCornerRadius: 16,
    defaultMediaRadius: 12,
    defaultFractalGlass: "laminado-tela-papel",
    defaultBokehMode: "gaussiano",
    light: makePalette({
      ink: "#eeeeee", surface: "#ffffff", surface2: "#f5f5f5", surface3: "#e0e0e0",
      paper: "#141414", paperDim: "#3b3b3b", muted: "#575757", line: "#d8d8d8", lineStrong: "#9e9e9e", signal: "#283593",
    }),
    dark: makePalette({
      ink: "#121212", surface: "#1e1e1e", surface2: "#282828", surface3: "#333333",
      paper: "#f5f5f5", paperDim: "#c9c9c9", muted: "#a3a3a3", line: "#303030", lineStrong: "#575757", signal: "#4dd0e1",
    }),
  },
  // 25. Arch + KDE Plasma (Janitzio)
  {
    order: 25,
    id: "arch-kde",
    label: "Arch + KDE Plasma (Janitzio)",
    alias: "Janitzio",
    category: "modern-os",
    inspiration: "KDE Breeze + Arch #1793D1",
    description: "Precisión Breeze con cian Arch y separación limpia de paneles.",
    fonts: ["Noto Sans", "Plus Jakarta Sans", "JetBrains Mono"],
    fontsLabel: "Noto Sans + Plus Jakarta Sans + JetBrains Mono",
    displayStack: '"Plus Jakarta Sans", "Noto Sans", system-ui, sans-serif',
    sansStack: '"Noto Sans", "Inter", system-ui, sans-serif',
    monoStack: '"JetBrains Mono", ui-monospace, monospace',
    googleFontsHref: "https://fonts.googleapis.com/css2?family=Noto+Sans:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@600;700&family=JetBrains+Mono:wght@400;500&display=swap",
    showcaseMode: "dark",
    serifaMood: "tecnico",
    defaultTransparency: 12,
    defaultBackground: "tonal",
    defaultRadius: "balanced",
    defaultCornerRadius: 30,
    defaultMediaRadius: 24,
    defaultFractalGlass: "esmerilado",
    defaultBokehMode: "fondo",
    light: makePalette({
      ink: "#eff0f1", surface: "#fcfcfc", surface2: "#e8eaec", surface3: "#d9dde0",
      paper: "#181d22", paperDim: "#36404a", muted: "#4d5966", line: "#c7ced4", lineStrong: "#7fa6c2", signal: "#0e6694",
    }),
    dark: makePalette({
      ink: "#14181d", surface: "#1b2027", surface2: "#232a33", surface3: "#2d3642",
      paper: "#eff0f1", paperDim: "#c2cbd4", muted: "#98a6b5", line: "#313b47", lineStrong: "#4e6278", signal: "#4cc2ff",
    }),
  },
  // 26. Teletext / CRT (Reforma)
  {
    order: 26,
    id: "teletext-crt",
    label: "Teletext / CRT (Reforma)",
    alias: "Reforma",
    category: "tui",
    inspiration: "Monitor broadcast de fósforo",
    description: "Fósforo de alta visibilidad, scanlines opcionales y tipografía pixel.",
    fonts: ["Press Start 2P", "VT323", "Share Tech Mono"],
    fontsLabel: "Press Start 2P + VT323 + Share Tech Mono",
    displayStack: '"Press Start 2P", "VT323", monospace',
    sansStack: '"VT323", "Share Tech Mono", monospace',
    monoStack: '"Share Tech Mono", ui-monospace, monospace',
    googleFontsHref: "https://fonts.googleapis.com/css2?family=Press+Start+2P&family=VT323&family=Share+Tech+Mono&display=swap",
    showcaseMode: "dark",
    serifaMood: "retro",
    defaultTransparency: 0,
    defaultBackground: "solid",
    defaultRadius: "compact",
    defaultCornerRadius: 0,
    defaultMediaRadius: 0,
    defaultFractalGlass: "crackelado",
    defaultBokehMode: "movimiento",
    tuiMode: true,
    crtScanlines: true,
    flatHardware: true,
    light: makePalette({
      ink: "#f2f5e6", surface: "#fafcf2", surface2: "#e6ecd4", surface3: "#d7e0bc",
      paper: "#111b0d", paperDim: "#283b20", muted: "#3f5734", line: "#a8b88d", lineStrong: "#1f5e16", signal: "#166111",
    }),
    dark: makePalette({
      ink: "#050907", surface: "#0b120e", surface2: "#121e17", surface3: "#1a2b21",
      paper: "#e6ff70", paperDim: "#b8e678", muted: "#8cd496", line: "#23472c", lineStrong: "#4ae868", signal: "#4dff75",
    }),
  },
  // 27. Deezer Style (Tampico)
  {
    order: 27,
    id: "deezer",
    label: "Deezer Style (Tampico)",
    alias: "Tampico",
    category: "streaming",
    inspiration: "Deezer · Púrpura eléctrico",
    description: "Negro profundo de alto impacto con acento púrpura #A238FF y titulares audaces.",
    fonts: ["Syne", "Plus Jakarta Sans", "Space Mono"],
    fontsLabel: "Syne + Plus Jakarta Sans + Space Mono",
    displayStack: '"Syne", "Plus Jakarta Sans", system-ui, sans-serif',
    sansStack: '"Plus Jakarta Sans", "Inter", system-ui, sans-serif',
    monoStack: '"Space Mono", ui-monospace, monospace',
    googleFontsHref: "https://fonts.googleapis.com/css2?family=Syne:wght@600;700;800&family=Plus+Jakarta+Sans:wght@400;500;600;700&family=Space+Mono:wght@400;700&display=swap",
    showcaseMode: "dark",
    serifaMood: "expresivo",
    defaultTransparency: 6,
    defaultBackground: "warm-glow",
    defaultRadius: "balanced",
    defaultCornerRadius: 48,
    defaultMediaRadius: 42,
    defaultFractalGlass: "diacroico",
    defaultBokehMode: "de-lente",
    light: makePalette({
      ink: "#f7f4fb", surface: "#ffffff", surface2: "#f0e8fa", surface3: "#e2d4f5",
      paper: "#140f1c", paperDim: "#392d4d", muted: "#53446b", line: "#dacbe8", lineStrong: "#a982db", signal: "#7a1ed6",
    }),
    dark: makePalette({
      ink: "#0c0a10", surface: "#14111a", surface2: "#1e1a27", surface3: "#2a2436",
      paper: "#faf7ff", paperDim: "#d1c5e3", muted: "#a998c2", line: "#2f273d", lineStrong: "#59447a", signal: "#c07dff",
    }),
  },
  // 28. FL Studio (Altamira)
  {
    order: 28,
    id: "fl-studio",
    label: "FL Studio (Altamira)",
    alias: "Altamira",
    category: "studio",
    inspiration: "DAW FL Studio · Consola grafito",
    description: "Rack de producción musical en pizarra técnica con acento naranja DAW.",
    fonts: ["Barlow Condensed", "Barlow", "JetBrains Mono"],
    fontsLabel: "Barlow Condensed + Barlow + JetBrains Mono",
    displayStack: '"Barlow Condensed", "Barlow", system-ui, sans-serif',
    sansStack: '"Barlow", "Inter", system-ui, sans-serif',
    monoStack: '"JetBrains Mono", ui-monospace, monospace',
    googleFontsHref: "https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@600;700&family=Barlow:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap",
    showcaseMode: "dark",
    serifaMood: "tecnico",
    defaultTransparency: 4,
    defaultBackground: "solid",
    defaultRadius: "compact",
    defaultCornerRadius: 16,
    defaultMediaRadius: 12,
    defaultFractalGlass: "martillado",
    defaultBokehMode: "selectivo",
    beveledBorders: true,
    light: makePalette({
      ink: "#eceff2", surface: "#f9fafb", surface2: "#e3e7ec", surface3: "#d4dae2",
      paper: "#161b21", paperDim: "#36404d", muted: "#4d5968", line: "#c4cdd6", lineStrong: "#788899", signal: "#b54800",
    }),
    dark: makePalette({
      ink: "#1c2228", surface: "#242c34", surface2: "#2d3741", surface3: "#384450",
      paper: "#f0f4f8", paperDim: "#c3ced9", muted: "#9aaab8", line: "#3e4b59", lineStrong: "#5f7185", signal: "#ff9b42",
    }),
  },
  // 29. Framer (Chiapas)
  {
    order: 29,
    id: "framer",
    label: "Framer (Chiapas)",
    alias: "Chiapas",
    category: "studio",
    inspiration: "Framer · Retícula interactiva",
    description: "Superficies de precisión para diseño interactivo y azul eléctrico #0099FF.",
    fonts: ["Space Grotesk", "Inter", "JetBrains Mono"],
    fontsLabel: "Space Grotesk + Inter + JetBrains Mono",
    displayStack: '"Space Grotesk", "Inter", system-ui, sans-serif',
    sansStack: '"Inter", system-ui, sans-serif',
    monoStack: '"JetBrains Mono", ui-monospace, monospace',
    googleFontsHref: "https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;600;700&family=JetBrains+Mono:wght@400;500&display=swap",
    showcaseMode: "dark",
    serifaMood: "moderno",
    defaultTransparency: 12,
    defaultBackground: "editorial-grain",
    defaultRadius: "balanced",
    defaultCornerRadius: 46,
    defaultMediaRadius: 38,
    defaultFractalGlass: "fundido-molde",
    defaultBokehMode: "miniatura",
    light: makePalette({
      ink: "#f5f7fa", surface: "#ffffff", surface2: "#edf1f7", surface3: "#dfe6f0",
      paper: "#0f141c", paperDim: "#334052", muted: "#4b5a6e", line: "#d4dde8", lineStrong: "#9ab3d1", signal: "#005ec4",
    }),
    dark: makePalette({
      ink: "#090a0d", surface: "#12141a", surface2: "#1b1e26", surface3: "#252934",
      paper: "#f5f7fb", paperDim: "#c6cedb", muted: "#9ba6b8", line: "#272c38", lineStrong: "#444e63", signal: "#4db8ff",
    }),
  },
  // 30. Apple Music style (Veracruz)
  {
    order: 30,
    id: "apple-music",
    label: "Apple Music style (Veracruz)",
    alias: "Veracruz",
    category: "streaming",
    inspiration: "Apple Music · Portadas protagonistas y acento carmesí",
    description: "Cristalización limpia, acento carmesí verificado y tipografía editorial moderna.",
    fonts: ["Instrument Serif", "DM Sans", "IBM Plex Mono"],
    fontsLabel: "Instrument Serif + DM Sans + IBM Plex Mono",
    displayStack: '"Instrument Serif", Georgia, serif',
    sansStack: '"DM Sans", "Inter", system-ui, sans-serif',
    monoStack: '"IBM Plex Mono", ui-monospace, monospace',
    googleFontsHref: "https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=DM+Sans:wght@400;500;600;700&family=IBM+Plex+Mono:wght@400;500&display=swap",
    showcaseMode: "light",
    serifaMood: "editorial",
    defaultTransparency: 28,
    defaultBackground: "warm-glow",
    defaultRadius: "pill",
    defaultCornerRadius: 78,
    defaultMediaRadius: 68,
    defaultFractalGlass: "espejo-antiguo",
    defaultBokehMode: "fondo",
    refractiveGlass: true,
    light: makePalette({
      ink: "#f8f4f5", surface: "#ffffff", surface2: "#f5ecef", surface3: "#ebe0e3",
      paper: "#171214", paperDim: "#403338", muted: "#5c4a50", line: "#e3d5d9", lineStrong: "#c7a3ad", signal: "#c41230",
    }),
    dark: makePalette({
      ink: "#100d0f", surface: "#1a1518", surface2: "#251e22", surface3: "#32282d",
      paper: "#faf5f7", paperDim: "#d4c3c9", muted: "#b09ca3", line: "#362b30", lineStrong: "#5e4952", signal: "#ff667d",
    }),
  },
];

export const CANONICAL_PRESETS = ALL_THEME_PRESETS;
export const UI_PRESETS = ALL_THEME_PRESETS;
export const RADIO_PRESETS = ALL_THEME_PRESETS.slice(0, 6);
export const NOSTALGIA_PRESETS = ALL_THEME_PRESETS.slice(6);

export const LEGACY_PRESET_ALIASES: Readonly<Record<string, CanonicalPresetId>> = {
  editorial: "editorial-clasico",
  "material-you": "nintendo-wii",
  "material-you-expressive": "nintendo-wii",
  "liquid-glass": "nintendo-gamecube",
  nothing: "xbox-original",
  portales: "editorial-clasico",
  metepec: "nintendo-wii",
  ixtapan: "nintendo-gamecube",
  toluca: "xbox-original",
  pedregal: "spotify",
  matorrales: "soundcloud",
  tenancingo: "ios-27",
  bosques: "android-16",
  lerma: "nothing-os",
  villa: "ios-7",
  manantiales: "macos-x-aqua",
  guerrero: "coloros-14",
  malinalco: "emui-8",
  teneria: "windows-xp",
  zitacuaro: "catppuccin-gnome",
  cienega: "opencode-tui",
  trinidad: "mac-system-1",
  ixtapita: "windows-95",
  acapulco: "beos",
  tonatico: "windows-aero",
  coatepec: "iphone-os-1",
  madero: "webos",
  cerrito: "windows-phone-metro",
  quiroga: "android-lollipop",
  janitzio: "arch-kde",
  reforma: "teletext-crt",
  tampico: "deezer",
  altamira: "fl-studio",
  chiapas: "framer",
  veracruz: "apple-music",
};

export function resolvePresetId(id: string | null | undefined): CanonicalPresetId {
  if (!id) return "editorial-clasico";
  const key = id.trim().toLowerCase();
  if (ALL_THEME_PRESETS.some((p) => p.id === key)) return key as CanonicalPresetId;
  return LEGACY_PRESET_ALIASES[key] ?? "editorial-clasico";
}

export function findThemePreset(id: string | null | undefined): ThemePresetMeta {
  const resolved = resolvePresetId(id);
  return ALL_THEME_PRESETS.find((p) => p.id === resolved) ?? ALL_THEME_PRESETS[0];
}

export function presetShowcaseMode(id: string): ResolvedMode {
  return findThemePreset(id).showcaseMode;
}

export function presetCornerRadius(id: string): number {
  return findThemePreset(id).defaultCornerRadius;
}

export function presetMediaRadius(id: string): number {
  return findThemePreset(id).defaultMediaRadius;
}

export const CURATED_ACCENTS = [
  { name: "Naranja Freqüencia", hex: "#E85D04" },
  { name: "Cian Wii", hex: "#0077B6" },
  { name: "Índigo GameCube", hex: "#5B3CC4" },
  { name: "Verde Xbox", hex: "#1F7A1F" },
  { name: "Rojo Nothing", hex: "#D71921" },
  { name: "Púrpura Deezer", hex: "#7A1ED6" },
  { name: "Carmesí Veracruz", hex: "#C41230" },
] as const;

export const DEFAULT_CUSTOMIZATION: UiCustomization = {
  themePref: "auto",
  preset: "editorial-clasico",
  fontPreset: "theme-default",
  serifaKitId: null,
  accentHex: null,
  transparency: 8,
  backgroundStyle: "editorial-grain",
  radiusScale: "balanced",
  cornerRadius: 42,
  mediaRadius: 36,
  magneticCursor: true,
  fractalEnabled: false,
  fractalGlass: "extra-claro",
  fractalChroma: 16,
  fractalStraw: 35,
  bokehEnabled: false,
  bokehMode: "fondo",
  bokehRadius: 16,
  bokehLowPower: false,
  autoSafeContrast: true,
};

export const CUSTOMIZATION_STORAGE_KEY = "nostalgia_ui_theme_v31";
export const LEGACY_STORAGE_KEY = "fq_ui_custom_v3";

export function migrateLegacyCustomization(raw: unknown): UiCustomization {
  if (!raw || typeof raw !== "object") return DEFAULT_CUSTOMIZATION;
  const obj = raw as Partial<UiCustomization> & { preset?: string; fontPairing?: string };
  const resolvedPreset = resolvePresetId(obj.preset);
  const presetMeta = findThemePreset(resolvedPreset);
  const fontPresetRaw = obj.fontPreset;
  const fontPreset: FontPresetId =
    fontPresetRaw === "theme-default"
      ? "theme-default"
      : typeof fontPresetRaw === "string" && ALL_THEME_PRESETS.some((p) => p.id === fontPresetRaw)
        ? (fontPresetRaw as CanonicalPresetId)
        : "theme-default";

  const cornerRadius =
    typeof obj.cornerRadius === "number" && Number.isFinite(obj.cornerRadius)
      ? clamp(Math.round(obj.cornerRadius), 0, 100)
      : obj.radiusScale === "compact"
        ? 18
        : obj.radiusScale === "pill"
          ? 72
          : DEFAULT_CUSTOMIZATION.cornerRadius;

  const mediaRadius =
    typeof obj.mediaRadius === "number" && Number.isFinite(obj.mediaRadius)
      ? clamp(Math.round(obj.mediaRadius), 0, 100)
      : Math.max(0, Math.round(cornerRadius * 0.85));

  return {
    themePref:
      obj.themePref === "light" || obj.themePref === "dark" || obj.themePref === "auto"
        ? obj.themePref
        : DEFAULT_CUSTOMIZATION.themePref,
    preset: resolvedPreset,
    fontPreset,
    serifaKitId:
      typeof obj.serifaKitId === "string" && SERIFA_KITS.some((k) => k.id === obj.serifaKitId)
        ? obj.serifaKitId
        : null,
    accentHex:
      typeof obj.accentHex === "string" && /^#[0-9a-fA-F]{6}$/.test(obj.accentHex)
        ? obj.accentHex
        : null,
    transparency:
      typeof obj.transparency === "number" && Number.isFinite(obj.transparency)
        ? clamp(Math.round(obj.transparency), 0, 100)
        : DEFAULT_CUSTOMIZATION.transparency,
    backgroundStyle:
      obj.backgroundStyle === "solid" ||
      obj.backgroundStyle === "tonal" ||
      obj.backgroundStyle === "warm-glow" ||
      obj.backgroundStyle === "editorial-grain"
        ? obj.backgroundStyle
        : DEFAULT_CUSTOMIZATION.backgroundStyle,
    radiusScale:
      obj.radiusScale === "compact" || obj.radiusScale === "balanced" || obj.radiusScale === "pill"
        ? obj.radiusScale
        : DEFAULT_CUSTOMIZATION.radiusScale,
    cornerRadius,
    mediaRadius,
    magneticCursor: typeof obj.magneticCursor === "boolean" ? obj.magneticCursor : true,
    fractalEnabled: typeof obj.fractalEnabled === "boolean" ? obj.fractalEnabled : Boolean(presetMeta.refractiveGlass),
    fractalGlass: FRACTAL_GLASS_TYPES.some((g) => g.id === obj.fractalGlass)
      ? (obj.fractalGlass as FractalGlassId)
      : presetMeta.defaultFractalGlass,
    fractalChroma:
      typeof obj.fractalChroma === "number" && Number.isFinite(obj.fractalChroma)
        ? clamp(Math.round(obj.fractalChroma), 0, 60)
        : DEFAULT_CUSTOMIZATION.fractalChroma,
    fractalStraw:
      typeof obj.fractalStraw === "number" && Number.isFinite(obj.fractalStraw)
        ? clamp(Math.round(obj.fractalStraw), 0, 100)
        : DEFAULT_CUSTOMIZATION.fractalStraw,
    bokehEnabled: typeof obj.bokehEnabled === "boolean" ? obj.bokehEnabled : false,
    bokehMode: BOKEH_MODES.some((m) => m.id === obj.bokehMode)
      ? (obj.bokehMode as BokehModeId)
      : presetMeta.defaultBokehMode,
    bokehRadius:
      typeof obj.bokehRadius === "number" && Number.isFinite(obj.bokehRadius)
        ? clamp(Math.round(obj.bokehRadius), 0, 40)
        : DEFAULT_CUSTOMIZATION.bokehRadius,
    bokehLowPower: typeof obj.bokehLowPower === "boolean" ? obj.bokehLowPower : false,
    autoSafeContrast: typeof obj.autoSafeContrast === "boolean" ? obj.autoSafeContrast : true,
  };
}
