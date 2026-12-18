/**
 * Nostalgia Tailwind Engine — Tipos canónicos de la réplica interna de Tailwind CSS.
 *
 * Créditos y atribución obligatoria:
 * Basado en Tailwind CSS (Tailwind Labs Inc., licencia MIT — https://github.com/tailwindlabs/tailwindcss).
 * Replicado e integrado dentro de Nostalgia UI para eliminar cualquier dependencia externa de `tailwindcss`.
 */

export interface NostalgiaTailwindTheme {
  screens: Record<string, string>;
  colors: Record<string, string | Record<string, string>>;
  spacing: Record<string, string>;
  fontFamily: Record<string, string | string[]>;
  fontSize: Record<string, [string, string] | string>;
  fontWeight: Record<string, string>;
  letterSpacing: Record<string, string>;
  lineHeight: Record<string, string>;
  borderRadius: Record<string, string>;
  boxShadow: Record<string, string>;
  maxWidth: Record<string, string>;
  zIndex: Record<string, string>;
  blur: Record<string, string>;
  keyframes: Record<string, Record<string, Record<string, string>>>;
  animation: Record<string, string>;
}

export interface NostalgiaTailwindConfig {
  content?: string[];
  darkMode?: "class" | "media" | "selector" | ["selector", string];
  theme?: Partial<NostalgiaTailwindTheme> & {
    extend?: Partial<NostalgiaTailwindTheme>;
  };
  plugins?: unknown[];
  important?: boolean | string;
}

export interface CompiledUtilityRule {
  token: string;
  selector: string;
  declarations: Record<string, string>;
  mediaQueries: string[];
  containerQueries: string[];
  supportsQueries: string[];
  order: number;
}

export interface TailwindCreditsInfo {
  engine: "Nostalgia Tailwind Engine";
  license: "MIT";
  basedOn: {
    name: string;
    author: string;
    repository: string;
    docs: string;
    license: string;
  };
  statement: string;
}
