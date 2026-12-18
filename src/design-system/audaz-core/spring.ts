/**
 * Audaz — Motor de física de resortes (oscilador armónico amortiguado),
 * compilador a CSS `linear(...)`, curvas cúbicas y valores reactivos (`motionValue` / `audazValue`).
 *
 * Basado en la arquitectura y API de Framer Motion / Motion (Framer B.V., licencia MIT).
 */

import type {
  AudazCubicBezier,
  AudazEasingFunction,
  AudazEasingName,
  AudazMotionValue,
  AudazSpringConfig,
  AudazSpringPresetName,
  AudazSpringValue,
} from "./types";

export const AWWWARDS_EASE: AudazCubicBezier = [0.22, 1, 0.36, 1];

export const TACTILE_SPRING: Required<Pick<AudazSpringConfig, "type" | "stiffness" | "damping" | "mass">> = {
  type: "spring",
  stiffness: 460,
  damping: 26,
  mass: 0.75,
};

export const SOFT_SPRING: Required<Pick<AudazSpringConfig, "type" | "stiffness" | "damping" | "mass">> = {
  type: "spring",
  stiffness: 320,
  damping: 28,
  mass: 0.9,
};

export const HERO_SPRING: Required<Pick<AudazSpringConfig, "type" | "stiffness" | "damping" | "mass">> = {
  type: "spring",
  stiffness: 140,
  damping: 26,
  mass: 0.9,
};

export const MAGNETIC_SPRING: Required<Pick<AudazSpringConfig, "type" | "stiffness" | "damping" | "mass">> = {
  type: "spring",
  stiffness: 260,
  damping: 22,
  mass: 0.55,
};

export const SNAPPY_SPRING: Required<Pick<AudazSpringConfig, "type" | "stiffness" | "damping" | "mass">> = {
  type: "spring",
  stiffness: 520,
  damping: 32,
  mass: 0.7,
};

export const BOUNCY_SPRING: Required<Pick<AudazSpringConfig, "type" | "stiffness" | "damping" | "mass">> = {
  type: "spring",
  stiffness: 380,
  damping: 16,
  mass: 0.85,
};

export const SPRING_PRESETS: Readonly<Record<AudazSpringPresetName, AudazSpringConfig>> = {
  tactile: TACTILE_SPRING,
  soft: SOFT_SPRING,
  hero: HERO_SPRING,
  magnetic: MAGNETIC_SPRING,
  snappy: SNAPPY_SPRING,
  bouncy: BOUNCY_SPRING,
};

/** Evaluador exacto de curva `cubic-bezier(x1, y1, x2, y2)` mediante Newton-Raphson. */
export function cubicBezier(x1: number, y1: number, x2: number, y2: number): AudazEasingFunction {
  const sampleX = (u: number) => ((1 - 3 * x2 + 3 * x1) * u + (3 * x2 - 6 * x1)) * u * u + 3 * x1 * u;
  const sampleY = (u: number) => ((1 - 3 * y2 + 3 * y1) * u + (3 * y2 - 6 * y1)) * u * u + 3 * y1 * u;
  const sampleDerivX = (u: number) => (3 * (1 - 3 * x2 + 3 * x1) * u + 2 * (3 * x2 - 6 * x1)) * u + 3 * x1;

  return (t: number) => {
    if (t <= 0) return 0;
    if (t >= 1) return 1;
    let u = t;
    for (let i = 0; i < 6; i += 1) {
      const dx = sampleDerivX(u);
      if (Math.abs(dx) < 1e-6) break;
      u -= (sampleX(u) - t) / dx;
      u = Math.max(0, Math.min(1, u));
    }
    return sampleY(u);
  };
}

export const EASINGS: Readonly<Record<AudazEasingName, AudazEasingFunction>> = {
  linear: (t) => t,
  easeIn: (t) => t * t * t,
  easeOut: (t) => 1 - Math.pow(1 - t, 3),
  easeInOut: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  awwwards: cubicBezier(0.22, 1, 0.36, 1),
  anticipate: (t) => {
    const p = t * 2;
    return p < 1
      ? 0.5 * p * p * (3.5 * p - 2.5)
      : 0.5 * (2 - Math.pow(2 - p, 2) * (3.5 * (2 - p) - 2.5));
  },
};

export interface SolvedSpring {
  durationMs: number;
  samples: number[];
  at(progress: number): number;
}

/**
 * Resuelve la trayectoria de un oscilador armónico amortiguado normalizado (0 -> 1)
 * mediante integración semi-implícita a 240 Hz.
 */
export function solveSpring(options: AudazSpringConfig = {}): SolvedSpring {
  const stiffness = options.stiffness ?? 320;
  const damping = options.damping ?? 26;
  const mass = options.mass ?? 1;
  const initialVelocity = options.velocity ?? 0;
  const restDelta = options.restDelta ?? 0.001;
  const restSpeed = options.restSpeed ?? 0.005;
  const maxDurationSec = options.maxDurationSec ?? 4.0;

  const dt = 1 / 240;
  const samples = [0];
  let x = 0;
  let v = initialVelocity;
  let elapsed = 0;

  while (elapsed < maxDurationSec) {
    const force = -stiffness * (x - 1);
    const damper = -damping * v;
    const accel = (force + damper) / Math.max(mass, 0.01);
    v += accel * dt;
    x += v * dt;
    elapsed += dt;
    samples.push(x);

    if (Math.abs(1 - x) <= restDelta && Math.abs(v) <= restSpeed && elapsed > 0.05) {
      samples[samples.length - 1] = 1;
      break;
    }
  }

  return {
    durationMs: Math.max(120, Math.round(elapsed * 1000)),
    samples,
    at(progress: number) {
      if (progress <= 0) return 0;
      if (progress >= 1) return 1;
      const idx = progress * (samples.length - 1);
      const lo = Math.floor(idx);
      const hi = Math.min(samples.length - 1, lo + 1);
      const frac = idx - lo;
      return samples[lo] + (samples[hi] - samples[lo]) * frac;
    },
  };
}

/**
 * Compila cualquier configuración de resorte físico a una función nativa CSS `linear(...)`
 * con su duración exacta en milisegundos.
 */
export function springToCssLinear(
  options: AudazSpringConfig = {},
  points = 24,
): { easing: string; durationMs: number } {
  const solved = solveSpring(options);
  const stops: string[] = [];
  for (let i = 0; i <= points; i += 1) {
    stops.push(solved.at(i / points).toFixed(4));
  }
  return {
    easing: `linear(${stops.join(", ")})`,
    durationMs: solved.durationMs,
  };
}

export interface SpringRunner {
  get(): number;
  getVelocity(): number;
  jump(next: number): void;
  set(next: number, immediate?: boolean): void;
  stop(): void;
}

/** Simulador físico interrumpible cuadro a cuadro para arrastre, magnetismo y `springValue`. */
export function createSpringRunner({
  initial = 0,
  stiffness = 320,
  damping = 26,
  mass = 0.9,
  restDelta = 0.001,
  restSpeed = 0.005,
  onUpdate,
  onComplete,
}: AudazSpringConfig & {
  initial?: number;
  onUpdate?: (val: number) => void;
  onComplete?: (val: number) => void;
} = {}): SpringRunner {
  let value = initial;
  let target = initial;
  let velocity = 0;
  let rafId = 0;
  let lastTime = 0;

  const stop = () => {
    if (rafId && typeof cancelAnimationFrame === "function") {
      cancelAnimationFrame(rafId);
    }
    rafId = 0;
    lastTime = 0;
  };

  const step = (now: number) => {
    const rawDt = lastTime ? (now - lastTime) / 1000 : 1 / 60;
    lastTime = now;
    const clampedDt = Math.min(rawDt, 0.064);
    const subSteps = Math.max(1, Math.ceil(clampedDt / (1 / 240)));
    const dt = clampedDt / subSteps;

    for (let i = 0; i < subSteps; i += 1) {
      const accel = (-stiffness * (value - target) - damping * velocity) / Math.max(mass, 0.01);
      velocity += accel * dt;
      value += velocity * dt;
    }

    onUpdate?.(value);

    if (Math.abs(target - value) <= restDelta && Math.abs(velocity) <= restSpeed) {
      value = target;
      velocity = 0;
      onUpdate?.(value);
      stop();
      onComplete?.(value);
      return;
    }

    if (typeof requestAnimationFrame === "function") {
      rafId = requestAnimationFrame(step);
    }
  };

  return {
    get: () => value,
    getVelocity: () => velocity,
    jump(next: number) {
      stop();
      value = next;
      target = next;
      velocity = 0;
      onUpdate?.(value);
    },
    set(next: number, immediate = false) {
      if (immediate || typeof requestAnimationFrame !== "function") {
        this.jump(next);
        return;
      }
      target = next;
      if (!rafId) {
        lastTime = 0;
        rafId = requestAnimationFrame(step);
      }
    },
    stop,
  };
}

/* --------------------- Valores reactivos (audazValue / motionValue / springValue / transformValue) --------------------- */

export function motionValue<T = number>(initial: T): AudazMotionValue<T> {
  let current = initial;
  let previous = initial;
  let velocity = 0;
  let lastTs = Date.now();
  const listeners = new Set<(latest: T, prev: T) => void>();

  return {
    get: () => current,
    getPrevious: () => previous,
    getVelocity: () => velocity,
    set(next: T) {
      const now = Date.now();
      const dtSec = Math.max((now - lastTs) / 1000, 0.001);
      if (typeof next === "number" && typeof current === "number") {
        velocity = (next - current) / dtSec;
      }
      previous = current;
      current = next;
      lastTs = now;
      for (const fn of listeners) fn(current, previous);
    },
    on(event: "change", listener: (latest: T, prev: T) => void) {
      if (event !== "change") return () => {};
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    destroy() {
      listeners.clear();
    },
  };
}

export const audazValue = motionValue;

export function springValue(
  sourceOrInitial: AudazMotionValue<number> | number,
  config: AudazSpringConfig = SOFT_SPRING,
): AudazSpringValue {
  const isSource =
    typeof sourceOrInitial === "object" &&
    sourceOrInitial !== null &&
    typeof sourceOrInitial.get === "function";
  const initial = isSource ? sourceOrInitial.get() : Number(sourceOrInitial) || 0;
  const out = motionValue<number>(initial);
  const runner = createSpringRunner({
    initial,
    stiffness: config.stiffness ?? 320,
    damping: config.damping ?? 26,
    mass: config.mass ?? 0.9,
    onUpdate: (v) => out.set(v),
  });

  const unsub = isSource ? sourceOrInitial.on("change", (v) => runner.set(Number(v))) : null;

  return {
    ...out,
    set(next: number) {
      runner.set(Number(next));
    },
    jump(next: number) {
      runner.jump(Number(next));
    },
    destroy() {
      runner.stop();
      unsub?.();
      out.destroy();
    },
  };
}

export function transformValue<In = number, Out = number>(
  source: AudazMotionValue<In>,
  inputOrMapper: readonly number[] | ((value: In) => Out),
  outputRange?: readonly Out[],
  { clamp = true }: { clamp?: boolean } = {},
): AudazMotionValue<Out> {
  const compute = (val: In): Out => {
    if (typeof inputOrMapper === "function") {
      return inputOrMapper(val);
    }
    const input = inputOrMapper;
    const output = outputRange;
    if (!Array.isArray(input) || !Array.isArray(output) || input.length < 2) {
      return val as unknown as Out;
    }

    let v = Number(val);
    if (clamp) {
      const minIn = Math.min(input[0], input[input.length - 1]);
      const maxIn = Math.max(input[0], input[input.length - 1]);
      v = Math.max(minIn, Math.min(maxIn, v));
    }

    for (let i = 0; i < input.length - 1; i += 1) {
      const i0 = input[i];
      const i1 = input[i + 1];
      const between = i0 <= i1 ? v >= i0 && v <= i1 : v <= i0 && v >= i1;
      if (between || i === input.length - 2) {
        const span = i1 - i0 || 1;
        const t = (v - i0) / span;
        const o0 = output[i];
        const o1 = output[i + 1];
        if (typeof o0 === "number" && typeof o1 === "number") {
          return (o0 + (o1 - o0) * t) as unknown as Out;
        }
        return t < 0.5 ? o0 : o1;
      }
    }
    return output[output.length - 1];
  };

  const derived = motionValue<Out>(compute(source.get()));
  const unsub = source.on("change", (next) => derived.set(compute(next)));

  return {
    ...derived,
    destroy() {
      unsub();
      derived.destroy();
    },
  };
}

export function velocityValue(source: AudazMotionValue<number>): AudazMotionValue<number> {
  const out = motionValue<number>(0);
  const unsub = source.on("change", () => out.set(source.getVelocity()));
  return {
    ...out,
    destroy() {
      unsub();
      out.destroy();
    },
  };
}

export function motionTemplate(
  strings: TemplateStringsArray,
  ...values: Array<AudazMotionValue<unknown> | string | number>
): AudazMotionValue<string> {
  const build = () =>
    strings.reduce((acc, chunk, i) => {
      const val = values[i];
      const resolved =
        typeof val === "object" && val !== null && "get" in val && typeof val.get === "function"
          ? val.get()
          : (val ?? "");
      return acc + chunk + String(resolved);
    }, "");

  const out = motionValue<string>(build());
  const unsubs: Array<() => void> = [];
  for (const v of values) {
    if (typeof v === "object" && v !== null && "on" in v && typeof v.on === "function") {
      unsubs.push(v.on("change", () => out.set(build())));
    }
  }

  return {
    ...out,
    destroy() {
      for (const u of unsubs) u();
      out.destroy();
    },
  };
}
