/**
 * Nostalgia UI — Motor de Tokens, 20 Presets Históricos + 6 Estilos de Radio,
 * carga dinámica de Google Fonts y verificación algorítmica WCAG AA (>= 4.5:1).
 *
 * Inspiración y skills integradas:
 * - `awwwards-ui-design` (`Nyx-abu/awwwards-ui-skill`)
 * - `material-design-3-ui` (`skydashnet/material-design-3-ui-skill`) -> Material You Expressive
 * - `liquid-glass-web` (`gentpan/liquidglass`) -> Liquid Glass refractivo
 * - `nothing-design` (`dominikmartn/nothing-design-skill`) -> Nothing (reemplaza a Apple Music)
 * - 20 presets obligatorios de Nostalgia UI (sistemas operativos modernos, retro, móviles y TUI)
 *
 * Directriz tipográfica base de La Freqüencia:
 * - Títulos por defecto (`editorial`): `Times New Roman`
 * - Cuerpo/interfaz por defecto (`editorial`): `Inter`
 * - Cero rastros de `Helvetica` en todo el sistema de diseño.
 */

export type ThemePref = "auto" | "light" | "dark";
export type ResolvedMode = "light" | "dark";
/** Alias mantenido para compatibilidad con componentes existentes. */
export type ResolvedTheme = ResolvedMode;

export type RadioPresetId =
  | "editorial"
  | "material-you-expressive"
  | "liquid-glass"
  | "nothing"
  | "spotify"
  | "soundcloud";

export type NostalgiaPresetId =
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
  | "teletext-crt";

export type UiPresetId = RadioPresetId | NostalgiaPresetId;
export type BackgroundStyleId = "solid" | "tonal" | "warm-glow" | "editorial-grain";

export type FontPairingId =
  | "preset-auto"
  | "classic-times-inter"
  | "modern-fraunces-jakarta"
  | "studio-instrument-dm"
  | "magazine-playfair-manrope"
  | "sonic-space-inter";

export type ThemeCategory = "radio" | "modern-os" | "mobile-classic" | "retro-os" | "tui";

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
  id: UiPresetId;
  label: string;
  category: ThemeCategory;
  inspiration: string;
  description: string;
  /** Etiqueta legible de fuentes usadas por este preset. */
  fontsLabel: string;
  displayStack: string;
  sansStack: string;
  monoStack: string;
  googleFontsHref: string | null;
  defaultTransparency: number;
  defaultBackground: BackgroundStyleId;
  defaultRadius: "compact" | "balanced" | "pill";
  /** Fuerza comportamiento de motor refractivo `liquid-glass.js`. */
  refractiveGlass?: boolean;
  /** Cero sombras, cero gradientes y cero blur (Nothing / Metro / Mac System 1). */
  flatHardware?: boolean;
  /** Estética biselada 3D clásica (Win95 / BeOS / XP). */
  beveledBorders?: boolean;
  /** Estética terminal TUI / Teletext / CRT. */
  tuiMode?: boolean;
  /** Scanlines sutiles sobre el lienzo ambiental (Teletext CRT). */
  crtScanlines?: boolean;
  light: ThemePalette;
  dark: ThemePalette;
};

export type UiCustomization = {
  themePref: ThemePref;
  /** ID del tema aplicado en `data-theme="[id-del-tema]"`. */
  preset: UiPresetId;
  /** Si es `null`, usa el acento nativo del preset actual adaptado al modo claro/oscuro. */
  accentHex: string | null;
  /** Nivel de transparencia de paneles (0 = sólido, 65 = máximo traslúcido). */
  transparency: number;
  backgroundStyle: BackgroundStyleId;
  fontPairing: FontPairingId;
  radiusScale: "compact" | "balanced" | "pill";
  /** Redondeo de esquinas 0-100: 0 = esquinas rectas, 100 = redondeo tipico de Apple. (v3.1.1) */
  cornerRadius: number;
  /** Cursor magnético personalizado Awwwards en escritorio con puntero fino. */
  magneticCursor: boolean;
};

/* ------------------------- UTILIDADES WCAG AA (>= 4.5:1) ------------------------- */

export function hexToRgbTuple(hex: string): [number, number, number] {
  const clean = hex.replace("#", "").trim();
  if (/^[0-9a-fA-F]{3}$/.test(clean)) {
    return [
      Number.parseInt(clean[0] + clean[0], 16),
      Number.parseInt(clean[1] + clean[1], 16),
      Number.parseInt(clean[2] + clean[2], 16),
    ];
  }
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return [217, 78, 31];
  return [
    Number.parseInt(clean.slice(0, 2), 16),
    Number.parseInt(clean.slice(2, 4), 16),
    Number.parseInt(clean.slice(4, 6), 16),
  ];
}

export function rgbTupleToString([r, g, b]: [number, number, number]): string {
  return `${r} ${g} ${b}`;
}

function linearizeChannel(channel255: number): number {
  const s = channel255 / 255;
  return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
}

/** Luminancia relativa exacta según W3C WCAG 2.1. */
export function relativeLuminance(hex: string): number {
  const [r, g, b] = hexToRgbTuple(hex);
  return 0.2126 * linearizeChannel(r) + 0.7152 * linearizeChannel(g) + 0.0722 * linearizeChannel(b);
}

/** Relación de contraste WCAG 2.1 entre dos colores hex (rango 1.0 a 21.0). */
export function contrastRatio(hexA: string, hexB: string): number {
  const l1 = relativeLuminance(hexA);
  const l2 = relativeLuminance(hexB);
  const bright = Math.max(l1, l2);
  const dark = Math.min(l1, l2);
  return Number(((bright + 0.05) / (dark + 0.05)).toFixed(2));
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return `#${clamp(r).toString(16).padStart(2, "0")}${clamp(g).toString(16).padStart(2, "0")}${clamp(b).toString(16).padStart(2, "0")}`;
}

/**
 * Ajusta iterativamente un color en primer plano hasta garantizar el contraste mínimo
 * WCAG AA (`4.5:1` por defecto) contra un fondo dado sin perder su matiz.
 */
export function ensureWcagAAContrast(
  fgHex: string,
  bgHex: string,
  minRatio = 4.5,
): { hex: string; ratio: number } {
  let current = fgHex;
  let ratio = contrastRatio(current, bgHex);
  if (ratio >= minRatio) return { hex: current, ratio };

  const bgLum = relativeLuminance(bgHex);
  const lighten = bgLum < 0.5;
  let [r, g, b] = hexToRgbTuple(fgHex);

  for (let step = 0; step < 24; step += 1) {
    if (lighten) {
      r = r + (255 - r) * 0.14;
      g = g + (255 - g) * 0.14;
      b = b + (255 - b) * 0.14;
    } else {
      r = r * 0.86;
      g = g * 0.86;
      b = b * 0.86;
    }
    current = rgbToHex(r, g, b);
    ratio = contrastRatio(current, bgHex);
    if (ratio >= minRatio) break;
  }
  return { hex: current, ratio };
}

/**
 * Adapta un acento elegido por el usuario al modo claro u oscuro asegurando
 * contraste WCAG AA (>= 4.5:1) tanto sobre la superficie como para el texto `onAccent`.
 */
export function adaptAccentForTheme(
  hex: string,
  resolved: ResolvedMode,
  surfaceHex?: string,
): { hex: string; rgb: string; onAccent: string; contrastOnSurface: number; contrastOnAccent: number } {
  const bg = surfaceHex ?? (resolved === "dark" ? "#151514" : "#ffffff");
  const adjusted = ensureWcagAAContrast(hex, bg, 4.5);
  const whiteRatio = contrastRatio("#ffffff", adjusted.hex);
  const blackRatio = contrastRatio("#0b0b0b", adjusted.hex);
  const onAccent = whiteRatio >= blackRatio ? "#ffffff" : "#0b0b0b";

  return {
    hex: adjusted.hex,
    rgb: rgbTupleToString(hexToRgbTuple(adjusted.hex)),
    onAccent,
    contrastOnSurface: adjusted.ratio,
    contrastOnAccent: Math.max(whiteRatio, blackRatio),
  };
}

export function resolveThemeByClock(pref: ThemePref, date = new Date()): ResolvedMode {
  if (pref === "light" || pref === "dark") return pref;
  const h = date.getHours();
  return h >= 7 && h < 19 ? "light" : "dark";
}

/* ------------------------- FÁBRICA DE PALETAS VERIFICADAS ------------------------- */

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
  const safeSignal = ensureWcagAAContrast(p.signal, p.surface, 4.5).hex;
  const whiteRatio = contrastRatio("#ffffff", safeSignal);
  const blackRatio = contrastRatio("#090909", safeSignal);
  const onSignal = whiteRatio >= blackRatio ? "#ffffff" : "#090909";
  const safeMuted = ensureWcagAAContrast(p.muted, p.surface, 4.5).hex;
  const safePaper = ensureWcagAAContrast(p.paper, p.surface, 7.0).hex;
  const safePaperDim = ensureWcagAAContrast(p.paperDim, p.surface, 4.8).hex;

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

/* ------------------------- 6 ESTILOS BASE DE RADIO ------------------------- */

export const RADIO_PRESETS: ThemePresetMeta[] = [
  {
    id: "editorial",
    label: "Editorial Clásico",
    category: "radio",
    inspiration: "La Freqüencia · Base tipográfica",
    description: "Papel cálido, títulos en Times New Roman, interfaz en Inter y precisión editorial.",
    fontsLabel: "Times New Roman + Inter",
    displayStack: '"Times New Roman", Times, Georgia, serif',
    sansStack: '"Inter", system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    monoStack: '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
    googleFontsHref: null,
    defaultTransparency: 8,
    defaultBackground: "editorial-grain",
    defaultRadius: "balanced",
    light: makePalette({
      ink: "#f7f6f2",
      surface: "#ffffff",
      surface2: "#f1f0ea",
      surface3: "#e5e4dc",
      paper: "#151514",
      paperDim: "#3e3e3a",
      muted: "#5c5c55",
      line: "#dfded6",
      lineStrong: "#c4c3b9",
      signal: "#c44512",
      ipodShell: "#efeee9",
      ipodShellEdge: "#d5d4cb",
      ipodScreen: "#ffffff",
      ipodWheel: "#f8f7f3",
    }),
    dark: makePalette({
      ink: "#10100f",
      surface: "#181817",
      surface2: "#222220",
      surface3: "#2d2d2a",
      paper: "#f3f2ee",
      paperDim: "#c7c6bf",
      muted: "#a0a098",
      line: "#2b2b28",
      lineStrong: "#44443f",
      signal: "#ff7a3d",
      ipodShell: "#1a1a19",
      ipodShellEdge: "#343430",
      ipodScreen: "#121211",
      ipodWheel: "#252523",
    }),
  },
  {
    id: "material-you-expressive",
    label: "Material You Expressive",
    category: "radio",
    inspiration: "Google M3 Expressive · OpenTune",
    description: "Superficies tonales semánticas M3, contenedores expresivos y formas orgánicas.",
    fontsLabel: "Plus Jakarta Sans + Roboto Mono",
    displayStack: '"Plus Jakarta Sans", "Inter", system-ui, sans-serif',
    sansStack: '"Plus Jakarta Sans", "Inter", system-ui, sans-serif',
    monoStack: '"Roboto Mono", ui-monospace, monospace',
    googleFontsHref:
      "https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=Roboto+Mono:wght@400;500;600&display=swap",
    defaultTransparency: 12,
    defaultBackground: "tonal",
    defaultRadius: "pill",
    light: makePalette({
      ink: "#f4f7f2",
      surface: "#fbfdf8",
      surface2: "#e8efe5",
      surface3: "#dbe5d7",
      paper: "#161d17",
      paperDim: "#3c493f",
      muted: "#4f5e53",
      line: "#d4dfd0",
      lineStrong: "#a9bca4",
      signal: "#1f6b47",
      ipodShell: "#e7efe4",
      ipodShellEdge: "#b8cab3",
      ipodScreen: "#ffffff",
      ipodWheel: "#f2f6f0",
    }),
    dark: makePalette({
      ink: "#0f1511",
      surface: "#171f1a",
      surface2: "#212b24",
      surface3: "#2c3830",
      paper: "#e6efe8",
      paperDim: "#bcc9bf",
      muted: "#95a89a",
      line: "#2b382f",
      lineStrong: "#46594c",
      signal: "#72dca4",
      ipodShell: "#1a231d",
      ipodShellEdge: "#3a4c40",
      ipodScreen: "#121814",
      ipodWheel: "#243028",
    }),
  },
  {
    id: "liquid-glass",
    label: "Liquid Glass",
    category: "radio",
    inspiration: "Refracción SVG feDisplacementMap · liquidglass.dev",
    description: "Vidrio líquido refractivo multi-navegador con biseles especulares y franja cromática.",
    fontsLabel: "Plus Jakarta Sans + Inter",
    displayStack: '"Plus Jakarta Sans", "Inter", system-ui, sans-serif',
    sansStack: '"Inter", system-ui, sans-serif',
    monoStack: '"JetBrains Mono", ui-monospace, monospace',
    googleFontsHref:
      "https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@500;600;700&family=JetBrains+Mono:wght@400;500&display=swap",
    defaultTransparency: 44,
    defaultBackground: "warm-glow",
    defaultRadius: "pill",
    refractiveGlass: true,
    light: makePalette({
      ink: "#edf2fa",
      surface: "#f7faff",
      surface2: "#e6eef9",
      surface3: "#d7e3f4",
      paper: "#0f172a",
      paperDim: "#334155",
      muted: "#475569",
      line: "#cbd7eb",
      lineStrong: "#9fb5d6",
      signal: "#1254c4",
      ipodShell: "#e7effb",
      ipodShellEdge: "#b4c8e8",
      ipodScreen: "#ffffff",
      ipodWheel: "#f3f7fe",
    }),
    dark: makePalette({
      ink: "#0a101d",
      surface: "#121a2b",
      surface2: "#1b263d",
      surface3: "#253452",
      paper: "#f1f5fb",
      paperDim: "#c3d0e6",
      muted: "#94a7c6",
      line: "#273756",
      lineStrong: "#435c89",
      signal: "#66b2ff",
      ipodShell: "#151f33",
      ipodShellEdge: "#394f78",
      ipodScreen: "#0d1424",
      ipodWheel: "#1e2b44",
    }),
  },
  {
    id: "nothing",
    label: "Nothing",
    category: "radio",
    inspiration: "Nothing Design · Industrial Suizo (reemplaza Apple Music)",
    description: "OLED puro o papel mate, cero sombras ni blur, rojo #D71921 solo como señal de alerta.",
    fontsLabel: "Silkscreen + Space Grotesk + Space Mono",
    displayStack: '"Silkscreen", "Space Grotesk", monospace',
    sansStack: '"Space Grotesk", "Inter", system-ui, sans-serif',
    monoStack: '"Space Mono", ui-monospace, monospace',
    googleFontsHref:
      "https://fonts.googleapis.com/css2?family=Silkscreen:wght@400;700&family=Space+Grotesk:wght@400;500;700&family=Space+Mono:wght@400;700&display=swap",
    defaultTransparency: 0,
    defaultBackground: "solid",
    defaultRadius: "compact",
    flatHardware: true,
    light: makePalette({
      ink: "#f5f5f5",
      surface: "#ffffff",
      surface2: "#ededed",
      surface3: "#e0e0e0",
      paper: "#000000",
      paperDim: "#333333",
      muted: "#595959",
      line: "#d4d4d4",
      lineStrong: "#000000",
      signal: "#d71921",
      ipodShell: "#ffffff",
      ipodShellEdge: "#111111",
      ipodScreen: "#f5f5f5",
      ipodWheel: "#ededed",
    }),
    dark: makePalette({
      ink: "#000000",
      surface: "#111111",
      surface2: "#1a1a1a",
      surface3: "#242424",
      paper: "#ffffff",
      paperDim: "#cccccc",
      muted: "#999999",
      line: "#222222",
      lineStrong: "#444444",
      signal: "#ff424a",
      ipodShell: "#0a0a0a",
      ipodShellEdge: "#333333",
      ipodScreen: "#000000",
      ipodWheel: "#161616",
    }),
  },
  {
    id: "spotify",
    label: "Spotify Style",
    category: "radio",
    inspiration: "Spotify · Contraste de catálogo",
    description: "Tarjetas densas de alto contraste con acento esmeralda directo y respuesta inmediata.",
    fontsLabel: "Plus Jakarta Sans + Inter",
    displayStack: '"Plus Jakarta Sans", "Inter", system-ui, sans-serif',
    sansStack: '"Inter", system-ui, sans-serif',
    monoStack: '"JetBrains Mono", ui-monospace, monospace',
    googleFontsHref:
      "https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@600;700;800&display=swap",
    defaultTransparency: 4,
    defaultBackground: "solid",
    defaultRadius: "balanced",
    light: makePalette({
      ink: "#f4f6f4",
      surface: "#ffffff",
      surface2: "#edf2ee",
      surface3: "#dfe8e1",
      paper: "#121212",
      paperDim: "#3a3f3b",
      muted: "#535c55",
      line: "#d6dfd8",
      lineStrong: "#b1c2b5",
      signal: "#117a37",
      ipodShell: "#eef3ef",
      ipodShellEdge: "#c4d2c7",
      ipodScreen: "#ffffff",
      ipodWheel: "#e5ede7",
    }),
    dark: makePalette({
      ink: "#0b0b0b",
      surface: "#121212",
      surface2: "#1e1e1e",
      surface3: "#2a2a2a",
      paper: "#ffffff",
      paperDim: "#d1d5db",
      muted: "#a3a3a3",
      line: "#262626",
      lineStrong: "#3f3f3f",
      signal: "#1ed760",
      ipodShell: "#141414",
      ipodShellEdge: "#2d2d2d",
      ipodScreen: "#0d0d0d",
      ipodWheel: "#212121",
    }),
  },
  {
    id: "soundcloud",
    label: "SoundCloud Style",
    category: "radio",
    inspiration: "SoundCloud · Estudio independiente",
    description: "Energía naranja de forma de onda y sensación de equipo físico para artistas independientes.",
    fontsLabel: "Archivo + Inter",
    displayStack: '"Archivo", "Inter", system-ui, sans-serif',
    sansStack: '"Inter", system-ui, sans-serif',
    monoStack: '"Space Mono", ui-monospace, monospace',
    googleFontsHref:
      "https://fonts.googleapis.com/css2?family=Archivo:wght@600;700;800&family=Space+Mono:wght@400;700&display=swap",
    defaultTransparency: 6,
    defaultBackground: "editorial-grain",
    defaultRadius: "compact",
    light: makePalette({
      ink: "#f5f4f0",
      surface: "#ffffff",
      surface2: "#efede6",
      surface3: "#e4e1d7",
      paper: "#181818",
      paperDim: "#404040",
      muted: "#5e5e5e",
      line: "#dcd9cf",
      lineStrong: "#bdb9ac",
      signal: "#c94400",
      ipodShell: "#eceae3",
      ipodShellEdge: "#c8c5b9",
      ipodScreen: "#ffffff",
      ipodWheel: "#f4f2ec",
    }),
    dark: makePalette({
      ink: "#111111",
      surface: "#181818",
      surface2: "#222222",
      surface3: "#2e2e2e",
      paper: "#f5f5f5",
      paperDim: "#cccccc",
      muted: "#a3a3a3",
      line: "#2b2b2b",
      lineStrong: "#444444",
      signal: "#ff6a26",
      ipodShell: "#1a1a1a",
      ipodShellEdge: "#353535",
      ipodScreen: "#121212",
      ipodWheel: "#242424",
    }),
  },
];

/* --------------------- LOS 20 PRESETS OBLIGATORIOS DE NOSTALGIA UI --------------------- */

export const NOSTALGIA_PRESETS: ThemePresetMeta[] = [
  // 1. iOS 27
  {
    id: "ios-27",
    label: "iOS 27",
    category: "modern-os",
    inspiration: "Nostalgia UI #01 · Vidrio espacial contemporáneo",
    description: "Refracción líquida, radios amplios y tipografía nítida con acentos translúcidos.",
    fontsLabel: "Plus Jakarta Sans + JetBrains Mono",
    displayStack: '"Plus Jakarta Sans", system-ui, sans-serif',
    sansStack: '"Plus Jakarta Sans", system-ui, sans-serif',
    monoStack: '"JetBrains Mono", ui-monospace, monospace',
    googleFontsHref:
      "https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap",
    defaultTransparency: 46,
    defaultBackground: "warm-glow",
    defaultRadius: "pill",
    refractiveGlass: true,
    light: makePalette({
      ink: "#eef3fb",
      surface: "#fafcff",
      surface2: "#e8f0fc",
      surface3: "#d9e6fa",
      paper: "#0e1726",
      paperDim: "#324159",
      muted: "#4b5c77",
      line: "#cbd8ee",
      lineStrong: "#9ab3dc",
      signal: "#0055cc",
    }),
    dark: makePalette({
      ink: "#090e19",
      surface: "#11192b",
      surface2: "#1a253d",
      surface3: "#233252",
      paper: "#f1f6ff",
      paperDim: "#bfd0ec",
      muted: "#93a8cc",
      line: "#263757",
      lineStrong: "#415d8f",
      signal: "#5ea8ff",
    }),
  },
  // 2. Android 16
  {
    id: "android-16",
    label: "Android 16",
    category: "modern-os",
    inspiration: "Nostalgia UI #02 · Material Expressive dinámico",
    description: "Geometría expresiva con paleta tonal mineral y píldoras táctiles modernas.",
    fontsLabel: "Outfit + Roboto Mono",
    displayStack: '"Outfit", system-ui, sans-serif',
    sansStack: '"Outfit", system-ui, sans-serif',
    monoStack: '"Roboto Mono", ui-monospace, monospace',
    googleFontsHref:
      "https://fonts.googleapis.com/css2?family=Outfit:wght@400;500;600;700&family=Roboto+Mono:wght@400;500&display=swap",
    defaultTransparency: 10,
    defaultBackground: "tonal",
    defaultRadius: "pill",
    light: makePalette({
      ink: "#f3f6f4",
      surface: "#fbfdfb",
      surface2: "#e5eee9",
      surface3: "#d4e3db",
      paper: "#131c17",
      paperDim: "#36463d",
      muted: "#4b5e54",
      line: "#ceddd4",
      lineStrong: "#9bb8a8",
      signal: "#0f6e50",
    }),
    dark: makePalette({
      ink: "#0d1411",
      surface: "#151f1b",
      surface2: "#1f2d27",
      surface3: "#2a3b34",
      paper: "#e8f2ec",
      paperDim: "#baccc2",
      muted: "#92a99c",
      line: "#293b33",
      lineStrong: "#446154",
      signal: "#67dfa9",
    }),
  },
  // 3. Nothing OS
  {
    id: "nothing-os",
    label: "Nothing OS",
    category: "modern-os",
    inspiration: "Nostalgia UI #03 · Dot-matrix industrial",
    description: "Monocromía técnica sin sombras ni desenfoque con matriz de puntos Silkscreen y rojo #D71921.",
    fontsLabel: "Silkscreen + Space Grotesk + Space Mono",
    displayStack: '"Silkscreen", "Space Grotesk", monospace',
    sansStack: '"Space Grotesk", system-ui, sans-serif',
    monoStack: '"Space Mono", ui-monospace, monospace',
    googleFontsHref:
      "https://fonts.googleapis.com/css2?family=Silkscreen:wght@400;700&family=Space+Grotesk:wght@400;500;700&family=Space+Mono:wght@400;700&display=swap",
    defaultTransparency: 0,
    defaultBackground: "solid",
    defaultRadius: "compact",
    flatHardware: true,
    light: makePalette({
      ink: "#f5f5f5",
      surface: "#ffffff",
      surface2: "#ebebeb",
      surface3: "#dedede",
      paper: "#000000",
      paperDim: "#2e2e2e",
      muted: "#575757",
      line: "#d0d0d0",
      lineStrong: "#000000",
      signal: "#d71921",
    }),
    dark: makePalette({
      ink: "#000000",
      surface: "#111111",
      surface2: "#1a1a1a",
      surface3: "#242424",
      paper: "#ffffff",
      paperDim: "#cccccc",
      muted: "#999999",
      line: "#242424",
      lineStrong: "#4a4a4a",
      signal: "#ff454d",
    }),
  },
  // 4. iOS 7
  {
    id: "ios-7",
    label: "iOS 7",
    category: "mobile-classic",
    inspiration: "Nostalgia UI #04 · Flat translucency 2013",
    description: "Minimalismo plano con líneas de 1px, azul eléctrico limpio y capas esmeriladas ligeras.",
    fontsLabel: "Work Sans + IBM Plex Mono",
    displayStack: '"Work Sans", system-ui, sans-serif',
    sansStack: '"Work Sans", system-ui, sans-serif',
    monoStack: '"IBM Plex Mono", ui-monospace, monospace',
    googleFontsHref:
      "https://fonts.googleapis.com/css2?family=Work+Sans:wght@300;400;500;600;700&family=IBM+Plex+Mono:wght@400;500&display=swap",
    defaultTransparency: 28,
    defaultBackground: "solid",
    defaultRadius: "balanced",
    light: makePalette({
      ink: "#f2f2f7",
      surface: "#ffffff",
      surface2: "#f5f5fa",
      surface3: "#e5e5ea",
      paper: "#111111",
      paperDim: "#3c3c43",
      muted: "#5c5c66",
      line: "#d1d1d6",
      lineStrong: "#aeaeb2",
      signal: "#005cc5",
    }),
    dark: makePalette({
      ink: "#0e0e11",
      surface: "#19191f",
      surface2: "#24242c",
      surface3: "#30303b",
      paper: "#f5f5fa",
      paperDim: "#c6c6d1",
      muted: "#9a9aa8",
      line: "#2f2f39",
      lineStrong: "#4a4a59",
      signal: "#4da3ff",
    }),
  },
  // 5. Mac OS X (Aqua)
  {
    id: "macos-x-aqua",
    label: "Mac OS X (Aqua)",
    category: "retro-os",
    inspiration: "Nostalgia UI #05 · Rayas metálicas y cápsulas de cristal",
    description: "Superficies tipo pinstripe, botones cápsula cristalinos y profundidad especular Aqua.",
    fontsLabel: "Nunito Sans + Source Code Pro",
    displayStack: '"Nunito Sans", system-ui, sans-serif',
    sansStack: '"Nunito Sans", system-ui, sans-serif',
    monoStack: '"Source Code Pro", ui-monospace, monospace',
    googleFontsHref:
      "https://fonts.googleapis.com/css2?family=Nunito+Sans:wght@400;600;700;800&family=Source+Code+Pro:wght@400;600&display=swap",
    defaultTransparency: 26,
    defaultBackground: "tonal",
    defaultRadius: "pill",
    refractiveGlass: true,
    light: makePalette({
      ink: "#e6ecf3",
      surface: "#f8fbff",
      surface2: "#e8eff8",
      surface3: "#d4e0ee",
      paper: "#141d28",
      paperDim: "#334254",
      muted: "#4d5e72",
      line: "#becde0",
      lineStrong: "#8ea8c7",
      signal: "#1257b8",
    }),
    dark: makePalette({
      ink: "#101721",
      surface: "#182230",
      surface2: "#212e40",
      surface3: "#2b3b52",
      paper: "#edf4fc",
      paperDim: "#bfd0e3",
      muted: "#93a9c2",
      line: "#2e4058",
      lineStrong: "#4b668a",
      signal: "#63b3ff",
    }),
  },
  // 6. ColorOS 14
  {
    id: "coloros-14",
    label: "ColorOS 14",
    category: "modern-os",
    inspiration: "Nostalgia UI #06 · Aquamorphic fluido",
    description: "Paleta acuática suave, tarjetas limpias con jerarquía calmada y controles suaves.",
    fontsLabel: "Manrope + Fira Code",
    displayStack: '"Manrope", system-ui, sans-serif',
    sansStack: '"Manrope", system-ui, sans-serif',
    monoStack: '"Fira Code", ui-monospace, monospace',
    googleFontsHref:
      "https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700;800&family=Fira+Code:wght@400;500&display=swap",
    defaultTransparency: 18,
    defaultBackground: "tonal",
    defaultRadius: "pill",
    light: makePalette({
      ink: "#eef6f6",
      surface: "#ffffff",
      surface2: "#e6f2f2",
      surface3: "#d4e7e7",
      paper: "#0f2021",
      paperDim: "#2d4547",
      muted: "#445f61",
      line: "#c7dede",
      lineStrong: "#95bebe",
      signal: "#0a6c74",
    }),
    dark: makePalette({
      ink: "#0b1516",
      surface: "#132122",
      surface2: "#1c2e30",
      surface3: "#263d40",
      paper: "#e9f6f6",
      paperDim: "#b8d0d1",
      muted: "#8eaeb0",
      line: "#243b3d",
      lineStrong: "#3d6164",
      signal: "#4dd5de",
    }),
  },
  // 7. EMUI 8
  {
    id: "emui-8",
    label: "EMUI 8",
    category: "mobile-classic",
    inspiration: "Nostalgia UI #07 · Azul cerúleo e ingeniería limpia",
    description: "Estética clara de telefonía clásica con acento azul cerúleo y densidad equilibrada.",
    fontsLabel: "Roboto + Roboto Mono",
    displayStack: '"Roboto", system-ui, sans-serif',
    sansStack: '"Roboto", system-ui, sans-serif',
    monoStack: '"Roboto Mono", ui-monospace, monospace',
    googleFontsHref:
      "https://fonts.googleapis.com/css2?family=Roboto:wght@400;500;700&family=Roboto+Mono:wght@400;500&display=swap",
    defaultTransparency: 6,
    defaultBackground: "solid",
    defaultRadius: "balanced",
    light: makePalette({
      ink: "#f2f4f7",
      surface: "#ffffff",
      surface2: "#eaeff5",
      surface3: "#dbe3ec",
      paper: "#171c24",
      paperDim: "#3c4554",
      muted: "#535f70",
      line: "#d4dce6",
      lineStrong: "#adb9c9",
      signal: "#005cb9",
    }),
    dark: makePalette({
      ink: "#10141a",
      surface: "#181e27",
      surface2: "#212936",
      surface3: "#2b3647",
      paper: "#eef2f8",
      paperDim: "#bec8d8",
      muted: "#95a3b8",
      line: "#2a3545",
      lineStrong: "#44566e",
      signal: "#5aaeff",
    }),
  },
  // 8. Windows XP (Luna)
  {
    id: "windows-xp",
    label: "Windows XP (Luna)",
    category: "retro-os",
    inspiration: "Nostalgia UI #08 · Barra azul Luna y verde inicio",
    description: "Cromática clásica beige Luna, bordes nítidos azul cobalto y energía de escritorio 2001.",
    fontsLabel: "Noto Sans + Courier Prime",
    displayStack: '"Noto Sans", system-ui, sans-serif',
    sansStack: '"Noto Sans", system-ui, sans-serif',
    monoStack: '"Courier Prime", ui-monospace, monospace',
    googleFontsHref:
      "https://fonts.googleapis.com/css2?family=Noto+Sans:wght@400;600;700&family=Courier+Prime:wght@400;700&display=swap",
    defaultTransparency: 0,
    defaultBackground: "solid",
    defaultRadius: "compact",
    beveledBorders: true,
    light: makePalette({
      ink: "#ece9d8",
      surface: "#ffffff",
      surface2: "#f5f3ea",
      surface3: "#e2decb",
      paper: "#141414",
      paperDim: "#363636",
      muted: "#52524c",
      line: "#b9b39d",
      lineStrong: "#0a4fb8",
      signal: "#0a4fb8",
      ipodShell: "#ece9d8",
      ipodShellEdge: "#0a4fb8",
      ipodScreen: "#ffffff",
      ipodWheel: "#e0dcc6",
    }),
    dark: makePalette({
      ink: "#121826",
      surface: "#1a2235",
      surface2: "#222c44",
      surface3: "#2c3957",
      paper: "#f0f4ff",
      paperDim: "#c3d0eb",
      muted: "#97a9cc",
      line: "#334469",
      lineStrong: "#5b89e6",
      signal: "#5ea0ff",
    }),
  },
  // 9. GNOME / Cinnamon (Catppuccin)
  {
    id: "catppuccin-gnome",
    label: "GNOME / Catppuccin",
    category: "modern-os",
    inspiration: "Nostalgia UI #09 · Catppuccin Latte & Mocha",
    description: "Paleta oficial Catppuccin Latte (claro) y Mocha (oscuro) con acento Mauve/Lavender.",
    fontsLabel: "Inter + JetBrains Mono",
    displayStack: '"Inter", system-ui, sans-serif',
    sansStack: '"Inter", system-ui, sans-serif',
    monoStack: '"JetBrains Mono", ui-monospace, monospace',
    googleFontsHref:
      "https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600&display=swap",
    defaultTransparency: 8,
    defaultBackground: "tonal",
    defaultRadius: "balanced",
    light: makePalette({
      ink: "#eff1f5",
      surface: "#ffffff",
      surface2: "#e6e9ef",
      surface3: "#dce0e8",
      paper: "#2c2f45",
      paperDim: "#4c4f69",
      muted: "#5c5f77",
      line: "#ccd0da",
      lineStrong: "#9ca0b0",
      signal: "#7239c9",
    }),
    dark: makePalette({
      ink: "#11111b",
      surface: "#1e1e2e",
      surface2: "#26263a",
      surface3: "#313244",
      paper: "#cdd6f4",
      paperDim: "#bac2de",
      muted: "#a6adc8",
      line: "#313244",
      lineStrong: "#585b70",
      signal: "#cba6f7",
    }),
  },
  // 10. OpenCode TUI
  {
    id: "opencode-tui",
    label: "OpenCode TUI",
    category: "tui",
    inspiration: "Nostalgia UI #10 · Interfaz de terminal moderna",
    description: "Rejilla monoespaciada de terminal con bordes de caja nítidos y acento ámbar/cian.",
    fontsLabel: "JetBrains Mono + IBM Plex Mono",
    displayStack: '"JetBrains Mono", ui-monospace, monospace',
    sansStack: '"IBM Plex Mono", "JetBrains Mono", ui-monospace, monospace',
    monoStack: '"JetBrains Mono", ui-monospace, monospace',
    googleFontsHref:
      "https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600;700&family=IBM+Plex+Mono:wght@400;500;600&display=swap",
    defaultTransparency: 0,
    defaultBackground: "solid",
    defaultRadius: "compact",
    tuiMode: true,
    flatHardware: true,
    light: makePalette({
      ink: "#f4f2ec",
      surface: "#fcfbf7",
      surface2: "#eae7de",
      surface3: "#dcd8cc",
      paper: "#161614",
      paperDim: "#383832",
      muted: "#52524a",
      line: "#c9c4b5",
      lineStrong: "#2e2e29",
      signal: "#0b6e4f",
    }),
    dark: makePalette({
      ink: "#0b0d10",
      surface: "#11151b",
      surface2: "#181e27",
      surface3: "#212936",
      paper: "#e6edf3",
      paperDim: "#b8c4d0",
      muted: "#8f9eae",
      line: "#273140",
      lineStrong: "#495b73",
      signal: "#3ee8b5",
    }),
  },
  // 11. Macintosh System 1
  {
    id: "mac-system-1",
    label: "Macintosh System 1",
    category: "retro-os",
    inspiration: "Nostalgia UI #11 · 1-bit pixel craft 1984",
    description: "Contraste binario puro, bordes negros de 2px, estética pixelada y sabor clásico 1984.",
    fontsLabel: "VT323 + Pixelify Sans",
    displayStack: '"Pixelify Sans", "VT323", monospace',
    sansStack: '"Pixelify Sans", system-ui, sans-serif',
    monoStack: '"VT323", ui-monospace, monospace',
    googleFontsHref:
      "https://fonts.googleapis.com/css2?family=Pixelify+Sans:wght@400;500;600;700&family=VT323&display=swap",
    defaultTransparency: 0,
    defaultBackground: "editorial-grain",
    defaultRadius: "compact",
    flatHardware: true,
    light: makePalette({
      ink: "#efefef",
      surface: "#ffffff",
      surface2: "#e8e8e8",
      surface3: "#d8d8d8",
      paper: "#000000",
      paperDim: "#222222",
      muted: "#4a4a4a",
      line: "#000000",
      lineStrong: "#000000",
      signal: "#111111",
    }),
    dark: makePalette({
      ink: "#050505",
      surface: "#0f0f0f",
      surface2: "#1a1a1a",
      surface3: "#262626",
      paper: "#ffffff",
      paperDim: "#dcdcdc",
      muted: "#b0b0b0",
      line: "#ffffff",
      lineStrong: "#ffffff",
      signal: "#f2f2f2",
    }),
  },
  // 12. Windows 95
  {
    id: "windows-95",
    label: "Windows 95",
    category: "retro-os",
    inspiration: "Nostalgia UI #12 · Biseles gris plata y azul marino",
    description: "Superficies #C0C0C0 con biseles clásicos de relieve, barras azul #000080 y precisión retro.",
    fontsLabel: "Work Sans + Courier Prime",
    displayStack: '"Work Sans", system-ui, sans-serif',
    sansStack: '"Work Sans", system-ui, sans-serif',
    monoStack: '"Courier Prime", ui-monospace, monospace',
    googleFontsHref:
      "https://fonts.googleapis.com/css2?family=Work+Sans:wght@400;600;700&family=Courier+Prime:wght@400;700&display=swap",
    defaultTransparency: 0,
    defaultBackground: "solid",
    defaultRadius: "compact",
    beveledBorders: true,
    light: makePalette({
      ink: "#008080",
      surface: "#d4d0c8",
      surface2: "#c6c2b9",
      surface3: "#b8b4aa",
      paper: "#000000",
      paperDim: "#1f1f1f",
      muted: "#383838",
      line: "#808080",
      lineStrong: "#000080",
      signal: "#000080",
      ipodShell: "#d4d0c8",
      ipodShellEdge: "#404040",
      ipodScreen: "#ffffff",
      ipodWheel: "#c0c0c0",
    }),
    dark: makePalette({
      ink: "#0a2426",
      surface: "#1f2428",
      surface2: "#293036",
      surface3: "#353e45",
      paper: "#f0f2f4",
      paperDim: "#c8d0d8",
      muted: "#9aa5b1",
      line: "#49545e",
      lineStrong: "#7ba7ff",
      signal: "#6ea0ff",
    }),
  },
  // 13. BeOS
  {
    id: "beos",
    label: "BeOS",
    category: "retro-os",
    inspiration: "Nostalgia UI #13 · Pestañas amarillas y acero industrial",
    description: "Acento amarillo mostaza BeOS con bordes metálicos nítidos y arquitectura multimedia.",
    fontsLabel: "Archivo + Space Mono",
    displayStack: '"Archivo", system-ui, sans-serif',
    sansStack: '"Archivo", system-ui, sans-serif',
    monoStack: '"Space Mono", ui-monospace, monospace',
    googleFontsHref:
      "https://fonts.googleapis.com/css2?family=Archivo:wght@500;600;700&family=Space+Mono:wght@400;700&display=swap",
    defaultTransparency: 0,
    defaultBackground: "solid",
    defaultRadius: "compact",
    beveledBorders: true,
    light: makePalette({
      ink: "#d8dde6",
      surface: "#eceef2",
      surface2: "#dfe3ea",
      surface3: "#cfd5df",
      paper: "#12151a",
      paperDim: "#2e3540",
      muted: "#454f5e",
      line: "#a8b1c0",
      lineStrong: "#596578",
      signal: "#8c5c00",
    }),
    dark: makePalette({
      ink: "#14181f",
      surface: "#1d222c",
      surface2: "#262d3a",
      surface3: "#313a4b",
      paper: "#f2f4f8",
      paperDim: "#c4ccd9",
      muted: "#98a4b8",
      line: "#384356",
      lineStrong: "#f5c542",
      signal: "#f5c542",
    }),
  },
  // 14. Windows Vista / 7 (Aero)
  {
    id: "windows-aero",
    label: "Windows Vista / 7 (Aero)",
    category: "retro-os",
    inspiration: "Nostalgia UI #14 · Cristal Aero y reflejos celestes",
    description: "Cristal refractivo Aero con tintes azul cielo, reflejos diagonales y claridad luminosa.",
    fontsLabel: "Open Sans + Inconsolata",
    displayStack: '"Open Sans", system-ui, sans-serif',
    sansStack: '"Open Sans", system-ui, sans-serif',
    monoStack: '"Inconsolata", ui-monospace, monospace',
    googleFontsHref:
      "https://fonts.googleapis.com/css2?family=Open+Sans:wght@400;600;700&family=Inconsolata:wght@400;600&display=swap",
    defaultTransparency: 42,
    defaultBackground: "warm-glow",
    defaultRadius: "balanced",
    refractiveGlass: true,
    light: makePalette({
      ink: "#dcebf7",
      surface: "#f4f9fe",
      surface2: "#e1effa",
      surface3: "#cce2f5",
      paper: "#0f2030",
      paperDim: "#2d4459",
      muted: "#425c75",
      line: "#a9cbe6",
      lineStrong: "#6ba2cf",
      signal: "#005a9e",
    }),
    dark: makePalette({
      ink: "#091521",
      surface: "#122335",
      surface2: "#1b324a",
      surface3: "#254261",
      paper: "#ecf6ff",
      paperDim: "#bed6eb",
      muted: "#90b1cf",
      line: "#2c4c6e",
      lineStrong: "#5491cc",
      signal: "#5ec2ff",
    }),
  },
  // 15. iPhone OS 1
  {
    id: "iphone-os-1",
    label: "iPhone OS 1",
    category: "mobile-classic",
    inspiration: "Nostalgia UI #15 · Listas acanaladas y brillo 2007",
    description: "Tarjetas estilo listas clásicas en gris azulado, tipografía firme y acento azul brillante.",
    fontsLabel: "Inter + IBM Plex Mono",
    displayStack: '"Inter", system-ui, sans-serif',
    sansStack: '"Inter", system-ui, sans-serif',
    monoStack: '"IBM Plex Mono", ui-monospace, monospace',
    googleFontsHref:
      "https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;600&display=swap",
    defaultTransparency: 4,
    defaultBackground: "editorial-grain",
    defaultRadius: "balanced",
    beveledBorders: true,
    light: makePalette({
      ink: "#c5ccd4",
      surface: "#ffffff",
      surface2: "#eceff3",
      surface3: "#dce2e8",
      paper: "#14181f",
      paperDim: "#36404f",
      muted: "#4d596b",
      line: "#a8b2be",
      lineStrong: "#5f7087",
      signal: "#1c56a8",
    }),
    dark: makePalette({
      ink: "#10141a",
      surface: "#1a2029",
      surface2: "#242c38",
      surface3: "#2f3948",
      paper: "#f0f4f9",
      paperDim: "#c2ccd9",
      muted: "#96a4b8",
      line: "#333f52",
      lineStrong: "#5a7191",
      signal: "#63abff",
    }),
  },
  // 16. webOS (Palm)
  {
    id: "webos",
    label: "webOS (Palm)",
    category: "mobile-classic",
    inspiration: "Nostalgia UI #16 · Tarjetas fluidas y brillo cálido",
    description: "Sistema de tarjetas redondeadas con superficie oscura carbón y acento naranja/ámbar Palm.",
    fontsLabel: "Montserrat + Fira Code",
    displayStack: '"Montserrat", system-ui, sans-serif',
    sansStack: '"Montserrat", system-ui, sans-serif',
    monoStack: '"Fira Code", ui-monospace, monospace',
    googleFontsHref:
      "https://fonts.googleapis.com/css2?family=Montserrat:wght@400;500;600;700&family=Fira+Code:wght@400;500&display=swap",
    defaultTransparency: 14,
    defaultBackground: "warm-glow",
    defaultRadius: "pill",
    light: makePalette({
      ink: "#f2efe9",
      surface: "#ffffff",
      surface2: "#ebe6dd",
      surface3: "#ded7ca",
      paper: "#1d1a16",
      paperDim: "#423c33",
      muted: "#5c5448",
      line: "#d4cbbd",
      lineStrong: "#a89c8a",
      signal: "#b84b00",
    }),
    dark: makePalette({
      ink: "#101214",
      surface: "#1a1d21",
      surface2: "#23282e",
      surface3: "#2e343c",
      paper: "#f4f2ed",
      paperDim: "#c7c3ba",
      muted: "#9d988e",
      line: "#313740",
      lineStrong: "#4e5866",
      signal: "#ff9a3c",
    }),
  },
  // 17. Windows Phone 7/8 (Metro)
  {
    id: "windows-phone-metro",
    label: "Windows Phone (Metro)",
    category: "mobile-classic",
    inspiration: "Nostalgia UI #17 · Tipografía monumental y Live Tiles",
    description: "Geometría 0px, títulos condensados en Oswald, cero sombras y bloques sólidos de color.",
    fontsLabel: "Oswald + Work Sans + Roboto Mono",
    displayStack: '"Oswald", "Work Sans", sans-serif',
    sansStack: '"Work Sans", system-ui, sans-serif',
    monoStack: '"Roboto Mono", ui-monospace, monospace',
    googleFontsHref:
      "https://fonts.googleapis.com/css2?family=Oswald:wght@400;500;600;700&family=Work+Sans:wght@400;500;600&family=Roboto+Mono:wght@400;500&display=swap",
    defaultTransparency: 0,
    defaultBackground: "solid",
    defaultRadius: "compact",
    flatHardware: true,
    light: makePalette({
      ink: "#ffffff",
      surface: "#f5f5f5",
      surface2: "#e8e8e8",
      surface3: "#dcdcdc",
      paper: "#000000",
      paperDim: "#2e2e2e",
      muted: "#525252",
      line: "#cccccc",
      lineStrong: "#111111",
      signal: "#006980",
    }),
    dark: makePalette({
      ink: "#000000",
      surface: "#121212",
      surface2: "#1d1d1d",
      surface3: "#282828",
      paper: "#ffffff",
      paperDim: "#d4d4d4",
      muted: "#a3a3a3",
      line: "#262626",
      lineStrong: "#4f4f4f",
      signal: "#1ba1e2",
    }),
  },
  // 18. Android 5.0 (Lollipop)
  {
    id: "android-lollipop",
    label: "Android 5.0 (Lollipop)",
    category: "mobile-classic",
    inspiration: "Nostalgia UI #18 · Material Design 1.0 clásico",
    description: "Papel táctil con elevaciones definidas, acento índigo/teal clásico y tipografía Roboto.",
    fontsLabel: "Roboto + Roboto Mono",
    displayStack: '"Roboto", system-ui, sans-serif',
    sansStack: '"Roboto", system-ui, sans-serif',
    monoStack: '"Roboto Mono", ui-monospace, monospace',
    googleFontsHref:
      "https://fonts.googleapis.com/css2?family=Roboto:wght@400;500;700&family=Roboto+Mono:wght@400;500&display=swap",
    defaultTransparency: 0,
    defaultBackground: "solid",
    defaultRadius: "compact",
    light: makePalette({
      ink: "#eeeeee",
      surface: "#ffffff",
      surface2: "#f5f5f5",
      surface3: "#e0e0e0",
      paper: "#212121",
      paperDim: "#424242",
      muted: "#616161",
      line: "#dcdcdc",
      lineStrong: "#9e9e9e",
      signal: "#303f9f",
    }),
    dark: makePalette({
      ink: "#161a1d",
      surface: "#21272b",
      surface2: "#2a3238",
      surface3: "#353f47",
      paper: "#eceff1",
      paperDim: "#cfd8dc",
      muted: "#9fb0b8",
      line: "#37434d",
      lineStrong: "#546e7a",
      signal: "#4dd0e1",
    }),
  },
  // 19. Arch + KDE Plasma (Custom)
  {
    id: "arch-kde",
    label: "Arch + KDE Plasma",
    category: "modern-os",
    inspiration: "Nostalgia UI #19 · Breeze oscuro + azul Arch #1793D1",
    description: "Escritorio Linux personalizable con precisión Breeze, azul Arch y cristal técnico sutil.",
    fontsLabel: "Plus Jakarta Sans + JetBrains Mono",
    displayStack: '"Plus Jakarta Sans", system-ui, sans-serif',
    sansStack: '"Plus Jakarta Sans", system-ui, sans-serif',
    monoStack: '"JetBrains Mono", ui-monospace, monospace',
    googleFontsHref:
      "https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&display=swap",
    defaultTransparency: 18,
    defaultBackground: "tonal",
    defaultRadius: "balanced",
    light: makePalette({
      ink: "#eff2f6",
      surface: "#fcfdfe",
      surface2: "#e4eaf1",
      surface3: "#d4dde8",
      paper: "#171c22",
      paperDim: "#36414d",
      muted: "#4d5b6b",
      line: "#c7d3e0",
      lineStrong: "#8da6bf",
      signal: "#0f6ca3",
    }),
    dark: makePalette({
      ink: "#14181e",
      surface: "#1b212a",
      surface2: "#232b37",
      surface3: "#2d3746",
      paper: "#eff4f9",
      paperDim: "#c1cedb",
      muted: "#95a7b9",
      line: "#2e3948",
      lineStrong: "#48607a",
      signal: "#39b5f2",
    }),
  },
  // 20. Teletext / CRT Broadcast
  {
    id: "teletext-crt",
    label: "Teletext / CRT Broadcast",
    category: "tui",
    inspiration: "Nostalgia UI #20 · Señal de radiodifusión CRT y Teletexto",
    description: "Fósforo verde/amarillo de monitor broadcast, scanlines sutiles y tipografía pixel broadcast.",
    fontsLabel: "VT323 + Press Start 2P",
    displayStack: '"Press Start 2P", "VT323", monospace',
    sansStack: '"VT323", ui-monospace, monospace',
    monoStack: '"VT323", ui-monospace, monospace',
    googleFontsHref:
      "https://fonts.googleapis.com/css2?family=Press+Start+2P&family=VT323&display=swap",
    defaultTransparency: 0,
    defaultBackground: "solid",
    defaultRadius: "compact",
    tuiMode: true,
    crtScanlines: true,
    flatHardware: true,
    light: makePalette({
      ink: "#f2f5e6",
      surface: "#fafcf2",
      surface2: "#e6ecd4",
      surface3: "#d7e0bc",
      paper: "#111b0d",
      paperDim: "#283b20",
      muted: "#3f5734",
      line: "#a8b88d",
      lineStrong: "#1f5e16",
      signal: "#166111",
    }),
    dark: makePalette({
      ink: "#050907",
      surface: "#0b120e",
      surface2: "#121e17",
      surface3: "#1a2b21",
      paper: "#e6ff70",
      paperDim: "#b8e678",
      muted: "#87c78f",
      line: "#23472c",
      lineStrong: "#4ae868",
      signal: "#3ff569",
    }),
  },
];

export const ALL_THEME_PRESETS: ThemePresetMeta[] = [...RADIO_PRESETS, ...NOSTALGIA_PRESETS];
/** Alias de compatibilidad hacia atrás. */
export const UI_PRESETS: ThemePresetMeta[] = ALL_THEME_PRESETS;

/**
 * Presets cuyo aspecto "de fabrica" es oscuro. (por que: las capturas de docs los
 * muestran asi, y antes al elegirlos se conservaba tu modo anterior, por lo que
 * se veian distintos a las capturas. cuando: v3.1.1)
 */
export const DARK_SHOWCASE_PRESETS: readonly string[] = [
  "nothing-os",
  "catppuccin-gnome",
  "opencode-tui",
  "webos",
  "windows-phone-metro",
  "arch-kde",
  "teletext-crt",
];

/** Modo (claro/oscuro) con el que cada preset luce como en sus capturas oficiales. */
export function presetShowcaseMode(id: string): "light" | "dark" {
  return DARK_SHOWCASE_PRESETS.includes(id) ? "dark" : "light";
}

/** Redondeo nativo (0-100) de cada tema; los temas retro de hardware son rectos y los de Apple, muy redondos. */
const PRESET_CORNER_RADIUS: Record<string, number> = {
  "ios-27": 100,
  "liquid-glass": 100,
  "ios-7": 70,
  "iphone-os-1": 60,
  "macos-x-aqua": 70,
  "windows-xp": 25,
  "windows-95": 0,
  "mac-system-1": 0,
  beos: 5,
  "teletext-crt": 0,
  "opencode-tui": 0,
  "windows-phone-metro": 0,
  nothing: 12,
  "nothing-os": 12,
  "arch-kde": 30,
};

/** Redondeo 0-100 con el que arranca un tema (el usuario lo ajusta despues). */
export function presetCornerRadius(id: string): number {
  if (id in PRESET_CORNER_RADIUS) return PRESET_CORNER_RADIUS[id];
  const r = findThemePreset(id).defaultRadius;
  return r === "compact" ? 18 : r === "pill" ? 85 : 42;
}

export function findThemePreset(id: string | null | undefined): ThemePresetMeta {
  if (!id) return RADIO_PRESETS[0];
  // Migración automática de presets anteriores v3.0.0
  const normalized =
    id === "apple-music"
      ? "nothing"
      : id === "material-you"
        ? "material-you-expressive"
        : id;
  return ALL_THEME_PRESETS.find((p) => p.id === normalized) ?? RADIO_PRESETS[0];
}

export type FontPairingMeta = {
  id: FontPairingId;
  label: string;
  displayLabel: string;
  sansLabel: string;
  displayStack: string;
  sansStack: string;
  googleFontsHref: string | null;
};

export const FONT_PAIRINGS: FontPairingMeta[] = [
  {
    id: "preset-auto",
    label: "Automática del tema (Nostalgia UI)",
    displayLabel: "Fuente del preset",
    sansLabel: "Fuente del preset",
    displayStack: '"Times New Roman", Times, Georgia, serif',
    sansStack: '"Inter", system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    googleFontsHref: null,
  },
  {
    id: "classic-times-inter",
    label: "Clásica Editorial (Base)",
    displayLabel: "Times New Roman",
    sansLabel: "Inter",
    displayStack: '"Times New Roman", Times, Georgia, serif',
    sansStack: '"Inter", system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    googleFontsHref: null,
  },
  {
    id: "modern-fraunces-jakarta",
    label: "Editorial Contemporánea",
    displayLabel: "Fraunces",
    sansLabel: "Plus Jakarta Sans",
    displayStack: '"Fraunces", "Times New Roman", Georgia, serif',
    sansStack: '"Plus Jakarta Sans", "Inter", system-ui, sans-serif',
    googleFontsHref:
      "https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,600;9..144,700&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap",
  },
  {
    id: "studio-instrument-dm",
    label: "Estudio Suizo",
    displayLabel: "Instrument Serif",
    sansLabel: "DM Sans",
    displayStack: '"Instrument Serif", "Times New Roman", Georgia, serif',
    sansStack: '"DM Sans", "Inter", system-ui, sans-serif',
    googleFontsHref:
      "https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Instrument+Serif:ital@0;1&display=swap",
  },
  {
    id: "magazine-playfair-manrope",
    label: "Revista Sonora",
    displayLabel: "Playfair Display",
    sansLabel: "Manrope",
    displayStack: '"Playfair Display", "Times New Roman", Georgia, serif',
    sansStack: '"Manrope", "Inter", system-ui, sans-serif',
    googleFontsHref:
      "https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700&family=Playfair+Display:wght@600;700&display=swap",
  },
  {
    id: "sonic-space-inter",
    label: "Hardware Geométrico",
    displayLabel: "Space Grotesk",
    sansLabel: "Inter",
    displayStack: '"Space Grotesk", "Inter", system-ui, sans-serif',
    sansStack: '"Inter", system-ui, -apple-system, sans-serif',
    googleFontsHref:
      "https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@600;700&display=swap",
  },
];

export const CURATED_ACCENTS = [
  { name: "Naranja Freqüencia", hex: "#E85D04" },
  { name: "Rojo Nothing", hex: "#D71921" },
  { name: "Esmeralda Radio", hex: "#1B8A5A" },
  { name: "Cobalto Hi-Fi", hex: "#1D63DC" },
  { name: "Mauve Catppuccin", hex: "#8839EF" },
  { name: "Ámbar Vinilo", hex: "#C97B12" },
  { name: "Teal Analógico", hex: "#0F766E" },
] as const;

export const DEFAULT_CUSTOMIZATION: UiCustomization = {
  themePref: "auto",
  preset: "editorial",
  accentHex: null,
  transparency: 8,
  backgroundStyle: "editorial-grain",
  fontPairing: "preset-auto",
  radiusScale: "balanced",
  cornerRadius: 42,
  magneticCursor: true,
};

export const CUSTOMIZATION_STORAGE_KEY = "nostalgia_ui_theme_v31";
export const LEGACY_STORAGE_KEY = "fq_ui_custom_v3";

export function migrateLegacyCustomization(raw: unknown): UiCustomization {
  if (!raw || typeof raw !== "object") return DEFAULT_CUSTOMIZATION;
  const obj = raw as Partial<UiCustomization> & { preset?: string };
  const resolvedPreset = findThemePreset(obj.preset).id;
  return {
    themePref:
      obj.themePref === "light" || obj.themePref === "dark" || obj.themePref === "auto"
        ? obj.themePref
        : DEFAULT_CUSTOMIZATION.themePref,
    preset: resolvedPreset,
    accentHex:
      typeof obj.accentHex === "string" && /^#[0-9a-fA-F]{6}$/.test(obj.accentHex)
        ? obj.accentHex
        : null,
    transparency:
      typeof obj.transparency === "number" && Number.isFinite(obj.transparency)
        ? Math.max(0, Math.min(100, Math.round(obj.transparency)))
        : DEFAULT_CUSTOMIZATION.transparency,
    backgroundStyle:
      obj.backgroundStyle === "solid" ||
      obj.backgroundStyle === "tonal" ||
      obj.backgroundStyle === "warm-glow" ||
      obj.backgroundStyle === "editorial-grain"
        ? obj.backgroundStyle
        : DEFAULT_CUSTOMIZATION.backgroundStyle,
    fontPairing: FONT_PAIRINGS.some((f) => f.id === obj.fontPairing)
      ? (obj.fontPairing as FontPairingId)
      : "preset-auto",
    radiusScale:
      obj.radiusScale === "compact" || obj.radiusScale === "balanced" || obj.radiusScale === "pill"
        ? obj.radiusScale
        : DEFAULT_CUSTOMIZATION.radiusScale,
    // Migracion: configuraciones viejas solo traian compact/balanced/pill.
    cornerRadius:
      typeof obj.cornerRadius === "number" && Number.isFinite(obj.cornerRadius)
        ? Math.max(0, Math.min(100, Math.round(obj.cornerRadius)))
        : obj.radiusScale === "compact"
          ? 18
          : obj.radiusScale === "pill"
            ? 72
            : DEFAULT_CUSTOMIZATION.cornerRadius,
    magneticCursor: typeof obj.magneticCursor === "boolean" ? obj.magneticCursor : true,
  };
}
