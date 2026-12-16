/**
 * Tokens, presets, tipografías Google Fonts y motor reactivo Claro/Oscuro
 * del Sistema de Diseño de La Freqüencia (`frequencia-design-system`).
 *
 * Inspiraciones: Deezer, Apple Music, OpenTune (Material You), Spotify y SoundCloud.
 * Directriz tipográfica base:
 * - Títulos por defecto: `Times New Roman`
 * - Cuerpo/interfaz por defecto: `Inter`
 * - Cero rastros de `Helvetica` en toda la aplicación.
 */

export type ThemePref = "auto" | "light" | "dark";
export type ResolvedTheme = "light" | "dark";

export type UiPresetId =
  | "editorial"
  | "material-you"
  | "liquid-glass"
  | "apple-music"
  | "spotify"
  | "soundcloud";

export type BackgroundStyleId = "solid" | "tonal" | "warm-glow" | "editorial-grain";

export type FontPairingId =
  | "classic-times-inter"
  | "modern-fraunces-jakarta"
  | "studio-instrument-dm"
  | "magazine-playfair-manrope"
  | "sonic-space-inter";

export type UiCustomization = {
  themePref: ThemePref;
  preset: UiPresetId;
  accentHex: string;
  /** Nivel de transparencia de paneles (0 = sólido, 65 = traslúcido máximo). */
  transparency: number;
  backgroundStyle: BackgroundStyleId;
  fontPairing: FontPairingId;
  /** Nivel de redondez táctil (compact, balanced, pill). */
  radiusScale: "compact" | "balanced" | "pill";
};

export type UiPresetMeta = {
  id: UiPresetId;
  label: string;
  inspiration: string;
  description: string;
  defaultAccentLight: string;
  defaultAccentDark: string;
  defaultTransparency: number;
  defaultBackground: BackgroundStyleId;
  defaultRadius: UiCustomization["radiusScale"];
};

export const UI_PRESETS: UiPresetMeta[] = [
  {
    id: "editorial",
    label: "Editorial Clásico",
    inspiration: "La Freqüencia Original",
    description: "Papel cálido, contraste nítido y precisión táctil de consola.",
    defaultAccentLight: "#D94E1F",
    defaultAccentDark: "#FF7838",
    defaultTransparency: 8,
    defaultBackground: "editorial-grain",
    defaultRadius: "balanced",
  },
  {
    id: "material-you",
    label: "Material You",
    inspiration: "OpenTune · Android Expressive",
    description: "Superficies tonales orgánicas, esquinas amplias y acentos envolventes.",
    defaultAccentLight: "#2E6A4E",
    defaultAccentDark: "#7ED8A9",
    defaultTransparency: 14,
    defaultBackground: "tonal",
    defaultRadius: "pill",
  },
  {
    id: "liquid-glass",
    label: "Liquid Glass",
    inspiration: "Vidrio refractivo · Profundidad",
    description: "Capas traslúcidas con desenfoque dinámico y bisel especular reactivo.",
    defaultAccentLight: "#0D6EFD",
    defaultAccentDark: "#60A5FA",
    defaultTransparency: 46,
    defaultBackground: "warm-glow",
    defaultRadius: "pill",
  },
  {
    id: "apple-music",
    label: "Apple Music",
    inspiration: "Apple Music · Claridad",
    description: "Profundidad limpia, tipografía serena y controles de vidrio aterciopelado.",
    defaultAccentLight: "#D62839",
    defaultAccentDark: "#FB5A6B",
    defaultTransparency: 30,
    defaultBackground: "tonal",
    defaultRadius: "balanced",
  },
  {
    id: "spotify",
    label: "Spotify",
    inspiration: "Spotify · Contraste directo",
    description: "Tarjetas densas de alto contraste y respuesta física inmediata.",
    defaultAccentLight: "#16803C",
    defaultAccentDark: "#22C55E",
    defaultTransparency: 6,
    defaultBackground: "solid",
    defaultRadius: "balanced",
  },
  {
    id: "soundcloud",
    label: "SoundCloud",
    inspiration: "SoundCloud · Estudio independiente",
    description: "Energía naranja de forma de onda y sensación de equipo físico.",
    defaultAccentLight: "#E65100",
    defaultAccentDark: "#FF7724",
    defaultTransparency: 10,
    defaultBackground: "editorial-grain",
    defaultRadius: "compact",
  },
];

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
    id: "classic-times-inter",
    label: "Clásica Editorial (Base)",
    displayLabel: "Times New Roman",
    sansLabel: "Inter",
    displayStack: '"Times New Roman", Times, Georgia, serif',
    sansStack: '"Inter", system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    googleFontsHref: null, // Inter ya se precarga en layout.tsx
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
  { name: "Carmesí Studio", hex: "#D62839" },
  { name: "Esmeralda Radio", hex: "#1B8A5A" },
  { name: "Cobalto Hi-Fi", hex: "#1D63DC" },
  { name: "Ámbar Vinilo", hex: "#C97B12" },
  { name: "Teal Analógico", hex: "#0F766E" },
  { name: "Vino Nocturno", hex: "#9B2242" },
] as const;

export const DEFAULT_CUSTOMIZATION: UiCustomization = {
  themePref: "auto",
  preset: "editorial",
  accentHex: "#E85D04",
  transparency: 10,
  backgroundStyle: "editorial-grain",
  fontPairing: "classic-times-inter",
  radiusScale: "balanced",
};

export const CUSTOMIZATION_STORAGE_KEY = "fq_ui_custom_v3";

export function hexToRgbTuple(hex: string): [number, number, number] {
  const clean = hex.replace("#", "").trim();
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return [232, 93, 4];
  return [
    Number.parseInt(clean.slice(0, 2), 16),
    Number.parseInt(clean.slice(2, 4), 16),
    Number.parseInt(clean.slice(4, 6), 16),
  ];
}

/**
 * Ajusta automáticamente la luminosidad del acento elegido para garantizar
 * contraste legible tanto en modo claro como en modo oscuro (WCAG AA).
 */
export function adaptAccentForTheme(
  hex: string,
  resolved: ResolvedTheme,
): { hex: string; rgb: string; onAccent: string } {
  const [r0, g0, b0] = hexToRgbTuple(hex);
  const lum = (0.2126 * r0 + 0.7152 * g0 + 0.0722 * b0) / 255;

  let r = r0;
  let g = g0;
  let b = b0;

  if (resolved === "dark" && lum < 0.34) {
    // Eleva suavemente en modo oscuro para mantener legibilidad sobre fondo carbón
    const boost = 0.42;
    r = Math.round(r0 + (255 - r0) * boost);
    g = Math.round(g0 + (255 - g0) * boost);
    b = Math.round(b0 + (255 - b0) * boost);
  } else if (resolved === "light" && lum > 0.68) {
    // Oscurece en modo claro para evitar acentos lavados sobre papel claro
    const factor = 0.62;
    r = Math.round(r0 * factor);
    g = Math.round(g0 * factor);
    b = Math.round(b0 * factor);
  }

  const finalLum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  const toHex = (n: number) => Math.max(0, Math.min(255, n)).toString(16).padStart(2, "0");

  return {
    hex: `#${toHex(r)}${toHex(g)}${toHex(b)}`,
    rgb: `${r} ${g} ${b}`,
    onAccent: finalLum > 0.56 ? "#121212" : "#ffffff",
  };
}

export function resolveThemeByClock(pref: ThemePref, date = new Date()): ResolvedTheme {
  if (pref === "light" || pref === "dark") return pref;
  const h = date.getHours();
  return h >= 7 && h < 19 ? "light" : "dark";
}
