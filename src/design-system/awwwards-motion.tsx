"use client";

/**
 * Nostalgia UI · Coreografía Awwwards en 3 Capas y Motor Refractivo Liquid Glass.
 *
 * Basado en las skills instaladas:
 * - `awwwards-ui-design` (`Nyx-abu/awwwards-ui-skill`):
 *   - Capa 1 (Acción primaria): física de resortes y atracción magnética en rAF.
 *   - Capa 2 (Seguimiento espacial): `StaggerReveal` (desfase 60-90 ms, nunca solo opacidad)
 *     y `SpatialArtworkStage` (inclinación 3D sutil en rAF sin layout shift).
 *   - Capa 3 (Vida ambiental): `AmbientRadioStage` (capa GPU `aria-hidden="true"`, desactivada
 *     automáticamente con `prefers-reduced-motion` y en temas flat como Nothing).
 *   - `AwwwardsCursor`: cursor de precisión opcional en escritorio (`pointer: fine`) con
 *     `requestAnimationFrame`, snap magnético y `mix-blend-mode: difference`.
 * - `liquid-glass-web` (`gentpan/liquidglass`):
 *   - `useLiquidGlass`: conecta el motor SVG `feDisplacementMap` real (`liquid-glass.js`)
 *     sobre superficies cristalinas cuando el tema activo es `liquid-glass`, `ios-27`,
 *     `macos-x-aqua` o `windows-aero`, limpiando con `destroy()` al desmontar.
 */
import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
  type RefObject,
} from "react";
import { motion, useReducedMotion } from "./audaz";
import { createGlass, type LiquidGlassController, type LiquidGlassOptions } from "./liquid-glass.js";

/** Curva de entrada espacial no lineal (cubic-bezier editorial). */
export const AWWWARDS_EASE = [0.22, 1, 0.36, 1] as const;

export const HERO_SPRING = {
  type: "spring" as const,
  stiffness: 140,
  damping: 26,
  mass: 0.9,
};

export const MAGNETIC_SPRING = {
  type: "spring" as const,
  stiffness: 260,
  damping: 22,
  mass: 0.55,
};

/**
 * Conecta el motor real de refracción `liquid-glass.js` (SVG `feDisplacementMap`)
 * sobre cualquier elemento HTML sin re-renderizar React en cada cuadro.
 */
export function useLiquidGlass(
  ref: RefObject<HTMLElement | null>,
  enabled: boolean,
  options?: LiquidGlassOptions,
): void {
  const optsRef = useRef(options);
  optsRef.current = options;

  useEffect(() => {
    if (!enabled || typeof window === "undefined") return;
    const el = ref.current;
    if (!el) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const reduceTransparency = window.matchMedia("(prefers-reduced-transparency: reduce)").matches;
    if (reduceMotion || reduceTransparency) return;

    let controller: LiquidGlassController | null = null;
    try {
      controller = createGlass(el, {
        fit: true,
        refraction: 20,
        bezel: 0.35,
        curvature: 4,
        chroma: 0.12,
        blur: 1.5,
        specular: 0.52,
        specularWidth: 2,
        mode: "backdrop",
        fallback: "blur(14px) saturate(1.45)",
        ...optsRef.current,
      });
    } catch {
      controller = null;
    }

    return () => {
      try {
        controller?.destroy();
      } catch {
        /* limpieza segura */
      }
    };
  }, [enabled, ref]);
}

/**
 * Atracción magnética calibrada con `requestAnimationFrame` para botones táctiles.
 * No causa reflows forzados porque actualiza solo `transform` en GPU.
 */
export function useMagneticPull(
  ref: RefObject<HTMLElement | null>,
  enabled = true,
  strength = 6,
): void {
  useEffect(() => {
    if (!enabled || typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!window.matchMedia("(pointer: fine)").matches) return;

    const el = ref.current;
    if (!el) return;

    let rafId = 0;
    let targetX = 0;
    let targetY = 0;
    let curX = 0;
    let curY = 0;

    const tick = () => {
      curX += (targetX - curX) * 0.22;
      curY += (targetY - curY) * 0.22;
      if (Math.abs(curX) < 0.05 && Math.abs(curY) < 0.05 && targetX === 0 && targetY === 0) {
        el.style.removeProperty("--fq-mag-x");
        el.style.removeProperty("--fq-mag-y");
        rafId = 0;
        return;
      }
      el.style.setProperty("--fq-mag-x", `${curX.toFixed(2)}px`);
      el.style.setProperty("--fq-mag-y", `${curY.toFixed(2)}px`);
      rafId = window.requestAnimationFrame(tick);
    };

    const onMove = (e: MouseEvent) => {
      const rect = el.getBoundingClientRect();
      const relX = (e.clientX - (rect.left + rect.width / 2)) / Math.max(rect.width / 2, 1);
      const relY = (e.clientY - (rect.top + rect.height / 2)) / Math.max(rect.height / 2, 1);
      targetX = Math.max(-strength, Math.min(strength, relX * strength));
      targetY = Math.max(-strength, Math.min(strength, relY * strength));
      if (!rafId) rafId = window.requestAnimationFrame(tick);
    };

    const onLeave = () => {
      targetX = 0;
      targetY = 0;
      if (!rafId) rafId = window.requestAnimationFrame(tick);
    };

    el.addEventListener("mousemove", onMove, { passive: true });
    el.addEventListener("mouseleave", onLeave, { passive: true });
    return () => {
      el.removeEventListener("mousemove", onMove);
      el.removeEventListener("mouseleave", onLeave);
      if (rafId) window.cancelAnimationFrame(rafId);
      el.style.removeProperty("--fq-mag-x");
      el.style.removeProperty("--fq-mag-y");
    };
  }, [enabled, ref, strength]);
}

/**
 * Capa 2: Entrada escalonada (40-100ms entre hijos) con desplazamiento espacial,
 * nunca opacidad aislada. Respeta `prefers-reduced-motion`.
 */
export function StaggerReveal({
  children,
  className = "",
  staggerSec = 0.07,
  delaySec = 0.02,
}: {
  children: ReactNode;
  className?: string;
  staggerSec?: number;
  delaySec?: number;
}) {
  const reduced = useReducedMotion();
  if (reduced) {
    return <div className={className}>{children}</div>;
  }
  return (
    <motion.div
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: "some" }}
      variants={{
        hidden: {},
        visible: {
          transition: {
            staggerChildren: staggerSec,
            delayChildren: delaySec,
          },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function StaggerItem({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  const reduced = useReducedMotion();
  if (reduced) {
    return <div className={className}>{children}</div>;
  }
  return (
    <motion.div
      variants={{
        hidden: { opacity: 0, y: 18, scale: 0.985 },
        visible: {
          opacity: 1,
          y: 0,
          scale: 1,
          transition: { duration: 0.44, ease: AWWWARDS_EASE },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Escenario espacial 3D para carátulas de canciones o retratos:
 * responde suavemente al puntero en `requestAnimationFrame` con perspectiva sutil
 * y brillo especular sin causar desplazamiento de layout (`CLS = 0`).
 */
export function SpatialArtworkStage({
  children,
  className = "",
  refractive = false,
  disabled = false,
}: {
  children: ReactNode;
  className?: string;
  refractive?: boolean;
  disabled?: boolean;
}) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const reduced = useReducedMotion();
  useLiquidGlass(stageRef, refractive && !disabled && !reduced, {
    refraction: 16,
    bezel: 0.28,
    curvature: 4,
    chroma: 0.14,
    specular: 0.55,
    mode: "backdrop",
  });

  useEffect(() => {
    if (disabled || reduced || typeof window === "undefined") return;
    if (!window.matchMedia("(pointer: fine)").matches) return;
    const el = stageRef.current;
    if (!el) return;

    let rafId = 0;
    let tRx = 0;
    let tRy = 0;
    let cRx = 0;
    let cRy = 0;

    const animate = () => {
      cRx += (tRx - cRx) * 0.16;
      cRy += (tRy - cRy) * 0.16;
      el.style.transform = `perspective(760px) rotateX(${cRx.toFixed(2)}deg) rotateY(${cRy.toFixed(2)}deg)`;
      if (Math.abs(tRx - cRx) > 0.04 || Math.abs(tRy - cRy) > 0.04) {
        rafId = window.requestAnimationFrame(animate);
      } else {
        rafId = 0;
      }
    };

    const onMove = (e: MouseEvent) => {
      const rect = el.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / Math.max(rect.width, 1) - 0.5;
      const ny = (e.clientY - rect.top) / Math.max(rect.height, 1) - 0.5;
      tRx = -ny * 7.5;
      tRy = nx * 7.5;
      el.style.setProperty("--fq-glare-x", `${Math.round((nx + 0.5) * 100)}%`);
      el.style.setProperty("--fq-glare-y", `${Math.round((ny + 0.5) * 100)}%`);
      if (!rafId) rafId = window.requestAnimationFrame(animate);
    };

    const onLeave = () => {
      tRx = 0;
      tRy = 0;
      if (!rafId) rafId = window.requestAnimationFrame(animate);
    };

    el.addEventListener("mousemove", onMove, { passive: true });
    el.addEventListener("mouseleave", onLeave, { passive: true });
    return () => {
      el.removeEventListener("mousemove", onMove);
      el.removeEventListener("mouseleave", onLeave);
      if (rafId) window.cancelAnimationFrame(rafId);
      el.style.transform = "";
    };
  }, [disabled, reduced]);

  return (
    <div
      ref={stageRef}
      className={`fq-spatial-stage will-change-transform ${className}`}
      style={{ transformStyle: "preserve-3d" } as CSSProperties}
    >
      {children}
    </div>
  );
}

/**
 * Capa 3: Atmósfera ambiental GPU no intrusiva detrás del contenido (`aria-hidden="true"`).
 * Se desactiva automáticamente en `prefers-reduced-motion` y en temas estrictamente planos
 * (`nothing`, `nothing-os`, `windows-phone-metro`, `mac-system-1`).
 */
export function AmbientRadioStage({ active = true }: { active?: boolean }) {
  const reduced = useReducedMotion();
  if (!active || reduced) return null;

  return (
    <div
      aria-hidden="true"
      className="fq-ambient-stage pointer-events-none fixed inset-0 -z-10 overflow-hidden"
    >
      <div className="fq-ambient-orb fq-ambient-orb-a" />
      <div className="fq-ambient-orb fq-ambient-orb-b" />
      <div className="fq-crt-overlay" />
    </div>
  );
}

/**
 * Cursor magnético editorial Awwwards para escritorio (`pointer: fine`).
 * - Actualiza coordenadas únicamente dentro de `requestAnimationFrame`.
 * - Usa `mix-blend-mode: difference` sobre texto y controles de alto contraste.
 * - Se desactiva automáticamente en táctiles, `prefers-reduced-motion` o si el usuario lo apaga.
 */
export function AwwwardsCursor({ enabled = true }: { enabled?: boolean }) {
  const dotRef = useRef<HTMLDivElement | null>(null);
  const ringRef = useRef<HTMLDivElement | null>(null);
  const [mountedFine, setMountedFine] = useState(false);

  useEffect(() => {
    if (!enabled || typeof window === "undefined") {
      setMountedFine(false);
      return;
    }
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const fine = window.matchMedia("(pointer: fine)").matches;
    if (reduced || !fine) {
      setMountedFine(false);
      return;
    }
    setMountedFine(true);
  }, [enabled]);

  useEffect(() => {
    if (!mountedFine) return;
    const dot = dotRef.current;
    const ring = ringRef.current;
    if (!dot || !ring) return;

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

      rafId = window.requestAnimationFrame(tick);
    };

    const onMove = (e: MouseEvent) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
      visible = true;
      const target = e.target as HTMLElement | null;
      interactive = Boolean(
        target?.closest("a, button, input, select, textarea, [role='switch'], [data-magnetic]"),
      );
    };

    const onLeave = () => {
      visible = false;
    };

    window.addEventListener("mousemove", onMove, { passive: true });
    document.addEventListener("mouseleave", onLeave, { passive: true });
    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.removeEventListener("mousemove", onMove);
      document.removeEventListener("mouseleave", onLeave);
      window.cancelAnimationFrame(rafId);
    };
  }, [mountedFine]);

  if (!mountedFine) return null;

  return (
    <div aria-hidden="true" className="fq-cursor-layer pointer-events-none fixed inset-0 z-[95]">
      <div
        ref={ringRef}
        className="fixed left-0 top-0 h-8 w-8 rounded-full border border-white transition-[opacity] duration-150"
        style={{ mixBlendMode: "difference", opacity: 0, willChange: "transform" }}
      />
      <div
        ref={dotRef}
        className="fixed left-0 top-0 h-2 w-2 rounded-full bg-white transition-[opacity] duration-150"
        style={{ mixBlendMode: "difference", opacity: 0, willChange: "transform" }}
      />
    </div>
  );
}
