"use client";

/**
 * Audaz React — Adaptador oficial de React del motor de animaciones Audaz (Nostalgia UI).
 * Reemplaza completamente a `framer-motion` sin dependencias externas adicionales.
 *
 * Créditos y atribución:
 * Basado en la arquitectura, física de resortes y API declarativa de
 * Framer Motion / Motion (Framer B.V. / Matt Perry, licencia MIT — https://github.com/motiondivision/motion).
 */

import {
  Children,
  cloneElement,
  createContext,
  createElement,
  forwardRef,
  isValidElement,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ComponentPropsWithoutRef,
  type ElementType,
  type ForwardedRef,
  type JSX,
  type ReactElement,
  type ReactNode,
  type RefObject,
} from "react";

import {
  animate as audazAnimate,
  applyImmediateStyles,
  attachGestures,
  attachMagneticPull,
  attachSpatialArtworkStage,
  audaz as attachAudaz,
  AUDAZ_CREDITS,
  AWWWARDS_EASE,
  BOUNCY_SPRING,
  createAnimationControls,
  cubicBezier,
  EASINGS,
  enableDrag,
  flipLayout,
  HERO_SPRING,
  inView as audazInView,
  isReducedMotion as isEngineReducedMotion,
  MAGNETIC_SPRING,
  motionTemplate,
  motionValue,
  scrollProgress,
  sequence,
  setAudazConfig,
  sharedLayoutTransition,
  SNAPPY_SPRING,
  SOFT_SPRING,
  solveSpring,
  SPRING_PRESETS,
  springToCssLinear,
  springValue,
  stagger,
  TACTILE_SPRING,
  transformValue,
  velocityValue,
  computeBokehMotionBlur,
  createBokehMotionBlur,
  DEFAULT_MOTION_BLUR_OPTIONS,
  type AudazAnimationControls,
  type AudazDragConstraints,
  type AudazDragInfo,
  type AudazFactoryConfig,
  type AudazMotionBlurMetrics,
  type AudazMotionBlurOptions,
  type AudazMotionValue,
  type AudazReducedMotionPolicy,
  type AudazSpringConfig,
  type AudazStyleProps,
  type AudazTarget,
  type AudazTransition,
  type AudazVariant,
  type AudazVariants,
  type AudazViewportOptions,
} from "./audaz-core";

export {
  audazAnimate as animate,
  AUDAZ_CREDITS,
  AWWWARDS_EASE,
  BOUNCY_SPRING,
  computeBokehMotionBlur,
  createAnimationControls,
  createBokehMotionBlur,
  cubicBezier,
  DEFAULT_MOTION_BLUR_OPTIONS,
  EASINGS,
  flipLayout,
  HERO_SPRING,
  MAGNETIC_SPRING,
  sequence,
  setAudazConfig,
  sharedLayoutTransition,
  SNAPPY_SPRING,
  SOFT_SPRING,
  solveSpring,
  SPRING_PRESETS,
  springToCssLinear,
  stagger,
  TACTILE_SPRING,
};

export type Transition = AudazTransition;
export type Variants = AudazVariants;
export type {
  AudazMotionBlurMetrics,
  AudazMotionBlurOptions,
  AudazMotionValue,
  AudazSpringConfig,
  AudazStyleProps,
  AudazTarget,
  AudazTransition,
  AudazVariant,
  AudazVariants,
};

const useIsomorphicLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : useEffect;

/* --------------------- Contextos (AudazConfig / AudazGroup / AudazPresence / Variants) --------------------- */

interface AudazConfigContextValue {
  reducedMotion: AudazReducedMotionPolicy;
  transition?: AudazTransition;
  motionBlur?: boolean | AudazMotionBlurOptions;
}

const AudazConfigContext = createContext<AudazConfigContextValue>({
  reducedMotion: "user",
  motionBlur: DEFAULT_MOTION_BLUR_OPTIONS,
});

export function AudazConfig({
  reducedMotion = "user",
  transition,
  motionBlur,
  children,
}: {
  reducedMotion?: AudazReducedMotionPolicy;
  transition?: AudazTransition;
  motionBlur?: boolean | AudazMotionBlurOptions;
  children: ReactNode;
}) {
  useEffect(() => {
    const blurPatch =
      motionBlur === undefined
        ? undefined
        : typeof motionBlur === "boolean"
          ? { enabled: motionBlur }
          : motionBlur;
    setAudazConfig({
      reducedMotion,
      ...(transition ? { transition } : {}),
      ...(blurPatch ? { motionBlur: blurPatch } : {}),
    });
  }, [reducedMotion, transition, motionBlur]);

  const value = useMemo(
    () => ({ reducedMotion, transition, motionBlur }),
    [reducedMotion, transition, motionBlur],
  );
  return createElement(AudazConfigContext.Provider, { value }, children);
}

export const MotionConfig = AudazConfig;

/* Registro compartido de geometría para `layoutId` */
const globalLayoutRects = new Map<string, DOMRect>();
const AudazGroupContext = createContext<Map<string, DOMRect>>(globalLayoutRects);

export function AudazGroup({ children }: { id?: string; children: ReactNode }) {
  const localMapRef = useRef<Map<string, DOMRect> | null>(null);
  if (!localMapRef.current) localMapRef.current = new Map<string, DOMRect>();
  return createElement(AudazGroupContext.Provider, { value: localMapRef.current }, children);
}

export const LayoutGroup = AudazGroup;

/* Contexto de presencia (`AudazPresence` / `AnimatePresence`) */
interface PresenceContextValue {
  isPresent: boolean;
  safeToRemove: () => void;
  initial?: boolean;
  registerExitChild: () => () => void;
}

const AudazPresenceContext = createContext<PresenceContextValue | null>(null);

export function usePresence(): readonly [boolean, () => void] {
  const ctx = useContext(AudazPresenceContext);
  if (!ctx) return [true, () => {}] as const;
  return [ctx.isPresent, ctx.safeToRemove] as const;
}

interface TrackedChild {
  key: string;
  element: ReactElement;
  isPresent: boolean;
}

function getChildKey(el: ReactElement, fallbackIndex: number): string {
  return el.key !== null && el.key !== undefined ? String(el.key) : `__audaz_idx_${fallbackIndex}`;
}

export function AudazPresence({
  children,
  mode = "sync",
  initial = true,
  onExitComplete,
}: {
  children?: ReactNode;
  mode?: "sync" | "wait" | "popLayout";
  initial?: boolean;
  onExitComplete?: () => void;
}) {
  const incomingElements: ReactElement[] = [];
  Children.forEach(children, (child) => {
    if (isValidElement(child)) incomingElements.push(child);
  });

  const [rendered, setRendered] = useState<TrackedChild[]>(() =>
    incomingElements.map((element, idx) => ({
      key: getChildKey(element, idx),
      element,
      isPresent: true,
    })),
  );

  const pendingWaitRef = useRef<TrackedChild[] | null>(null);
  const exitHandlersCount = useRef<Map<string, number>>(new Map());
  const isInitialMount = useRef(true);

  useEffect(() => {
    isInitialMount.current = false;
  }, []);

  const removeKey = useCallback(
    (targetKey: string) => {
      setRendered((prev) => {
        const next = prev.filter((item) => item.key !== targetKey);
        const stillExiting = next.some((item) => !item.isPresent);
        if (!stillExiting) {
          onExitComplete?.();
          if (pendingWaitRef.current) {
            const queued = pendingWaitRef.current;
            pendingWaitRef.current = null;
            return queued;
          }
        }
        return next;
      });
    },
    [onExitComplete],
  );

  useEffect(() => {
    const incomingList: TrackedChild[] = incomingElements.map((element, idx) => ({
      key: getChildKey(element, idx),
      element,
      isPresent: true,
    }));
    const incomingMap = new Map(incomingList.map((item) => [item.key, item]));

    setRendered((prev) => {
      const exiting: TrackedChild[] = [];
      for (const item of prev) {
        if (!incomingMap.has(item.key)) {
          exiting.push({ ...item, isPresent: false });
        }
      }

      if (mode === "wait" && exiting.length > 0) {
        pendingWaitRef.current = incomingList;
        return exiting;
      }

      const merged: TrackedChild[] = [...incomingList];
      for (const ex of exiting) {
        if (!merged.some((m) => m.key === ex.key)) {
          merged.push(ex);
        }
      }
      return merged;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [children, mode]);

  // Fallback seguro si un hijo en salida no registró ningún `audaz.*` con `exit`
  useEffect(() => {
    const timers: ReturnType<typeof setTimeout>[] = [];
    for (const item of rendered) {
      if (!item.isPresent && (exitHandlersCount.current.get(item.key) ?? 0) === 0) {
        timers.push(setTimeout(() => removeKey(item.key), 16));
      }
    }
    return () => {
      for (const t of timers) clearTimeout(t);
    };
  }, [rendered, removeKey]);

  return createElement(
    "span",
    { style: { display: "contents" }, "data-audaz-presence": mode },
    rendered.map((item) => {
      const ctxValue: PresenceContextValue = {
        isPresent: item.isPresent,
        initial: isInitialMount.current ? initial : true,
        safeToRemove: () => removeKey(item.key),
        registerExitChild: () => {
          const cur = exitHandlersCount.current.get(item.key) ?? 0;
          exitHandlersCount.current.set(item.key, cur + 1);
          return () => {
            const nextCount = Math.max(0, (exitHandlersCount.current.get(item.key) ?? 1) - 1);
            exitHandlersCount.current.set(item.key, nextCount);
          };
        },
      };
      return createElement(
        AudazPresenceContext.Provider,
        { key: item.key, value: ctxValue },
        cloneElement(item.element),
      );
    }),
  );
}

export const AnimatePresence = AudazPresence;

/* Contexto de propagación de variantes padre -> hijos (`StaggerReveal` -> `StaggerItem`) */
interface VariantPropagationValue {
  initial?: AudazTarget;
  animate?: AudazTarget;
  whileInView?: AudazTarget;
  inViewActive: boolean;
  staggerChildren: number;
  delayChildren: number;
  claimIndex: () => number;
}

const AudazVariantContext = createContext<VariantPropagationValue | null>(null);

/* --------------------- Props de elementos Audaz (`HTMLAudazProps` / `HTMLMotionProps`) --------------------- */

export interface AudazElementOwnProps {
  initial?: AudazTarget;
  animate?: AudazTarget;
  exit?: AudazTarget;
  variants?: AudazVariants;
  transition?: AudazTransition;
  whileHover?: AudazTarget;
  whileTap?: AudazTarget;
  whileFocus?: AudazTarget;
  whileInView?: AudazTarget;
  viewport?: AudazViewportOptions;
  drag?: boolean | "x" | "y";
  dragConstraints?: AudazDragConstraints | RefObject<HTMLElement | null>;
  dragElastic?: number;
  dragSnapToOrigin?: boolean;
  onDragStart?: (event: Event, info: AudazDragInfo) => void;
  onDrag?: (event: Event, info: AudazDragInfo) => void;
  onDragEnd?: (event: Event, info: AudazDragInfo) => void;
  layout?: boolean | "position" | "size";
  layoutId?: string;
  magnetic?: boolean;
  spatial?: boolean;
  /** Motion Blur direccional impulsado por Bokeh (`movimiento`). */
  motionBlur?: boolean | AudazMotionBlurOptions;
  onAnimationComplete?: () => void;
}

export type HTMLAudazProps<Tag extends keyof JSX.IntrinsicElements> = Omit<
  ComponentPropsWithoutRef<Tag>,
  "onDrag" | "onDragStart" | "onDragEnd" | "onAnimationStart"
> &
  AudazElementOwnProps;

export type HTMLMotionProps<Tag extends keyof JSX.IntrinsicElements> = HTMLAudazProps<Tag>;

/* --------------------- Hooks de Audaz para React --------------------- */

export function useReducedMotion(): boolean {
  const cfg = useContext(AudazConfigContext);
  const [osReduced, setOsReduced] = useState<boolean>(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return false;
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  });

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = () => setOsReduced(mq.matches);
    setOsReduced(mq.matches);
    mq.addEventListener?.("change", onChange);
    return () => mq.removeEventListener?.("change", onChange);
  }, []);

  if (cfg.reducedMotion === "always") return true;
  if (cfg.reducedMotion === "never") return false;
  return osReduced;
}

export function useAudaz(
  ref: RefObject<HTMLElement | null>,
  config: AudazFactoryConfig = {},
  enabled = true,
): void {
  const cfgRef = useRef(config);
  cfgRef.current = config;

  useEffect(() => {
    if (!enabled) return;
    const el = ref.current;
    if (!el) return;
    const ctrl = attachAudaz(el, cfgRef.current);
    return () => ctrl.destroy();
  }, [enabled, ref]);
}

/**
 * Conecta Motion Blur direccional impulsado por Bokeh (`movimiento`) sobre cualquier `ref` de React.
 * Devuelve un controlador con `setVelocity(vx, vy)`, `pulse(dx, dy, durationMs)` y `clear()`.
 */
export function useMotionBlur(
  ref: RefObject<HTMLElement | null>,
  options: boolean | AudazMotionBlurOptions = DEFAULT_MOTION_BLUR_OPTIONS,
) {
  const reduced = useReducedMotion();
  const ctrlRef = useRef<ReturnType<typeof createBokehMotionBlur> | null>(null);
  const optsRef = useRef(options);
  optsRef.current = options;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ctrl = createBokehMotionBlur(el, optsRef.current);
    ctrlRef.current = ctrl;
    return () => {
      ctrl.destroy();
      ctrlRef.current = null;
    };
  }, [ref, reduced]);

  return useMemo(
    () => ({
      setVelocity: (vx: number, vy: number) => ctrlRef.current?.setVelocity(vx, vy, reduced),
      pulse: (dx: number, dy: number, durationMs: number) =>
        ctrlRef.current?.pulse(dx, dy, durationMs, reduced),
      clear: () => ctrlRef.current?.clear(),
      getLastMetrics: () => ctrlRef.current?.getLastMetrics() ?? null,
    }),
    [reduced],
  );
}

export function useMotionValue<T = number>(initial: T): AudazMotionValue<T> {
  const ref = useRef<AudazMotionValue<T> | null>(null);
  if (!ref.current) ref.current = motionValue<T>(initial);
  useEffect(() => () => ref.current?.destroy(), []);
  return ref.current;
}

export const useAudazValue = useMotionValue;

export function useSpring(
  sourceOrInitial: AudazMotionValue<number> | number,
  config: AudazSpringConfig = SOFT_SPRING,
) {
  const ref = useRef<ReturnType<typeof springValue> | null>(null);
  if (!ref.current) ref.current = springValue(sourceOrInitial, config);
  useEffect(() => {
    if (typeof sourceOrInitial === "number") {
      ref.current?.set(sourceOrInitial);
    }
  }, [sourceOrInitial]);
  useEffect(() => () => ref.current?.destroy(), []);
  return ref.current;
}

export function useTransform<In = number, Out = number>(
  source: AudazMotionValue<In>,
  inputOrMapper: readonly number[] | ((val: In) => Out),
  outputRange?: readonly Out[],
  options?: { clamp?: boolean },
): AudazMotionValue<Out> {
  const ref = useRef<AudazMotionValue<Out> | null>(null);
  if (!ref.current) ref.current = transformValue(source, inputOrMapper, outputRange, options);
  useEffect(() => () => ref.current?.destroy(), []);
  return ref.current;
}

export function useVelocity(source: AudazMotionValue<number>): AudazMotionValue<number> {
  const ref = useRef<AudazMotionValue<number> | null>(null);
  if (!ref.current) ref.current = velocityValue(source);
  useEffect(() => () => ref.current?.destroy(), []);
  return ref.current;
}

export function useMotionTemplate(
  strings: TemplateStringsArray,
  ...values: Array<AudazMotionValue<unknown> | string | number>
): AudazMotionValue<string> {
  const ref = useRef<AudazMotionValue<string> | null>(null);
  if (!ref.current) ref.current = motionTemplate(strings, ...values);
  useEffect(() => () => ref.current?.destroy(), []);
  return ref.current;
}

export function useInView(
  ref: RefObject<HTMLElement | null>,
  options: AudazViewportOptions = { once: true, amount: "some" },
): boolean {
  const [visible, setVisible] = useState(false);
  const once = options.once ?? true;
  const amount = options.amount ?? "some";
  const margin = options.margin ?? "0px";

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    return audazInView(
      el,
      () => {
        setVisible(true);
        if (!once) return () => setVisible(false);
        return undefined;
      },
      { once, amount, margin },
    );
  }, [ref, once, amount, margin]);

  return visible;
}

export function useScroll(options: {
  target?: RefObject<HTMLElement | null>;
  container?: RefObject<HTMLElement | null>;
  axis?: "x" | "y";
} = {}) {
  const scrollX = useMotionValue(0);
  const scrollY = useMotionValue(0);
  const scrollXProgress = useMotionValue(0);
  const scrollYProgress = useMotionValue(0);

  useEffect(() => {
    const tracker = scrollProgress(
      (p, coords) => {
        scrollX.set(coords.scrollX);
        scrollY.set(coords.scrollY);
        if (options.axis === "x") scrollXProgress.set(p);
        else scrollYProgress.set(p);
      },
      {
        target: options.target?.current ?? null,
        container: options.container?.current ?? null,
        axis: options.axis ?? "y",
      },
    );
    return () => tracker.destroy();
  }, [options.axis, options.container, options.target, scrollX, scrollXProgress, scrollY, scrollYProgress]);

  return { scrollX, scrollY, scrollXProgress, scrollYProgress };
}

export function useAnimationControls(): AudazAnimationControls {
  const ref = useRef<AudazAnimationControls | null>(null);
  if (!ref.current) ref.current = createAnimationControls();
  return ref.current;
}

export const useAnimation = useAnimationControls;

export function useAnimate<T extends HTMLElement = HTMLDivElement>() {
  const scope = useRef<T | null>(null);
  const animateScoped = useCallback(
    (
      target: HTMLElement | string,
      keyframes: AudazStyleProps | AudazStyleProps[],
      transition?: AudazTransition,
    ) => {
      if (typeof target === "string" && scope.current) {
        const els = Array.from(scope.current.querySelectorAll<HTMLElement>(target));
        return audazAnimate(els, keyframes, transition);
      }
      return audazAnimate(target, keyframes, transition);
    },
    [],
  );
  return [scope, animateScoped] as const;
}

/* --------------------- Proxy `audaz.<tag>` y alias `motion.<tag>` --------------------- */

function resolveTargetStyles(
  variants: AudazVariants | undefined,
  target: AudazTarget,
  fallbackTransition: AudazTransition,
): { styles: AudazStyleProps | null; transition: AudazTransition } {
  if (!target) return { styles: null, transition: fallbackTransition };
  const resolved: AudazVariant | null =
    typeof target === "string"
      ? (variants && typeof variants[target] === "object" ? variants[target] : null)
      : typeof target === "object"
        ? target
        : null;
  if (!resolved) return { styles: null, transition: fallbackTransition };
  const { transition: localT, ...styles } = resolved;
  return {
    styles,
    transition: localT ? { ...fallbackTransition, ...localT } : fallbackTransition,
  };
}

function mergeRefs<T>(externalRef: ForwardedRef<T>, internalRef: RefObject<T | null>) {
  return (node: T | null) => {
    (internalRef as { current: T | null }).current = node;
    if (typeof externalRef === "function") externalRef(node);
    else if (externalRef && typeof externalRef === "object") externalRef.current = node;
  };
}

function createAudazComponent<Tag extends keyof JSX.IntrinsicElements>(tag: Tag) {
  const Comp = forwardRef<HTMLElement, HTMLAudazProps<Tag>>(function AudazElement(props, forwardedRef) {
    const {
      initial,
      animate: animateProp,
      exit,
      variants,
      transition: transitionProp,
      whileHover,
      whileTap,
      whileFocus,
      whileInView,
      viewport,
      drag,
      dragConstraints,
      dragElastic,
      dragSnapToOrigin,
      onDragStart,
      onDrag,
      onDragEnd,
      layout,
      layoutId,
      magnetic,
      spatial,
      motionBlur,
      onAnimationComplete,
      children,
      ...domProps
    } = props;

    const localRef = useRef<HTMLElement | null>(null);
    const reduced = useReducedMotion();
    const configCtx = useContext(AudazConfigContext);
    const layoutMap = useContext(AudazGroupContext);
    const presence = useContext(AudazPresenceContext);
    const parentVariants = useContext(AudazVariantContext);

    const childCounterRef = useRef(0);
    childCounterRef.current = 0;

    const myStaggerIndexRef = useRef<number | null>(null);
    if (myStaggerIndexRef.current === null && parentVariants) {
      myStaggerIndexRef.current = parentVariants.claimIndex();
    }

    const [selfInView, setSelfInView] = useState(false);

    const effectiveInitial = initial !== undefined ? initial : parentVariants?.initial;
    const effectiveAnimate =
      animateProp !== undefined
        ? animateProp
        : parentVariants && parentVariants.inViewActive && parentVariants.whileInView
          ? parentVariants.whileInView
          : parentVariants?.animate;
    const effectiveMotionBlur = motionBlur !== undefined ? motionBlur : configCtx.motionBlur;
    const effectiveTransition: AudazTransition = useMemo(() => {
      const base = transitionProp ?? configCtx.transition ?? SOFT_SPRING;
      const withBlur =
        effectiveMotionBlur !== undefined && base.motionBlur === undefined
          ? { ...base, motionBlur: effectiveMotionBlur }
          : base;
      if (parentVariants && (parentVariants.staggerChildren > 0 || parentVariants.delayChildren > 0)) {
        const idx = myStaggerIndexRef.current ?? 0;
        const extraDelay = parentVariants.delayChildren + idx * parentVariants.staggerChildren;
        const existingDelay = typeof withBlur.delay === "number" ? withBlur.delay : 0;
        return { ...withBlur, delay: existingDelay + extraDelay };
      }
      return withBlur;
    }, [configCtx.transition, effectiveMotionBlur, parentVariants, transitionProp]);

    // Registrar salida en AudazPresence si tiene `exit`
    useEffect(() => {
      if (!presence || !exit) return;
      return presence.registerExitChild();
    }, [exit, presence]);

    // Estado inicial inmediato sin FOUC
    const didMountRef = useRef(false);
    useIsomorphicLayoutEffect(() => {
      const el = localRef.current;
      if (!el || didMountRef.current) return;
      didMountRef.current = true;

      if (effectiveInitial === false || presence?.initial === false || reduced) return;
      const { styles } = resolveTargetStyles(variants, effectiveInitial, effectiveTransition);
      if (styles && Object.keys(styles).length > 0) {
        applyImmediateStyles(el, styles);
      }
    }, []);

    // Animación reactiva de `animate`
    const animateSignature = useMemo(() => {
      try {
        return JSON.stringify(effectiveAnimate);
      } catch {
        return String(effectiveAnimate);
      }
    }, [effectiveAnimate]);

    useEffect(() => {
      const el = localRef.current;
      if (!el || !effectiveAnimate || (presence && !presence.isPresent)) return;
      const { styles, transition: mergedT } = resolveTargetStyles(
        variants,
        effectiveAnimate,
        effectiveTransition,
      );
      if (!styles || Object.keys(styles).length === 0) return;

      if (reduced || isEngineReducedMotion()) {
        if (mergedT.repeat !== Infinity) applyImmediateStyles(el, styles);
        onAnimationComplete?.();
        return;
      }

      const ctrl = audazAnimate(el, styles, {
        ...mergedT,
        onComplete: onAnimationComplete,
      });
      return () => ctrl.stop();
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [animateSignature, reduced, presence?.isPresent]);

    // Gestos (`whileHover`, `whileTap`, `whileFocus`, `whileInView`)
    useEffect(() => {
      const el = localRef.current;
      if (!el) return;
      if (!whileHover && !whileTap && !whileFocus && !whileInView) return;

      const stopSelfInView = whileInView
        ? audazInView(
            el,
            () => {
              setSelfInView(true);
              if (!viewport?.once) return () => setSelfInView(false);
              return undefined;
            },
            viewport ?? { once: true, amount: "some" },
          )
        : null;

      const ctrl = attachGestures(el, {
        variants,
        animate: effectiveAnimate,
        whileHover: reduced ? undefined : whileHover,
        whileTap: reduced ? undefined : whileTap,
        whileFocus: reduced ? undefined : whileFocus,
        whileInView: reduced ? undefined : whileInView,
        transition: effectiveTransition,
        viewport,
        motionBlur: effectiveMotionBlur,
      });

      return () => {
        stopSelfInView?.();
        ctrl.destroy();
      };
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [Boolean(whileHover), Boolean(whileTap), Boolean(whileFocus), Boolean(whileInView), reduced]);

    // Arrastre físico (`drag`)
    useEffect(() => {
      const el = localRef.current;
      if (!el || !drag) return;
      const resolvedConstraints =
        dragConstraints && "current" in dragConstraints ? null : (dragConstraints ?? null);
      const ctrl = enableDrag(el, {
        axis: drag,
        constraints: resolvedConstraints,
        elastic: dragElastic ?? 0.35,
        snapToOrigin: dragSnapToOrigin ?? false,
        spring: effectiveTransition,
        motionBlur: effectiveMotionBlur,
        onDragStart,
        onDrag,
        onDragEnd,
      });
      return () => ctrl.destroy();
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [drag, dragElastic, dragSnapToOrigin]);

    // Coreografía opcional (`magnetic` / `spatial`)
    useEffect(() => {
      const el = localRef.current;
      if (!el || reduced) return;
      const stopMag = magnetic ? attachMagneticPull(el) : null;
      const stopSpat = spatial ? attachSpatialArtworkStage(el) : null;
      return () => {
        stopMag?.();
        stopSpat?.();
      };
    }, [magnetic, spatial, reduced]);

    // FLIP automático para `layout` y `layoutId`
    const prevSelfRectRef = useRef<DOMRect | null>(null);
    useIsomorphicLayoutEffect(() => {
      const el = localRef.current;
      if (!el || reduced) return;

      if (layoutId) {
        const prevShared = layoutMap.get(layoutId);
        if (prevShared) {
          sharedLayoutTransition(prevShared, el, effectiveTransition);
        }
        const currentRect = el.getBoundingClientRect();
        layoutMap.set(layoutId, currentRect);
        return () => {
          if (el.isConnected) {
            layoutMap.set(layoutId, el.getBoundingClientRect());
          }
        };
      }

      if (layout) {
        const nextRect = el.getBoundingClientRect();
        if (prevSelfRectRef.current) {
          sharedLayoutTransition(prevSelfRectRef.current, el, effectiveTransition);
        }
        prevSelfRectRef.current = nextRect;
      }
      return undefined;
    });

    // Animación de salida dentro de `<AudazPresence>` / `<AnimatePresence>`
    useEffect(() => {
      if (!presence || presence.isPresent) return;
      const el = localRef.current;
      if (!el || !exit || reduced) {
        presence.safeToRemove();
        return;
      }
      const { styles, transition: exitT } = resolveTargetStyles(variants, exit, effectiveTransition);
      if (!styles || Object.keys(styles).length === 0) {
        presence.safeToRemove();
        return;
      }
      const ctrl = audazAnimate(el, styles, exitT);
      let alive = true;
      ctrl.finished.then(() => {
        if (alive) presence.safeToRemove();
      });
      return () => {
        alive = false;
        ctrl.stop();
      };
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [presence?.isPresent]);

    // Propagar variantes/stagger a hijos si este nodo define `variants`
    const ownVariantSpec =
      typeof (whileInView ?? animateProp) === "string" && variants
        ? variants[String(whileInView ?? animateProp)]
        : null;
    const shouldProvideVariants = Boolean(
      variants &&
        (typeof initial === "string" || typeof animateProp === "string" || typeof whileInView === "string"),
    );

    const renderedElement = createElement(
      tag as ElementType,
      {
        ...domProps,
        ref: mergeRefs(forwardedRef, localRef),
      },
      children,
    );

    if (shouldProvideVariants) {
      const ctxVal: VariantPropagationValue = {
        initial,
        animate: animateProp,
        whileInView,
        inViewActive: selfInView || !whileInView,
        staggerChildren: ownVariantSpec?.transition?.staggerChildren ?? 0,
        delayChildren: ownVariantSpec?.transition?.delayChildren ?? 0,
        claimIndex: () => {
          const idx = childCounterRef.current;
          childCounterRef.current += 1;
          return idx;
        },
      };
      return createElement(AudazVariantContext.Provider, { value: ctxVal }, renderedElement);
    }

    return renderedElement;
  });

  Comp.displayName = `audaz.${String(tag)}`;
  return Comp;
}

type AudazProxy = {
  [K in keyof JSX.IntrinsicElements]: ReturnType<typeof createAudazComponent<K>>;
};

const tagCache = new Map<string, ReturnType<typeof createAudazComponent>>();

export const audaz: AudazProxy = new Proxy({} as AudazProxy, {
  get(_target, prop: string) {
    let comp = tagCache.get(prop);
    if (!comp) {
      comp = createAudazComponent(prop as keyof JSX.IntrinsicElements);
      tagCache.set(prop, comp);
    }
    return comp;
  },
});

/** Alias 1:1 compatible con código migrado desde Framer Motion (`motion.div`, `motion.button`, etc.). */
export const motion: AudazProxy = audaz;
