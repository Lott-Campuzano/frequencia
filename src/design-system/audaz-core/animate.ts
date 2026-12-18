/**
 * Audaz — Motor `animate()`, `stagger()`, `sequence()` y `AudazConfig` (`MotionConfig`).
 * Ejecuta resortes físicos compilados a CSS `linear(...)` sobre Web Animations API (WAAPI)
 * y soporta arreglos de keyframes por propiedad estilo Framer Motion (`{ scale: [1, 1.55], opacity: [0.85, 0] }`).
 * Respeta estrictamente `prefers-reduced-motion: reduce`.
 */

import {
  AWWWARDS_EASE,
  EASINGS,
  solveSpring,
  SPRING_PRESETS,
  springToCssLinear,
} from "./spring";
import {
  createBokehMotionBlur,
  DEFAULT_MOTION_BLUR_OPTIONS,
  normalizeMotionBlurOptions,
} from "./motion-blur";
import type {
  AudazDelayResolver,
  AudazEasingName,
  AudazMotionConfig,
  AudazPlaybackControls,
  AudazScalar,
  AudazStyleProps,
  AudazTransition,
} from "./types";

let globalConfig: AudazMotionConfig = {
  reducedMotion: "user",
  transition: { duration: 0.36, ease: AWWWARDS_EASE },
  motionBlur: { ...DEFAULT_MOTION_BLUR_OPTIONS },
};

export function setAudazConfig(patch: Partial<AudazMotionConfig> = {}): AudazMotionConfig {
  globalConfig = {
    ...globalConfig,
    ...patch,
    motionBlur: patch.motionBlur
      ? { ...globalConfig.motionBlur, ...patch.motionBlur }
      : globalConfig.motionBlur,
  };
  return { ...globalConfig, motionBlur: { ...globalConfig.motionBlur } };
}

export function getAudazConfig(): AudazMotionConfig {
  return { ...globalConfig, motionBlur: { ...globalConfig.motionBlur } };
}

export const setMotionConfig = setAudazConfig;
export const getMotionConfig = getAudazConfig;

export function isReducedMotion(): boolean {
  if (globalConfig.reducedMotion === "always") return true;
  if (globalConfig.reducedMotion === "never") return false;
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

const TRANSFORM_KEYS = new Set([
  "x",
  "y",
  "z",
  "scale",
  "scaleX",
  "scaleY",
  "rotate",
  "rotateX",
  "rotateY",
  "skewX",
  "skewY",
]);

const PX_KEYS = new Set([
  "width",
  "height",
  "top",
  "left",
  "right",
  "bottom",
  "borderRadius",
  "fontSize",
  "gap",
  "padding",
  "margin",
]);

function formatUnit(key: string, val: AudazScalar): string {
  if (typeof val === "string") return val;
  if (key === "x" || key === "y" || key === "z" || PX_KEYS.has(key)) return `${val}px`;
  if (key.startsWith("rotate") || key.startsWith("skew")) return `${val}deg`;
  return String(val);
}

/** Construye una cadena CSS `transform` a partir de propiedades abreviadas estilo Framer Motion. */
export function buildTransformString(props: Record<string, AudazScalar>): string {
  const parts: string[] = [];
  if (props.x !== undefined || props.y !== undefined || props.z !== undefined) {
    parts.push(
      `translate3d(${formatUnit("x", props.x ?? 0)}, ${formatUnit("y", props.y ?? 0)}, ${formatUnit("z", props.z ?? 0)})`,
    );
  }
  if (props.scale !== undefined) parts.push(`scale(${props.scale})`);
  if (props.scaleX !== undefined) parts.push(`scaleX(${props.scaleX})`);
  if (props.scaleY !== undefined) parts.push(`scaleY(${props.scaleY})`);
  if (props.rotate !== undefined) parts.push(`rotate(${formatUnit("rotate", props.rotate)})`);
  if (props.rotateX !== undefined) parts.push(`rotateX(${formatUnit("rotateX", props.rotateX)})`);
  if (props.rotateY !== undefined) parts.push(`rotateY(${formatUnit("rotateY", props.rotateY)})`);
  if (props.skewX !== undefined) parts.push(`skewX(${formatUnit("skewX", props.skewX)})`);
  if (props.skewY !== undefined) parts.push(`skewY(${formatUnit("skewY", props.skewY)})`);
  return parts.join(" ");
}

/** Normaliza un fotograma estilo Audaz/Framer Motion a propiedades CSS puras. */
export function normalizeStyleProps(props: AudazStyleProps = {}): Record<string, string | number> {
  const css: Record<string, string | number> = {};
  const transformBag: Record<string, AudazScalar> = {};
  let hasTransform = false;

  for (const [key, raw] of Object.entries(props)) {
    if (raw === undefined || key === "transition") continue;
    const val = Array.isArray(raw) ? raw[raw.length - 1] : raw;
    if (val === undefined || typeof val === "object") continue;
    if (TRANSFORM_KEYS.has(key)) {
      transformBag[key] = val as AudazScalar;
      hasTransform = true;
    } else if (typeof val === "number" && PX_KEYS.has(key)) {
      css[key] = `${val}px`;
    } else {
      css[key] = val as string | number;
    }
  }

  if (hasTransform) {
    css.transform = buildTransformString(transformBag);
  }
  return css;
}

/**
 * Expande tanto arreglos de frames (`[{ opacity: 0 }, { opacity: 1 }]`)
 * como objetos con arreglos por propiedad (`{ scale: [1, 1.55], opacity: [0.85, 0] }`)
 * a una lista de keyframes CSS lista para WAAPI.
 */
export function expandKeyframes(
  target: AudazStyleProps | AudazStyleProps[],
): Record<string, string | number>[] {
  if (Array.isArray(target)) {
    return target.map((frame) => normalizeStyleProps(frame));
  }

  let maxLen = 1;
  for (const [k, v] of Object.entries(target)) {
    if (k === "transition") continue;
    if (Array.isArray(v) && v.length > maxLen) {
      maxLen = v.length;
    }
  }

  if (maxLen <= 1) {
    return [normalizeStyleProps(target)];
  }

  const frames: Record<string, string | number>[] = [];
  for (let i = 0; i < maxLen; i += 1) {
    const slice: AudazStyleProps = {};
    for (const [k, v] of Object.entries(target)) {
      if (k === "transition" || v === undefined) continue;
      if (Array.isArray(v)) {
        slice[k] = v[Math.min(i, v.length - 1)];
      } else {
        slice[k] = v;
      }
    }
    frames.push(normalizeStyleProps(slice));
  }
  return frames;
}

function resolveTransitionTiming(transition: AudazTransition = {}): {
  duration: number;
  easing: string;
  delay: number;
} {
  const merged = { ...globalConfig.transition, ...transition };
  const preset = typeof merged.spring === "string" ? SPRING_PRESETS[merged.spring] : null;
  const spec = preset ? { ...preset, ...merged } : merged;

  if (isReducedMotion()) {
    return { duration: 1, easing: "linear", delay: 0 };
  }

  const rawDelay = typeof spec.delay === "number" ? spec.delay : 0;
  const delay = Math.max(0, Math.round(rawDelay * 1000));

  if (spec.type === "spring" || spec.stiffness !== undefined) {
    const compiled = springToCssLinear(spec);
    return { duration: compiled.durationMs, easing: compiled.easing, delay };
  }

  const duration = Math.max(1, Math.round((spec.duration ?? 0.36) * 1000));
  let easing = "cubic-bezier(0.22, 1, 0.36, 1)";
  if (Array.isArray(spec.ease) && spec.ease.length === 4) {
    easing = `cubic-bezier(${spec.ease.join(", ")})`;
  } else if (typeof spec.ease === "string") {
    easing =
      spec.ease === "easeOut"
        ? "cubic-bezier(0, 0, 0.2, 1)"
        : spec.ease === "easeIn"
          ? "cubic-bezier(0.4, 0, 1, 1)"
          : spec.ease === "easeInOut"
            ? "cubic-bezier(0.4, 0, 0.2, 1)"
            : spec.ease;
  }

  return { duration, easing, delay };
}

function resolveElements(target: unknown): HTMLElement[] {
  if (!target) return [];
  if (typeof target === "string" && typeof document !== "undefined") {
    return Array.from(document.querySelectorAll<HTMLElement>(target));
  }
  if (Array.isArray(target)) return (target as HTMLElement[]).filter(Boolean);
  if (typeof NodeList !== "undefined" && target instanceof NodeList) {
    return Array.from(target) as HTMLElement[];
  }
  return [target as HTMLElement];
}

/** Genera retardos escalonados estilo `stagger(0.07, { startDelay: 0.02, from: "first" })`. */
export function stagger(
  stepSec = 0.07,
  { startDelay = 0, from = "first" }: { startDelay?: number; from?: "first" | "last" | "center" } = {},
): AudazDelayResolver {
  return (index: number, total: number) => {
    if (from === "last") {
      return startDelay + Math.max(0, total - 1 - index) * stepSec;
    }
    if (from === "center") {
      const center = (total - 1) / 2;
      return startDelay + Math.abs(index - center) * stepSec;
    }
    return startDelay + index * stepSec;
  };
}

function applyFinalStyles(el: HTMLElement, cssProps: Record<string, string | number>): void {
  if (!el || !el.style) return;
  for (const [k, v] of Object.entries(cssProps)) {
    if (k.startsWith("--")) el.style.setProperty(k, String(v));
    else (el.style as unknown as Record<string, string>)[k] = String(v);
  }
}

export function animate(
  from: number,
  to: number,
  transition?: AudazTransition,
): AudazPlaybackControls;
export function animate(
  target: HTMLElement | HTMLElement[] | NodeListOf<Element> | string | null,
  keyframesOrProps: AudazStyleProps | AudazStyleProps[],
  transition?: AudazTransition,
): AudazPlaybackControls;
export function animate(
  targetOrFrom: unknown,
  keyframesOrTo: unknown,
  transition: AudazTransition = {},
): AudazPlaybackControls {
  // Forma numérica (contadores, valores reactivos, audio meters)
  if (typeof targetOrFrom === "number" && typeof keyframesOrTo === "number") {
    const from = targetOrFrom;
    const to = keyframesOrTo;
    const { onUpdate, onComplete } = transition;

    if (isReducedMotion() || typeof requestAnimationFrame !== "function") {
      onUpdate?.(to);
      onComplete?.();
      return { finished: Promise.resolve(), stop: () => {}, cancel: () => {} };
    }

    const useSpring = transition.type === "spring" || transition.stiffness !== undefined;
    const spring = useSpring ? solveSpring(transition) : null;
    const durationMs = spring ? spring.durationMs : Math.max(1, (transition.duration ?? 0.36) * 1000);
    const easeFn =
      typeof transition.ease === "function"
        ? transition.ease
        : typeof transition.ease === "string" && transition.ease in EASINGS
          ? EASINGS[transition.ease as AudazEasingName]
          : EASINGS.awwwards;

    let cancelled = false;
    let rafId = 0;
    const startTs = performance.now();

    const finished = new Promise<void>((resolve) => {
      const frame = (now: number) => {
        if (cancelled) {
          resolve();
          return;
        }
        const progress = Math.min(1, Math.max(0, (now - startTs) / durationMs));
        const eased = spring ? spring.at(progress) : easeFn(progress);
        onUpdate?.(from + (to - from) * eased);
        if (progress < 1) {
          rafId = requestAnimationFrame(frame);
        } else {
          onUpdate?.(to);
          onComplete?.();
          resolve();
        }
      };
      rafId = requestAnimationFrame(frame);
    });

    const stop = () => {
      cancelled = true;
      if (rafId) cancelAnimationFrame(rafId);
    };
    return { finished, stop, cancel: stop };
  }

  // Forma DOM (elemento, lista o selector CSS)
  const elements = resolveElements(targetOrFrom);
  const animations: Animation[] = [];
  const blurControllers: Array<ReturnType<typeof createBokehMotionBlur>> = [];
  const delayResolver = typeof transition.delay === "function" ? transition.delay : null;
  const rawFrames = expandKeyframes(keyframesOrTo as AudazStyleProps | AudazStyleProps[]);
  const finalFrame = rawFrames[rawFrames.length - 1] ?? {};

  const parsePx = (raw: unknown, refSize: number): number => {
    if (typeof raw === "number") return raw;
    if (typeof raw !== "string") return 0;
    const trimmed = raw.trim();
    if (trimmed.endsWith("%")) return (parseFloat(trimmed) / 100) * refSize;
    const n = parseFloat(trimmed);
    return Number.isFinite(n) ? n : 0;
  };

  const extractXY = (
    frame: Record<string, string | number> | undefined,
    w: number,
    h: number,
  ): { x: number; y: number } => {
    if (!frame || typeof frame.transform !== "string") return { x: 0, y: 0 };
    const m = frame.transform.match(/translate3d\(\s*([^,]+),\s*([^,]+),/);
    if (!m) return { x: 0, y: 0 };
    return { x: parsePx(m[1], w), y: parsePx(m[2], h) };
  };

  elements.forEach((el, index) => {
    const perElTransition: AudazTransition = delayResolver
      ? { ...transition, delay: delayResolver(index, elements.length) }
      : transition;
    const timing = resolveTransitionTiming(perElTransition);
    const isInfinite = perElTransition.repeat === Infinity;

    if (isReducedMotion() || typeof el.animate !== "function") {
      if (!isInfinite) applyFinalStyles(el, finalFrame);
      return;
    }

    const frames = rawFrames.length === 1 ? [{}, rawFrames[0]] : rawFrames;
    const anim = el.animate(frames as Keyframe[], {
      duration: timing.duration,
      easing: timing.easing,
      delay: timing.delay,
      iterations: isInfinite ? Infinity : (perElTransition.repeat ?? 0) + 1,
      direction:
        perElTransition.repeatType === "reverse" || perElTransition.repeatType === "mirror"
          ? "alternate"
          : "normal",
      fill: "forwards",
    });

    // Motion Blur direccional impulsado por Bokeh cuando hay desplazamiento espacial apreciable
    const blurOpts = normalizeMotionBlurOptions(perElTransition.motionBlur, globalConfig.motionBlur);
    let blurCtrl: ReturnType<typeof createBokehMotionBlur> | null = null;
    if (blurOpts.enabled && !isInfinite && !isReducedMotion()) {
      const refW = el.offsetWidth || 320;
      const refH = el.offsetHeight || 200;
      const fromXY = extractXY(frames[0], refW, refH);
      const toXY = extractXY(frames[frames.length - 1], refW, refH);
      const dx = toXY.x - fromXY.x;
      const dy = toXY.y - fromXY.y;
      if (Math.hypot(dx, dy) >= 8) {
        blurCtrl = createBokehMotionBlur(el, blurOpts);
        blurCtrl.pulse(dx, dy, timing.duration, false);
        blurControllers.push(blurCtrl);
      }
    }

    if (!isInfinite) {
      anim.finished
        .then(() => {
          blurCtrl?.destroy();
          applyFinalStyles(el, finalFrame);
          try {
            anim.cancel();
          } catch {
            /* navegador sin cancel post-fill */
          }
        })
        .catch(() => {
          blurCtrl?.destroy();
        });
    }

    animations.push(anim);
  });

  const finished = Promise.all(
    animations.map((a) => a.finished.catch(() => undefined)),
  ).then(() => {
    transition.onComplete?.();
  });

  const stop = () => {
    for (const b of blurControllers) b.destroy();
    for (const a of animations) {
      try {
        a.cancel();
      } catch {
        /* ignorar */
      }
    }
  };

  return { finished, animations, stop, cancel: stop };
}

/** Ejecuta una línea de tiempo secuencial de pasos `[target, keyframes, transition]`. */
export async function sequence(
  steps: Array<[HTMLElement | HTMLElement[] | string, AudazStyleProps | AudazStyleProps[], AudazTransition?]> = [],
): Promise<void> {
  for (const [target, keyframes, transition] of steps) {
    const ctrl = animate(target, keyframes, transition);
    await ctrl.finished;
  }
}
