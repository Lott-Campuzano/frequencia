/**
 * Audaz — Gestos (`whileHover`, `whileTap`, `whileFocus`, `whileInView`, `variants`),
 * Arrastre elástico (`enableDrag`), Viewport (`inView`), Scroll (`scrollProgress`),
 * Layout FLIP (`flipLayout`, `sharedLayoutTransition`, `createLayoutGroup`),
 * Presencia (`presenceEnter`, `presenceExit`) y `createAnimationControls`.
 *
 * Basado en la arquitectura y API de Framer Motion / Motion (Framer B.V., licencia MIT).
 */

import { animate, getAudazConfig, isReducedMotion, normalizeStyleProps } from "./animate";
import { createBokehMotionBlur, normalizeMotionBlurOptions } from "./motion-blur";
import { createSpringRunner, motionValue, SOFT_SPRING, TACTILE_SPRING } from "./spring";
import type {
  AudazAnimationControls,
  AudazDragOptions,
  AudazGestureConfig,
  AudazMotionValue,
  AudazPlaybackControls,
  AudazStyleProps,
  AudazTarget,
  AudazTransition,
  AudazVariant,
  AudazVariants,
  AudazViewportOptions,
} from "./types";

function resolveVariantSpec(variants: AudazVariants | null | undefined, keyOrObj: AudazTarget): AudazVariant | null {
  if (!keyOrObj) return null;
  if (typeof keyOrObj === "string") {
    return variants && typeof variants[keyOrObj] === "object" ? variants[keyOrObj] : null;
  }
  return typeof keyOrObj === "object" ? keyOrObj : null;
}

function splitVariantTransition(
  spec: AudazVariant | null,
  fallbackTransition: AudazTransition,
): { styles: AudazStyleProps | null; transition: AudazTransition } {
  if (!spec) return { styles: null, transition: fallbackTransition };
  const { transition: localTransition, ...styles } = spec;
  return {
    styles,
    transition: localTransition ? { ...fallbackTransition, ...localTransition } : fallbackTransition,
  };
}

export function applyImmediateStyles(el: HTMLElement | null, props: AudazStyleProps | null | undefined): void {
  if (!el || !el.style || !props) return;
  const css = normalizeStyleProps(props);
  for (const [k, v] of Object.entries(css)) {
    if (k.startsWith("--")) el.style.setProperty(k, String(v));
    else (el.style as unknown as Record<string, string>)[k] = String(v);
  }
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

/* --------------------- inView (`whileInView` / `useInView`) --------------------- */

export function inView(
  target: HTMLElement | HTMLElement[] | NodeListOf<Element> | string | null,
  onEnter: (el: HTMLElement, entry: IntersectionObserverEntry | null) => void | (() => void),
  { once = true, amount = "some", margin = "0px" }: AudazViewportOptions = {},
): () => void {
  const elements = resolveElements(target);
  if (elements.length === 0) return () => {};

  if (typeof IntersectionObserver === "undefined") {
    const cleanups = elements
      .map((el) => onEnter?.(el, null))
      .filter((fn): fn is () => void => typeof fn === "function");
    return () => {
      for (const fn of cleanups) fn();
    };
  }

  const threshold = amount === "all" ? 1 : amount === "some" ? 0.05 : Number(amount) || 0.05;
  const activeLeaves = new Map<HTMLElement, (() => void) | null>();

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        const el = entry.target as HTMLElement;
        if (entry.isIntersecting) {
          if (!activeLeaves.has(el)) {
            const leaveCb = onEnter?.(el, entry);
            activeLeaves.set(el, typeof leaveCb === "function" ? leaveCb : null);
          }
          if (once) observer.unobserve(el);
        } else if (activeLeaves.has(el)) {
          const leaveCb = activeLeaves.get(el);
          activeLeaves.delete(el);
          leaveCb?.();
        }
      }
    },
    { rootMargin: margin, threshold },
  );

  for (const el of elements) observer.observe(el);

  return () => {
    observer.disconnect();
    for (const leaveCb of activeLeaves.values()) leaveCb?.();
    activeLeaves.clear();
  };
}

/* --------------------- scrollProgress (`useScroll` / `scroll`) --------------------- */

export function scrollProgress(
  onProgress?: (progress: number, coords: { scrollX: number; scrollY: number }) => void,
  {
    target = null,
    container = null,
    axis = "y",
  }: { target?: HTMLElement | null; container?: HTMLElement | Window | null; axis?: "x" | "y" } = {},
): {
  progress: AudazMotionValue<number>;
  scrollY: AudazMotionValue<number>;
  scrollX: AudazMotionValue<number>;
  destroy(): void;
} {
  const progress = motionValue(0);
  const scrollY = motionValue(0);
  const scrollX = motionValue(0);

  if (typeof window === "undefined") {
    return { progress, scrollY, scrollX, destroy: () => {} };
  }

  let rafId = 0;

  const measure = () => {
    rafId = 0;
    const isWindow = !container || container === window || container === document.documentElement;
    const hostEl = !isWindow ? (container as HTMLElement) : null;
    const sx = isWindow ? window.scrollX : (hostEl?.scrollLeft ?? 0);
    const sy = isWindow ? window.scrollY : (hostEl?.scrollTop ?? 0);
    scrollX.set(sx);
    scrollY.set(sy);

    let p = 0;
    if (target && typeof target.getBoundingClientRect === "function") {
      const rect = target.getBoundingClientRect();
      const vh = isWindow ? window.innerHeight : (hostEl?.clientHeight ?? 1);
      const vw = isWindow ? window.innerWidth : (hostEl?.clientWidth ?? 1);
      if (axis === "x") {
        p = (vw - rect.left) / Math.max(vw + rect.width, 1);
      } else {
        p = (vh - rect.top) / Math.max(vh + rect.height, 1);
      }
    } else if (isWindow) {
      const doc = document.documentElement;
      p =
        axis === "x"
          ? sx / Math.max(doc.scrollWidth - window.innerWidth, 1)
          : sy / Math.max(doc.scrollHeight - window.innerHeight, 1);
    } else if (hostEl) {
      p =
        axis === "x"
          ? sx / Math.max(hostEl.scrollWidth - hostEl.clientWidth, 1)
          : sy / Math.max(hostEl.scrollHeight - hostEl.clientHeight, 1);
    }

    const clamped = Math.max(0, Math.min(1, p));
    progress.set(clamped);
    onProgress?.(clamped, { scrollX: sx, scrollY: sy });
  };

  const schedule = () => {
    if (!rafId) rafId = requestAnimationFrame(measure);
  };

  const eventHost: EventTarget =
    container && container !== document.documentElement ? container : window;
  eventHost.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("resize", schedule, { passive: true });
  measure();

  return {
    progress,
    scrollY,
    scrollX,
    destroy() {
      eventHost.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      if (rafId) cancelAnimationFrame(rafId);
      progress.destroy();
      scrollY.destroy();
      scrollX.destroy();
    },
  };
}

/* --------------------- attachGestures (`audaz.*` / `motion.*`) --------------------- */

export interface AudazGestureController {
  setVariant(nextVariant: AudazTarget, customTransition?: AudazTransition): AudazPlaybackControls;
  start(props: AudazTarget, customTransition?: AudazTransition): AudazPlaybackControls;
  stop(): void;
  destroy(): void;
}

export function attachGestures(
  el: HTMLElement | null,
  {
    variants = null,
    initial = null,
    animate: animateProp = null,
    whileHover = null,
    whileTap = null,
    whileFocus = null,
    whileInView = null,
    transition = TACTILE_SPRING,
    viewport = { once: true, amount: "some" },
    motionBlur,
  }: AudazGestureConfig = {},
): AudazGestureController {
  const noopPlayback: AudazPlaybackControls = {
    finished: Promise.resolve(),
    stop: () => {},
    cancel: () => {},
  };

  if (!el) {
    return {
      setVariant: () => noopPlayback,
      start: () => noopPlayback,
      stop: () => {},
      destroy: () => {},
    };
  }

  const baseTransition: AudazTransition =
    motionBlur !== undefined ? { ...transition, motionBlur } : transition;

  let currentAnim: AudazPlaybackControls | null = null;
  let hovered = false;
  let pressed = false;
  let focused = false;
  let inViewport = false;
  let activeBase: AudazTarget = animateProp;

  const isDisabled = () =>
    Boolean((el as HTMLButtonElement).disabled) ||
    el.getAttribute?.("aria-disabled") === "true" ||
    el.dataset?.state === "disabled";

  const playTarget = (specOrName: AudazTarget, overrideTransition?: AudazTransition): AudazPlaybackControls => {
    const resolved = resolveVariantSpec(variants, specOrName);
    if (!resolved) return noopPlayback;
    const { styles, transition: mergedTransition } = splitVariantTransition(
      resolved,
      overrideTransition ?? baseTransition,
    );
    if (!styles || Object.keys(styles).length === 0) return noopPlayback;
    currentAnim?.stop();
    currentAnim = animate(el, styles, mergedTransition);
    return currentAnim;
  };

  const reconcile = () => {
    if (pressed && whileTap && !isDisabled()) return playTarget(whileTap);
    if (hovered && whileHover && !isDisabled()) return playTarget(whileHover);
    if (focused && whileFocus && !isDisabled()) return playTarget(whileFocus);
    if (inViewport && whileInView) return playTarget(whileInView);
    if (activeBase) return playTarget(activeBase);
    return playTarget({ x: 0, y: 0, scale: 1, rotate: 0 });
  };

  const initialSpec = resolveVariantSpec(variants, initial);
  if (initialSpec) {
    const { styles } = splitVariantTransition(initialSpec, transition);
    applyImmediateStyles(el, styles);
  }

  if (animateProp && !whileInView) {
    playTarget(animateProp);
  }

  const onEnter = () => {
    if (isDisabled()) return;
    hovered = true;
    reconcile();
  };
  const onLeave = () => {
    hovered = false;
    pressed = false;
    reconcile();
  };
  const onDown = () => {
    if (isDisabled()) return;
    pressed = true;
    reconcile();
  };
  const onUp = () => {
    if (!pressed) return;
    pressed = false;
    reconcile();
  };
  const onFocus = () => {
    if (isDisabled()) return;
    focused = true;
    reconcile();
  };
  const onBlur = () => {
    focused = false;
    reconcile();
  };

  if (whileHover) {
    el.addEventListener("pointerenter", onEnter, { passive: true });
    el.addEventListener("pointerleave", onLeave, { passive: true });
  }
  if (whileTap) {
    el.addEventListener("pointerdown", onDown, { passive: true });
    el.addEventListener("pointerup", onUp, { passive: true });
    el.addEventListener("pointercancel", onUp, { passive: true });
  }
  if (whileFocus) {
    el.addEventListener("focus", onFocus, { passive: true });
    el.addEventListener("blur", onBlur, { passive: true });
  }

  let stopInView: (() => void) | null = null;
  if (whileInView) {
    stopInView = inView(
      el,
      () => {
        inViewport = true;
        reconcile();
        if (!viewport?.once) {
          return () => {
            inViewport = false;
            reconcile();
          };
        }
        return undefined;
      },
      viewport,
    );
  }

  return {
    setVariant(nextVariant, customTransition) {
      activeBase = nextVariant;
      return playTarget(nextVariant, customTransition);
    },
    start(props, customTransition) {
      return playTarget(props, customTransition);
    },
    stop() {
      currentAnim?.stop();
    },
    destroy() {
      currentAnim?.stop();
      stopInView?.();
      if (whileHover) {
        el.removeEventListener("pointerenter", onEnter);
        el.removeEventListener("pointerleave", onLeave);
      }
      if (whileTap) {
        el.removeEventListener("pointerdown", onDown);
        el.removeEventListener("pointerup", onUp);
        el.removeEventListener("pointercancel", onUp);
      }
      if (whileFocus) {
        el.removeEventListener("focus", onFocus);
        el.removeEventListener("blur", onBlur);
      }
    },
  };
}

/* --------------------- enableDrag (`drag` / `dragConstraints`) --------------------- */

function clampWithElastic(val: number, min: number | undefined, max: number | undefined, elastic: number): number {
  if (min !== undefined && val < min) return min + (val - min) * elastic;
  if (max !== undefined && val > max) return max + (val - max) * elastic;
  return val;
}

function clampStrict(val: number, min: number | undefined, max: number | undefined): number {
  let out = val;
  if (min !== undefined && out < min) out = min;
  if (max !== undefined && out > max) out = max;
  return out;
}

export function enableDrag(
  el: HTMLElement | null,
  {
    axis = true,
    constraints = null,
    elastic = 0.35,
    snapToOrigin = false,
    spring = TACTILE_SPRING,
    motionBlur,
    onDragStart,
    onDrag,
    onDragEnd,
  }: AudazDragOptions = {},
): {
  x: AudazMotionValue<number>;
  y: AudazMotionValue<number>;
  reset(immediate?: boolean): void;
  getMotionBlurMetrics(): ReturnType<ReturnType<typeof createBokehMotionBlur>["getLastMetrics"]>;
  destroy(): void;
} {
  const x = motionValue(0);
  const y = motionValue(0);
  const blurCtrl = createBokehMotionBlur(
    el,
    normalizeMotionBlurOptions(motionBlur, getAudazConfig().motionBlur),
  );

  if (!el) {
    return {
      x,
      y,
      reset: () => {},
      getMotionBlurMetrics: () => blurCtrl.getLastMetrics(),
      destroy: () => blurCtrl.destroy(),
    };
  }

  const allowX = axis === true || axis === "x";
  const allowY = axis === true || axis === "y";

  const applyTransform = () => {
    el.style.transform = `translate3d(${x.get().toFixed(2)}px, ${y.get().toFixed(2)}px, 0)`;
  };

  let dragging = false;

  const syncRunnerBlur = () => {
    if (dragging) return;
    blurCtrl.setVelocity(runnerX.getVelocity(), runnerY.getVelocity(), isReducedMotion());
  };

  const runnerX = createSpringRunner({
    initial: 0,
    stiffness: spring.stiffness ?? 460,
    damping: spring.damping ?? 26,
    mass: spring.mass ?? 0.75,
    onUpdate: (v) => {
      x.set(v);
      applyTransform();
      syncRunnerBlur();
    },
    onComplete: () => {
      if (Math.abs(runnerY.getVelocity()) < 1) blurCtrl.clear();
    },
  });

  const runnerY = createSpringRunner({
    initial: 0,
    stiffness: spring.stiffness ?? 460,
    damping: spring.damping ?? 26,
    mass: spring.mass ?? 0.75,
    onUpdate: (v) => {
      y.set(v);
      applyTransform();
      syncRunnerBlur();
    },
    onComplete: () => {
      if (Math.abs(runnerX.getVelocity()) < 1) blurCtrl.clear();
    },
  });

  let pointerId: number | null = null;
  let startClientX = 0;
  let startClientY = 0;
  let originX = 0;
  let originY = 0;
  let lastMoveX = 0;
  let lastMoveY = 0;
  let lastMoveTs = 0;

  if (el.style) {
    el.style.touchAction = allowX && !allowY ? "pan-y" : allowY && !allowX ? "pan-x" : "none";
    el.style.cursor = "grab";
    el.style.userSelect = "none";
  }

  const onPointerDown = (e: PointerEvent) => {
    if (e.button !== undefined && e.button !== 0) return;
    dragging = true;
    pointerId = e.pointerId;
    runnerX.stop();
    runnerY.stop();
    blurCtrl.clear();
    startClientX = e.clientX;
    startClientY = e.clientY;
    originX = x.get();
    originY = y.get();
    lastMoveX = originX;
    lastMoveY = originY;
    lastMoveTs = typeof performance !== "undefined" ? performance.now() : Date.now();
    el.setPointerCapture?.(e.pointerId);
    el.dataset.dragging = "true";
    if (el.style) el.style.cursor = "grabbing";
    onDragStart?.(e, { point: { x: e.clientX, y: e.clientY }, offset: { x: originX, y: originY } });
  };

  const onPointerMove = (e: PointerEvent) => {
    if (!dragging || (pointerId !== null && e.pointerId !== pointerId)) return;
    const rawX = allowX ? originX + (e.clientX - startClientX) : 0;
    const rawY = allowY ? originY + (e.clientY - startClientY) : 0;
    const nextX = constraints ? clampWithElastic(rawX, constraints.left, constraints.right, elastic) : rawX;
    const nextY = constraints ? clampWithElastic(rawY, constraints.top, constraints.bottom, elastic) : rawY;

    const nowTs = typeof performance !== "undefined" ? performance.now() : Date.now();
    const dtSec = Math.max((nowTs - lastMoveTs) / 1000, 0.008);
    const vx = (nextX - lastMoveX) / dtSec;
    const vy = (nextY - lastMoveY) / dtSec;
    lastMoveX = nextX;
    lastMoveY = nextY;
    lastMoveTs = nowTs;

    runnerX.jump(nextX);
    runnerY.jump(nextY);
    blurCtrl.setVelocity(vx, vy, isReducedMotion());
    onDrag?.(e, {
      point: { x: e.clientX, y: e.clientY },
      offset: { x: nextX, y: nextY },
      velocity: { x: vx, y: vy },
    });
  };

  const finishDrag = (e: PointerEvent) => {
    if (!dragging) return;
    dragging = false;
    if (pointerId !== null) {
      try {
        el.releasePointerCapture?.(pointerId);
      } catch {
        /* captura liberada */
      }
      pointerId = null;
    }
    delete el.dataset.dragging;
    if (el.style) el.style.cursor = "grab";

    const immediate = isReducedMotion();
    const targetX = snapToOrigin
      ? 0
      : constraints
        ? clampStrict(x.get(), constraints.left, constraints.right)
        : x.get();
    const targetY = snapToOrigin
      ? 0
      : constraints
        ? clampStrict(y.get(), constraints.top, constraints.bottom)
        : y.get();

    const willMove = targetX !== x.get() || targetY !== y.get();
    if (targetX !== x.get()) runnerX.set(targetX, immediate);
    if (targetY !== y.get()) runnerY.set(targetY, immediate);
    if (!willMove || immediate) blurCtrl.clear();

    onDragEnd?.(e, {
      offset: { x: x.get(), y: y.get() },
      velocity: { x: x.getVelocity(), y: y.getVelocity() },
    });
  };

  el.addEventListener("pointerdown", onPointerDown);
  el.addEventListener("pointermove", onPointerMove);
  el.addEventListener("pointerup", finishDrag);
  el.addEventListener("pointercancel", finishDrag);

  return {
    x,
    y,
    reset(immediate = isReducedMotion()) {
      runnerX.set(0, immediate);
      runnerY.set(0, immediate);
      if (immediate) blurCtrl.clear();
    },
    getMotionBlurMetrics: () => blurCtrl.getLastMetrics(),
    destroy() {
      runnerX.stop();
      runnerY.stop();
      blurCtrl.destroy();
      el.removeEventListener("pointerdown", onPointerDown);
      el.removeEventListener("pointermove", onPointerMove);
      el.removeEventListener("pointerup", finishDrag);
      el.removeEventListener("pointercancel", finishDrag);
      x.destroy();
      y.destroy();
    },
  };
}

/* --------------------- FLIP Layout (`layout` / `layoutId` / `<AudazGroup>`) --------------------- */

export interface FlipDelta {
  el: HTMLElement;
  dx: number;
  dy: number;
  sx: number;
  sy: number;
  moved: boolean;
}

export function flipLayout<R = void>(
  elements: HTMLElement | HTMLElement[] | NodeListOf<Element> | string | null,
  mutateDom?: () => R,
  transition: AudazTransition = SOFT_SPRING,
): {
  deltas: FlipDelta[];
  mutationResult: R | undefined;
  finished: Promise<void>;
  stop(): void;
} {
  const list = resolveElements(elements);
  const firstRects = new Map<HTMLElement, DOMRect>();

  for (const el of list) {
    if (typeof el.getBoundingClientRect === "function") {
      firstRects.set(el, el.getBoundingClientRect());
    }
  }

  const mutationResult = mutateDom?.();
  const deltas: FlipDelta[] = [];
  const controllers: AudazPlaybackControls[] = [];

  for (const el of list) {
    const first = firstRects.get(el);
    if (!first || typeof el.getBoundingClientRect !== "function") continue;
    const last = el.getBoundingClientRect();
    const dx = first.left - last.left;
    const dy = first.top - last.top;
    const sx = last.width > 0 ? first.width / last.width : 1;
    const sy = last.height > 0 ? first.height / last.height : 1;

    const moved =
      Math.abs(dx) > 0.5 ||
      Math.abs(dy) > 0.5 ||
      Math.abs(sx - 1) > 0.01 ||
      Math.abs(sy - 1) > 0.01;
    deltas.push({ el, dx, dy, sx, sy, moved });

    if (!moved || isReducedMotion()) continue;

    const prevOrigin = el.style?.transformOrigin ?? "";
    if (el.style) el.style.transformOrigin = "top left";

    const ctrl = animate(
      el,
      [
        {
          transform: `translate3d(${dx.toFixed(2)}px, ${dy.toFixed(2)}px, 0) scale(${sx.toFixed(4)}, ${sy.toFixed(4)})`,
        },
        { transform: "translate3d(0px, 0px, 0) scale(1, 1)" },
      ],
      transition,
    );

    ctrl.finished.then(() => {
      if (el.style) {
        el.style.transformOrigin = prevOrigin;
        el.style.transform = "";
      }
    });
    controllers.push(ctrl);
  }

  return {
    deltas,
    mutationResult,
    finished: Promise.all(controllers.map((c) => c.finished)).then(() => undefined),
    stop: () => {
      for (const c of controllers) c.stop();
    },
  };
}

export function sharedLayoutTransition(
  fromElOrRect: HTMLElement | DOMRect | { left: number; top: number; width: number; height: number } | null,
  toEl: HTMLElement | null,
  transition: AudazTransition = TACTILE_SPRING,
): AudazPlaybackControls {
  const noop: AudazPlaybackControls = { finished: Promise.resolve(), stop: () => {}, cancel: () => {} };
  if (!fromElOrRect || !toEl || typeof toEl.getBoundingClientRect !== "function") return noop;

  const first =
    "getBoundingClientRect" in fromElOrRect && typeof fromElOrRect.getBoundingClientRect === "function"
      ? fromElOrRect.getBoundingClientRect()
      : fromElOrRect;
  const last = toEl.getBoundingClientRect();
  const dx = first.left - last.left;
  const dy = first.top - last.top;
  const sx = last.width > 0 ? first.width / last.width : 1;
  const sy = last.height > 0 ? first.height / last.height : 1;

  if (
    isReducedMotion() ||
    (Math.abs(dx) <= 0.5 && Math.abs(dy) <= 0.5 && Math.abs(sx - 1) <= 0.01 && Math.abs(sy - 1) <= 0.01)
  ) {
    return noop;
  }

  const prevOrigin = toEl.style?.transformOrigin ?? "";
  if (toEl.style) toEl.style.transformOrigin = "top left";

  const ctrl = animate(
    toEl,
    [
      {
        transform: `translate3d(${dx.toFixed(2)}px, ${dy.toFixed(2)}px, 0) scale(${sx.toFixed(4)}, ${sy.toFixed(4)})`,
      },
      { transform: "translate3d(0px, 0px, 0) scale(1, 1)" },
    ],
    transition,
  );

  ctrl.finished.then(() => {
    if (toEl.style) {
      toEl.style.transformOrigin = prevOrigin;
      toEl.style.transform = "";
    }
  });

  return ctrl;
}

export function createLayoutGroup(
  root: ParentNode | null,
  transition: AudazTransition = TACTILE_SPRING,
): {
  moveIndicator(indicatorEl: HTMLElement | null, targetSlotEl: HTMLElement | null): {
    finished: Promise<void>;
    stop(): void;
  };
  destroy(): void;
} {
  const moveIndicator = (indicatorEl: HTMLElement | null, targetSlotEl: HTMLElement | null) => {
    if (!indicatorEl || !targetSlotEl) return { finished: Promise.resolve(), stop: () => {} };
    return flipLayout(
      [indicatorEl],
      () => {
        targetSlotEl.appendChild(indicatorEl);
      },
      transition,
    );
  };

  const cleanups: Array<() => void> = [];

  if (root && typeof root.querySelectorAll === "function") {
    const tabs = Array.from(root.querySelectorAll<HTMLElement>("[data-audaz-tab], [data-motion-tab]"));
    const indicator = root.querySelector<HTMLElement>("[data-audaz-layout-id], [data-motion-layout-id]");
    if (tabs.length > 0 && indicator) {
      for (const tab of tabs) {
        const onClick = () => {
          for (const t of tabs) {
            const active = t === tab;
            t.setAttribute("aria-selected", active ? "true" : "false");
            t.dataset.active = active ? "true" : "false";
          }
          moveIndicator(indicator, tab);
        };
        tab.addEventListener("click", onClick);
        cleanups.push(() => tab.removeEventListener("click", onClick));
      }
    }
  }

  return {
    moveIndicator,
    destroy() {
      for (const fn of cleanups) fn();
    },
  };
}

/* --------------------- AnimatePresence / AudazPresence --------------------- */

export function presenceEnter(
  parent: { appendChild(node: HTMLElement): void } | null,
  el: HTMLElement | null,
  {
    initial = { opacity: 0, y: 12, scale: 0.97 },
    animate: target = { opacity: 1, y: 0, scale: 1 },
    transition = SOFT_SPRING,
  }: { initial?: AudazStyleProps; animate?: AudazStyleProps; transition?: AudazTransition } = {},
): AudazPlaybackControls & { el: HTMLElement | null } {
  if (!el) return { finished: Promise.resolve(), stop: () => {}, cancel: () => {}, el: null };
  applyImmediateStyles(el, initial);
  if (el.dataset) {
    el.dataset.audazPresence = "entering";
    el.dataset.motionPresence = "entering";
  }
  if (parent && el.parentNode !== (parent as unknown as Node) && typeof parent.appendChild === "function") {
    parent.appendChild(el);
  }
  const ctrl = animate(el, [initial, target], transition);
  ctrl.finished.then(() => {
    if (el.dataset) {
      el.dataset.audazPresence = "entered";
      el.dataset.motionPresence = "entered";
    }
  });
  return { ...ctrl, el };
}

export function presenceExit(
  el: HTMLElement | null,
  {
    exit = { opacity: 0, y: 8, scale: 0.97 },
    transition = SOFT_SPRING,
    remove = true,
  }: { exit?: AudazStyleProps; transition?: AudazTransition; remove?: boolean } = {},
): AudazPlaybackControls & { el: HTMLElement | null } {
  if (!el) return { finished: Promise.resolve(), stop: () => {}, cancel: () => {}, el: null };
  if (el.dataset) {
    el.dataset.audazPresence = "exiting";
    el.dataset.motionPresence = "exiting";
  }
  const ctrl = animate(el, exit, transition);
  const finished = ctrl.finished.then(() => {
    if (el.dataset) {
      el.dataset.audazPresence = "exited";
      el.dataset.motionPresence = "exited";
    }
    if (remove && typeof el.remove === "function") {
      el.remove();
    }
  });
  return { finished, stop: ctrl.stop, cancel: ctrl.cancel, el };
}

/* --------------------- AnimationControls (`useAnimationControls`) --------------------- */

export function createAnimationControls(): AudazAnimationControls {
  const targets = new Set<HTMLElement>();
  const active = new Set<AudazPlaybackControls>();

  return {
    mount(el: HTMLElement | null) {
      if (el) targets.add(el);
      return () => {
        if (el) targets.delete(el);
      };
    },
    set(props: AudazStyleProps) {
      for (const el of targets) applyImmediateStyles(el, props);
    },
    start(keyframesOrProps: AudazStyleProps | AudazStyleProps[], transition: AudazTransition = SOFT_SPRING) {
      const list = Array.from(targets);
      const ctrl = animate(list, keyframesOrProps, transition);
      active.add(ctrl);
      ctrl.finished.finally(() => active.delete(ctrl));
      return ctrl.finished;
    },
    stop() {
      for (const ctrl of active) ctrl.stop();
      active.clear();
    },
  };
}
