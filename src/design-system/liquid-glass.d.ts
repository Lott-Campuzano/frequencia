/**
 * Declaraciones de tipos TypeScript para el motor refractivo `liquid-glass.js`
 * (adaptado de `gentpan/liquidglass` / liquidglass.dev).
 */

export interface LiquidGlassOptions {
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  radius?: number;
  refraction?: number;
  bezel?: number;
  curvature?: number;
  ior?: number;
  invert?: boolean;
  chroma?: number;
  blur?: number;
  specular?: number;
  specularWidth?: number;
  lightAngle?: number;
  mapScale?: number;
  fit?: boolean;
  clip?: boolean;
  mode?: "filter" | "backdrop";
  fallback?: boolean;
  sync?: boolean;
  hidden?: boolean;
}

export interface LiquidGlassController {
  update(patch?: Partial<LiquidGlassOptions>): void;
  destroy(): void;
}

export interface LiquidSpringOptions {
  stiffness?: number;
  damping?: number;
  mass?: number;
}

export interface LiquidSpringController {
  set(target: number): void;
  jump(value: number): void;
  readonly value: number;
  stop(): void;
}

export declare const DEFAULTS: Readonly<Required<Pick<
  LiquidGlassOptions,
  | "x"
  | "y"
  | "width"
  | "height"
  | "radius"
  | "refraction"
  | "bezel"
  | "curvature"
  | "ior"
  | "invert"
  | "chroma"
  | "blur"
  | "specular"
  | "specularWidth"
  | "lightAngle"
  | "mapScale"
>>>;

export declare const engine: "blink" | "gecko" | "webkit" | "unknown";
export declare const reducedMotion: boolean;

export declare function renderLensMap(
  options?: LiquidGlassOptions,
  scale?: number,
): { canvas: HTMLCanvasElement; width: number; height: number; scale: number };

export declare function createGlass(
  target: HTMLElement,
  options?: LiquidGlassOptions,
): LiquidGlassController;

export declare function createSpring(
  initial: number,
  onUpdate: (value: number) => void,
  options?: LiquidSpringOptions,
): LiquidSpringController;
