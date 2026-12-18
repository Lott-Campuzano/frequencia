/**
 * Audaz — Coreografía Awwwards y auto-inicializador declarativo (`initAudaz` / `initNostalgiaMotion`).
 * Soporta atributos `data-audaz` y `data-motion` de forma unificada.
 */

import { animate, isReducedMotion, stagger } from "./animate";
import { attachGestures, createLayoutGroup, enableDrag, flipLayout, inView, scrollProgress } from "./gestures";
import { AWWWARDS_EASE, SOFT_SPRING, SPRING_PRESETS, TACTILE_SPRING } from "./spring";
import type { AudazPlaybackControls, AudazSpringConfig, AudazSpringPresetName } from "./types";

const FLAT_THEMES = new Set(["nothing-os", "windows-phone-metro", "mac-system-1"]);

function hasFinePointer(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return false;
  return window.matchMedia("(pointer: fine)").matches;
}

export function createStaggerReveal(
  container: HTMLElement | null,
  {
    staggerSec = 0.07,
    delaySec = 0.02,
    selector = '[data-audaz="stagger-item"], [data-motion="stagger-item"]',
    once = true,
    distancePx = 18,
  } = {},
): () => void {
  if (!container) return () => {};

  const items = Array.from(container.querySelectorAll<HTMLElement>(selector));
  const targets = items.length > 0 ? items : (Array.from(container.children || []) as HTMLElement[]);
  if (targets.length === 0) return () => {};

  if (isReducedMotion()) {
    for (const item of targets) {
      item.style.opacity = "1";
      item.style.transform = "none";
    }
    return () => {};
  }

  for (const item of targets) {
    item.style.opacity = "0";
    item.style.transform = `translate3d(0, ${distancePx}px, 0) scale(0.985)`;
  }

  let running: AudazPlaybackControls | null = null;
  const stopInView = inView(
    container,
    () => {
      running = animate(
        targets,
        [
          { opacity: 0, y: distancePx, scale: 0.985 },
          { opacity: 1, y: 0, scale: 1 },
        ],
        {
          duration: 0.44,
          ease: AWWWARDS_EASE,
          delay: stagger(staggerSec, { startDelay: delaySec }),
        },
      );
      if (!once) {
        return () => {
          running?.stop();
          for (const item of targets) {
            item.style.opacity = "0";
            item.style.transform = `translate3d(0, ${distancePx}px, 0) scale(0.985)`;
          }
        };
      }
      return undefined;
    },
    { once, amount: "some" },
  );

  return () => {
    stopInView();
    running?.stop();
  };
}

export function attachMagneticPull(
  el: HTMLElement | null,
  { strength = 6, enabled = true } = {},
): () => void {
  if (!el || !enabled || isReducedMotion() || !hasFinePointer()) return () => {};

  let rafId = 0;
  let targetX = 0;
  let targetY = 0;
  let curX = 0;
  let curY = 0;

  const setVars = (xVal: string | null, yVal: string | null) => {
    if (xVal === null || yVal === null) {
      el.style.removeProperty("--ns-mag-x");
      el.style.removeProperty("--ns-mag-y");
      el.style.removeProperty("--fq-mag-x");
      el.style.removeProperty("--fq-mag-y");
    } else {
      el.style.setProperty("--ns-mag-x", xVal);
      el.style.setProperty("--ns-mag-y", yVal);
      el.style.setProperty("--fq-mag-x", xVal);
      el.style.setProperty("--fq-mag-y", yVal);
    }
  };

  const tick = () => {
    curX += (targetX - curX) * 0.22;
    curY += (targetY - curY) * 0.22;
    if (Math.abs(curX) < 0.05 && Math.abs(curY) < 0.05 && targetX === 0 && targetY === 0) {
      setVars(null, null);
      rafId = 0;
      return;
    }
    setVars(`${curX.toFixed(2)}px`, `${curY.toFixed(2)}px`);
    rafId = requestAnimationFrame(tick);
  };

  const onMove = (e: MouseEvent) => {
    if ((el as HTMLButtonElement).disabled || el.getAttribute?.("aria-disabled") === "true") return;
    const rect = el.getBoundingClientRect();
    const relX = (e.clientX - (rect.left + rect.width / 2)) / Math.max(rect.width / 2, 1);
    const relY = (e.clientY - (rect.top + rect.height / 2)) / Math.max(rect.height / 2, 1);
    targetX = Math.max(-strength, Math.min(strength, relX * strength));
    targetY = Math.max(-strength, Math.min(strength, relY * strength));
    if (!rafId) rafId = requestAnimationFrame(tick);
  };

  const onLeave = () => {
    targetX = 0;
    targetY = 0;
    if (!rafId) rafId = requestAnimationFrame(tick);
  };

  el.dataset.magnetic = "true";
  el.addEventListener("mousemove", onMove, { passive: true });
  el.addEventListener("mouseleave", onLeave, { passive: true });

  return () => {
    el.removeEventListener("mousemove", onMove);
    el.removeEventListener("mouseleave", onLeave);
    if (rafId) cancelAnimationFrame(rafId);
    setVars(null, null);
  };
}

export function attachSpatialArtworkStage(
  el: HTMLElement | null,
  { maxTiltDeg = 7.5, perspective = 760, enabled = true } = {},
): () => void {
  if (!el || !enabled || isReducedMotion() || !hasFinePointer()) return () => {};

  let rafId = 0;
  let tRx = 0;
  let tRy = 0;
  let cRx = 0;
  let cRy = 0;

  el.classList.add("ns-spatial-stage");
  el.style.transformStyle = "preserve-3d";

  const tick = () => {
    cRx += (tRx - cRx) * 0.16;
    cRy += (tRy - cRy) * 0.16;
    el.style.transform = `perspective(${perspective}px) rotateX(${cRx.toFixed(2)}deg) rotateY(${cRy.toFixed(2)}deg)`;
    if (Math.abs(tRx - cRx) > 0.04 || Math.abs(tRy - cRy) > 0.04) {
      rafId = requestAnimationFrame(tick);
    } else {
      if (tRx === 0 && tRy === 0) el.style.transform = "";
      rafId = 0;
    }
  };

  const onMove = (e: MouseEvent) => {
    const rect = el.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / Math.max(rect.width, 1) - 0.5;
    const ny = (e.clientY - rect.top) / Math.max(rect.height, 1) - 0.5;
    tRx = -ny * maxTiltDeg;
    tRy = nx * maxTiltDeg;
    const gx = `${Math.round((nx + 0.5) * 100)}%`;
    const gy = `${Math.round((ny + 0.5) * 100)}%`;
    el.style.setProperty("--ns-glare-x", gx);
    el.style.setProperty("--ns-glare-y", gy);
    el.style.setProperty("--fq-glare-x", gx);
    el.style.setProperty("--fq-glare-y", gy);
    if (!rafId) rafId = requestAnimationFrame(tick);
  };

  const onLeave = () => {
    tRx = 0;
    tRy = 0;
    if (!rafId) rafId = requestAnimationFrame(tick);
  };

  el.addEventListener("mousemove", onMove, { passive: true });
  el.addEventListener("mouseleave", onLeave, { passive: true });

  return () => {
    el.removeEventListener("mousemove", onMove);
    el.removeEventListener("mouseleave", onLeave);
    if (rafId) cancelAnimationFrame(rafId);
    el.style.transform = "";
    el.style.removeProperty("--ns-glare-x");
    el.style.removeProperty("--ns-glare-y");
  };
}

export function mountAmbientRadioStage(
  parent: HTMLElement | null = typeof document !== "undefined" ? document.body : null,
  { active = true } = {},
): { element: HTMLDivElement | null; destroy(): void } {
  if (!parent || !active || isReducedMotion() || typeof document === "undefined") {
    return { element: null, destroy: () => {} };
  }

  const currentTheme = document.documentElement?.dataset?.theme ?? "";
  if (FLAT_THEMES.has(currentTheme)) {
    return { element: null, destroy: () => {} };
  }

  const stage = document.createElement("div");
  stage.setAttribute("aria-hidden", "true");
  stage.className = "ns-ambient-stage";
  stage.innerHTML =
    '<div class="ns-ambient-orb ns-ambient-orb-a"></div>' +
    '<div class="ns-ambient-orb ns-ambient-orb-b"></div>' +
    '<div class="ns-crt-overlay"></div>';

  parent.prepend(stage);

  return {
    element: stage,
    destroy() {
      stage.remove();
    },
  };
}

export function mountPrecisionCursor({
  enabled = true,
  parent = typeof document !== "undefined" ? document.body : null,
}: { enabled?: boolean; parent?: HTMLElement | null } = {}): { destroy(): void } {
  if (!parent || !enabled || isReducedMotion() || !hasFinePointer() || typeof document === "undefined") {
    return { destroy: () => {} };
  }

  const layer = document.createElement("div");
  layer.setAttribute("aria-hidden", "true");
  layer.className = "ns-cursor-layer";

  const ring = document.createElement("div");
  ring.className = "ns-cursor-ring";
  const dot = document.createElement("div");
  dot.className = "ns-cursor-dot";

  layer.appendChild(ring);
  layer.appendChild(dot);
  parent.appendChild(layer);

  let rafId = 0;
  let mouseX = -100;
  let mouseY = -100;
  let ringX = -100;
  let ringY = -100;
  let visible = false;
  let interactive = false;

  const tick = () => {
    ringX += (mouseX - ringX) * 0.2;
    ringY += (mouseY - ringY) * 0.2;

    dot.style.transform = `translate3d(${mouseX}px, ${mouseY}px, 0) translate(-50%, -50%) scale(${interactive ? 0.55 : 1})`;
    ring.style.transform = `translate3d(${ringX.toFixed(1)}px, ${ringY.toFixed(1)}px, 0) translate(-50%, -50%) scale(${interactive ? 1.55 : 1})`;
    dot.style.opacity = visible ? "1" : "0";
    ring.style.opacity = visible ? (interactive ? "0.9" : "0.48") : "0";

    rafId = requestAnimationFrame(tick);
  };

  const onMove = (e: MouseEvent) => {
    mouseX = e.clientX;
    mouseY = e.clientY;
    visible = true;
    const target = e.target as HTMLElement | null;
    interactive = Boolean(
      target?.closest?.(
        "a, button, input, select, textarea, [role='switch'], [data-magnetic], [data-audaz='drag'], [data-motion='drag']",
      ),
    );
  };

  const onLeave = () => {
    visible = false;
  };

  window.addEventListener("mousemove", onMove, { passive: true });
  document.addEventListener("mouseleave", onLeave, { passive: true });
  rafId = requestAnimationFrame(tick);

  return {
    destroy() {
      window.removeEventListener("mousemove", onMove);
      document.removeEventListener("mouseleave", onLeave);
      if (rafId) cancelAnimationFrame(rafId);
      layer.remove();
    },
  };
}

export function enhanceTactileSwitch(
  buttonEl: HTMLElement | null,
  { onChange }: { onChange?: (checked: boolean) => void } = {},
): () => void {
  if (!buttonEl) return () => {};
  const thumb =
    buttonEl.querySelector<HTMLElement>("[data-switch-thumb]") ??
    (buttonEl.firstElementChild as HTMLElement | null);

  const onClick = () => {
    if ((buttonEl as HTMLButtonElement).disabled) return;
    const next = buttonEl.getAttribute("aria-checked") !== "true";
    flipLayout(
      thumb ? [thumb] : [],
      () => {
        buttonEl.setAttribute("aria-checked", next ? "true" : "false");
        buttonEl.dataset.checked = next ? "true" : "false";
      },
      TACTILE_SPRING,
    );
    onChange?.(next);
  };

  buttonEl.addEventListener("click", onClick);
  return () => buttonEl.removeEventListener("click", onClick);
}

/** Auto-inicializador declarativo de Audaz sobre atributos `data-audaz` y `data-motion`. */
export function initAudaz(
  root: ParentNode | null = typeof document !== "undefined" ? document : null,
): { count: number; refresh(): void; destroy(): void } {
  if (!root || typeof root.querySelectorAll !== "function") {
    return { count: 0, refresh: () => {}, destroy: () => {} };
  }

  let cleanups: Array<() => void> = [];

  const springFor = (el: HTMLElement, fallback: AudazSpringConfig): AudazSpringConfig => {
    const name = (el.dataset?.audazSpring ?? el.dataset?.motionSpring) as AudazSpringPresetName | undefined;
    return (name && SPRING_PRESETS[name]) || fallback;
  };

  const bindAll = () => {
    for (const fn of cleanups) fn();
    cleanups = [];

    for (const el of root.querySelectorAll<HTMLElement>('[data-audaz="button"], [data-motion="button"]')) {
      const g = attachGestures(el, {
        whileHover: { y: -1.5, scale: 1.02 },
        whileTap: { y: 1.5, scale: 0.95 },
        transition: springFor(el, TACTILE_SPRING),
      });
      cleanups.push(() => g.destroy());
      if (el.dataset.magnetic === "true") {
        cleanups.push(attachMagneticPull(el, { strength: Number(el.dataset.magneticStrength) || 5 }));
      }
    }

    for (const el of root.querySelectorAll<HTMLElement>('[data-audaz="card"], [data-motion="card"]')) {
      const g = attachGestures(el, {
        whileHover: { y: -3 },
        transition: springFor(el, SOFT_SPRING),
      });
      cleanups.push(() => g.destroy());
    }

    for (const el of root.querySelectorAll<HTMLElement>('[data-audaz="magnetic"], [data-motion="magnetic"]')) {
      cleanups.push(attachMagneticPull(el, { strength: Number(el.dataset.magneticStrength) || 6 }));
    }

    for (const el of root.querySelectorAll<HTMLElement>('[data-audaz="spatial"], [data-motion="spatial"]')) {
      cleanups.push(attachSpatialArtworkStage(el, { maxTiltDeg: Number(el.dataset.maxTilt) || 7.5 }));
    }

    for (const el of root.querySelectorAll<HTMLElement>('[data-audaz="stagger"], [data-motion="stagger"]')) {
      cleanups.push(
        createStaggerReveal(el, {
          staggerSec: Number(el.dataset.audazStagger ?? el.dataset.motionStagger) || 0.07,
          delaySec: Number(el.dataset.audazDelay ?? el.dataset.motionDelay) || 0.02,
        }),
      );
    }

    for (const el of root.querySelectorAll<HTMLElement>('[data-audaz="fade-up"], [data-motion="fade-up"]')) {
      const g = attachGestures(el, {
        initial: { opacity: 0, y: 18 },
        whileInView: { opacity: 1, y: 0 },
        transition: { duration: 0.44, ease: AWWWARDS_EASE },
      });
      cleanups.push(() => g.destroy());
    }

    for (const el of root.querySelectorAll<HTMLElement>('[data-audaz="scale-in"], [data-motion="scale-in"]')) {
      const g = attachGestures(el, {
        initial: { opacity: 0, scale: 0.94 },
        whileInView: { opacity: 1, scale: 1 },
        transition: springFor(el, SOFT_SPRING),
      });
      cleanups.push(() => g.destroy());
    }

    for (const el of root.querySelectorAll<HTMLElement>('[data-audaz="drag"], [data-motion="drag"]')) {
      const rawAxis = el.dataset.audazAxis ?? el.dataset.motionAxis;
      const axis: boolean | "x" | "y" = rawAxis === "x" || rawAxis === "y" ? rawAxis : true;
      const snapToOrigin = (el.dataset.audazSnap ?? el.dataset.motionSnap) !== "false";
      const drag = enableDrag(el, {
        axis,
        snapToOrigin,
        constraints: { left: -120, right: 120, top: -60, bottom: 60 },
        spring: springFor(el, TACTILE_SPRING),
      });
      cleanups.push(() => drag.destroy());
    }

    for (const el of root.querySelectorAll<HTMLElement>('[data-audaz="switch"], [data-motion="switch"]')) {
      cleanups.push(enhanceTactileSwitch(el));
    }

    for (const group of root.querySelectorAll<HTMLElement>("[data-audaz-layout-group], [data-motion-layout-group]")) {
      const lg = createLayoutGroup(group, springFor(group, TACTILE_SPRING));
      cleanups.push(() => lg.destroy());
    }

    for (const bar of root.querySelectorAll<HTMLElement>('[data-audaz-scroll="progress"], [data-motion-scroll="progress"]')) {
      const sp = scrollProgress((p) => {
        bar.style.setProperty("--ns-scroll-progress", p.toFixed(4));
      });
      cleanups.push(() => sp.destroy());
    }
  };

  bindAll();

  return {
    get count() {
      return cleanups.length;
    },
    refresh: bindAll,
    destroy() {
      for (const fn of cleanups) fn();
      cleanups = [];
    },
  };
}

export const initNostalgiaMotion = initAudaz;
