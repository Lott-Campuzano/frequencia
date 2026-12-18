/**
 * Audaz — Tipos canónicos del motor de animaciones de Nostalgia UI.
 *
 * Motor propio diseñado como reemplazo completo de Framer Motion / Motion
 * (Framer B.V. / Matt Perry, licencia MIT — https://github.com/motiondivision/motion),
 * funcionando de forma unificada en React y en HTML/CSS/JS vanilla sin dependencias externas.
 */

export type AudazReducedMotionPolicy = "user" | "always" | "never";

export type AudazCubicBezier = readonly [number, number, number, number];

export type AudazEasingName =
  | "linear"
  | "easeIn"
  | "easeOut"
  | "easeInOut"
  | "awwwards"
  | "anticipate";

export type AudazEasingFunction = (t: number) => number;

export type AudazSpringPresetName =
  | "tactile"
  | "soft"
  | "hero"
  | "magnetic"
  | "snappy"
  | "bouncy";

export interface AudazSpringConfig {
  type?: "spring";
  stiffness?: number;
  damping?: number;
  mass?: number;
  velocity?: number;
  restDelta?: number;
  restSpeed?: number;
  maxDurationSec?: number;
}

export type AudazDelayResolver = (index: number, total: number) => number;

export interface AudazMotionBlurOptions {
  /** Activa o desactiva el Motion Blur direccional impulsado por Bokeh (`movimiento`). */
  enabled?: boolean;
  /** Factor de expresividad [0..1.5] (por defecto 0.65). */
  intensity?: number;
  /** Ángulo de obturador cinematográfico en grados [0..360] (por defecto 180°). */
  shutterAngle?: number;
  /** Apertura equivalente f-stop delegada a Bokeh [1.2..16] (por defecto 2.8). */
  aperture?: number;
  /** Radio máximo en píxeles [0..24], acotado por Bokeh en modo bajo consumo (por defecto 10). */
  maxBlurPx?: number;
  /** Umbral de velocidad mínima (px/s) por debajo del cual el elemento se mantiene 100% nítido. */
  thresholdPxPerSec?: number;
  /** Activa el tope de bajo consumo del motor Bokeh (`lowPowerRadiusCap`). */
  lowPower?: boolean;
  /** Estrategia de renderizado: SVG anisotrópico (`feGaussianBlur`), CSS `filter: blur()` o automático. */
  renderMode?: "auto" | "svg" | "css";
}

export interface AudazMotionBlurMetrics {
  blurX: number;
  blurY: number;
  magnitude: number;
  angleDeg: number;
  speed: number;
  active: boolean;
  bokehCapPx: number;
}

export interface AudazTransition extends AudazSpringConfig {
  type?: "spring" | "tween" | "inertia";
  spring?: AudazSpringPresetName;
  duration?: number;
  delay?: number | AudazDelayResolver;
  ease?: AudazCubicBezier | AudazEasingName | AudazEasingFunction | string;
  repeat?: number;
  repeatType?: "loop" | "reverse" | "mirror";
  staggerChildren?: number;
  delayChildren?: number;
  /** Motion Blur direccional impulsado por Bokeh durante la transición. */
  motionBlur?: boolean | AudazMotionBlurOptions;
  onUpdate?: (latest: number) => void;
  onComplete?: () => void;
}

export type AudazScalar = number | string;
export type AudazAnimatableValue = AudazScalar | readonly AudazScalar[];

export interface AudazStyleProps {
  x?: AudazAnimatableValue;
  y?: AudazAnimatableValue;
  z?: AudazAnimatableValue;
  scale?: AudazAnimatableValue;
  scaleX?: AudazAnimatableValue;
  scaleY?: AudazAnimatableValue;
  rotate?: AudazAnimatableValue;
  rotateX?: AudazAnimatableValue;
  rotateY?: AudazAnimatableValue;
  skewX?: AudazAnimatableValue;
  skewY?: AudazAnimatableValue;
  opacity?: AudazAnimatableValue;
  width?: AudazAnimatableValue;
  height?: AudazAnimatableValue;
  top?: AudazAnimatableValue;
  left?: AudazAnimatableValue;
  right?: AudazAnimatableValue;
  bottom?: AudazAnimatableValue;
  borderRadius?: AudazAnimatableValue;
  backgroundColor?: AudazAnimatableValue;
  color?: AudazAnimatableValue;
  borderColor?: AudazAnimatableValue;
  filter?: AudazAnimatableValue;
  clipPath?: AudazAnimatableValue;
  transform?: AudazAnimatableValue;
  [cssProp: string]: AudazAnimatableValue | AudazTransition | undefined;
}

export interface AudazVariant extends AudazStyleProps {
  transition?: AudazTransition;
}

export type AudazVariants = Record<string, AudazVariant>;

export type AudazTarget = AudazVariant | string | false | null | undefined;

export interface AudazViewportOptions {
  once?: boolean;
  amount?: "some" | "all" | number;
  margin?: string;
}

export interface AudazDragConstraints {
  left?: number;
  right?: number;
  top?: number;
  bottom?: number;
}

export interface AudazDragInfo {
  point?: { x: number; y: number };
  offset: { x: number; y: number };
  velocity?: { x: number; y: number };
}

export interface AudazDragOptions {
  axis?: boolean | "x" | "y";
  constraints?: AudazDragConstraints | null;
  elastic?: number;
  snapToOrigin?: boolean;
  spring?: AudazSpringConfig;
  motionBlur?: boolean | AudazMotionBlurOptions;
  onDragStart?: (event: Event, info: AudazDragInfo) => void;
  onDrag?: (event: Event, info: AudazDragInfo) => void;
  onDragEnd?: (event: Event, info: AudazDragInfo) => void;
}

export interface AudazMotionConfig {
  reducedMotion: AudazReducedMotionPolicy;
  transition: AudazTransition;
  motionBlur: AudazMotionBlurOptions;
}

export interface AudazMotionValue<T = number> {
  get(): T;
  getPrevious(): T;
  getVelocity(): number;
  set(next: T): void;
  on(event: "change", listener: (latest: T, previous: T) => void): () => void;
  destroy(): void;
}

export interface AudazSpringValue extends AudazMotionValue<number> {
  jump(next: number): void;
}

export interface AudazPlaybackControls {
  finished: Promise<void>;
  animations?: Animation[];
  stop(): void;
  cancel(): void;
}

export interface AudazAnimationControls {
  mount(el: HTMLElement | null): () => void;
  set(props: AudazStyleProps): void;
  start(keyframesOrProps: AudazStyleProps | AudazStyleProps[], transition?: AudazTransition): Promise<void>;
  stop(): void;
}

export interface AudazGestureConfig {
  variants?: AudazVariants | null;
  initial?: AudazTarget;
  animate?: AudazTarget;
  whileHover?: AudazTarget;
  whileTap?: AudazTarget;
  whileFocus?: AudazTarget;
  whileInView?: AudazTarget;
  transition?: AudazTransition;
  viewport?: AudazViewportOptions;
  motionBlur?: boolean | AudazMotionBlurOptions;
}

export interface AudazFactoryConfig extends AudazGestureConfig {
  drag?: boolean | "x" | "y";
  dragConstraints?: AudazDragConstraints | null;
  dragElastic?: number;
  dragSnapToOrigin?: boolean;
  onDragStart?: (event: Event, info: AudazDragInfo) => void;
  onDrag?: (event: Event, info: AudazDragInfo) => void;
  onDragEnd?: (event: Event, info: AudazDragInfo) => void;
  magnetic?: boolean;
  magneticStrength?: number;
  spatial?: boolean;
  maxTiltDeg?: number;
}

export interface AudazCreditsInfo {
  engine: "Audaz";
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
