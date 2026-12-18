/**
 * Audaz — Motor de Animaciones Canónico de Nostalgia UI (reemplazo completo de Framer Motion).
 *
 * Créditos y atribución:
 * Audaz está basado en la arquitectura, física de resortes y diseño de API de
 * Framer Motion / Motion (Framer B.V. / Matt Perry, licencia MIT — https://github.com/motiondivision/motion).
 * Reimplementado desde cero sin dependencias externas para unificar React y HTML/CSS/JS vanilla.
 */

export * from "./types";
export * from "./spring";
export * from "./motion-blur";
export * from "./animate";
export * from "./gestures";
export * from "./choreography";

import { attachGestures, enableDrag } from "./gestures";
import { attachMagneticPull, attachSpatialArtworkStage } from "./choreography";
import type { AudazCreditsInfo, AudazFactoryConfig, AudazMotionValue } from "./types";

export const AUDAZ_CREDITS: AudazCreditsInfo = {
  engine: "Audaz",
  license: "MIT",
  basedOn: {
    name: "Framer Motion (Motion)",
    author: "Framer B.V. / Matt Perry",
    repository: "https://github.com/motiondivision/motion",
    docs: "https://motion.dev/",
    license: "MIT",
  },
  statement:
    "Audaz es el motor de animaciones de Nostalgia UI con Motion Blur direccional impulsado por Bokeh; reemplaza a Framer Motion y se basa en la arquitectura, física de resortes y API declarativa de Framer Motion / Motion (Framer B.V., licencia MIT).",
};

/**
 * Fábrica unificada de Audaz sobre cualquier elemento DOM (`audaz(el, config)`).
 * Combina gestos (`initial`, `animate`, `variants`, `whileHover`, `whileTap`, `whileFocus`, `whileInView`),
 * Motion Blur direccional impulsado por Bokeh (`motionBlur`), arrastre físico (`drag`),
 * atracción magnética (`magnetic`) e inclinación espacial 3D (`spatial`).
 */
export function audaz(
  el: HTMLElement | null,
  config: AudazFactoryConfig = {},
): {
  el: HTMLElement | null;
  setVariant: ReturnType<typeof attachGestures>["setVariant"];
  start: ReturnType<typeof attachGestures>["start"];
  stop: ReturnType<typeof attachGestures>["stop"];
  x: AudazMotionValue<number> | null;
  y: AudazMotionValue<number> | null;
  resetDrag(immediate?: boolean): void;
  destroy(): void;
} {
  const {
    variants,
    initial,
    animate,
    whileHover,
    whileTap,
    whileFocus,
    whileInView,
    transition,
    viewport,
    motionBlur,
    drag = false,
    dragConstraints = null,
    dragElastic = 0.35,
    dragSnapToOrigin = false,
    onDragStart,
    onDrag,
    onDragEnd,
    magnetic = false,
    magneticStrength = 6,
    spatial = false,
    maxTiltDeg = 7.5,
  } = config;

  const gestureCtrl = attachGestures(el, {
    variants,
    initial,
    animate,
    whileHover,
    whileTap,
    whileFocus,
    whileInView,
    transition,
    viewport,
    motionBlur,
  });

  const dragCtrl = drag
    ? enableDrag(el, {
        axis: drag,
        constraints: dragConstraints,
        elastic: dragElastic,
        snapToOrigin: dragSnapToOrigin,
        spring: transition,
        motionBlur,
        onDragStart,
        onDrag,
        onDragEnd,
      })
    : null;

  const stopMagnetic = magnetic ? attachMagneticPull(el, { strength: magneticStrength }) : null;
  const stopSpatial = spatial ? attachSpatialArtworkStage(el, { maxTiltDeg }) : null;

  return {
    el,
    setVariant: gestureCtrl.setVariant,
    start: gestureCtrl.start,
    stop: gestureCtrl.stop,
    x: dragCtrl?.x ?? null,
    y: dragCtrl?.y ?? null,
    resetDrag: dragCtrl?.reset ?? (() => {}),
    destroy() {
      gestureCtrl.destroy();
      dragCtrl?.destroy();
      stopMagnetic?.();
      stopSpatial?.();
    },
  };
}

/** Alias compatible con la firma `motion(el, config)`. */
export const motion = audaz;
