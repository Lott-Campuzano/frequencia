/**
 * Bokeh — Controlador runtime de los 7 modos de desenfoque óptico.
 * Calcula radio efectivo desde apertura (f-stop), respeta bajo consumo (`lowPower`)
 * y degrada con seguridad bajo `prefers-reduced-motion: reduce`.
 */

import { getBokehModeSpec } from "./modes";
import type { BokehConfig, BokehController } from "./types";

export const DEFAULT_BOKEH_CONFIG: BokehConfig = {
  enabled: false,
  mode: "fondo",
  lowPower: false,
  ...getBokehModeSpec("fondo").defaults,
};

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

/**
 * Calcula radio efectivo combinando radio base, apertura f-stop (f/1.2 más abierto -> mayor bokeh),
 * límite de bajo consumo y preferencia `prefers-reduced-motion`.
 */
export function computeEffectiveBokehRadius(config: BokehConfig, reducedMotion: boolean): number {
  if (!config.enabled) return 0;
  const spec = getBokehModeSpec(config.mode);
  if (reducedMotion && spec.motionSensitive) {
    return 0;
  }
  const apertureFactor = clamp(2.8 / clamp(config.aperture, 1.2, 16), 0.25, 1.85);
  let radius = clamp(config.radiusPx * apertureFactor, 0, 40);
  if (config.lowPower || reducedMotion) {
    radius = Math.min(radius, spec.lowPowerRadiusCap);
  }
  return Number(radius.toFixed(1));
}

export function applyBokehToRoot(root: HTMLElement, config: BokehConfig): {
  reducedMotion: boolean;
  effectiveRadiusPx: number;
} {
  const reducedMotion =
    typeof window !== "undefined" &&
    Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);
  const effectiveRadiusPx = computeEffectiveBokehRadius(config, reducedMotion);

  root.dataset.bokeh = config.enabled ? "on" : "off";
  root.dataset.bokehMode = config.mode;
  root.dataset.bokehLowPower = config.lowPower || reducedMotion ? "true" : "false";

  root.style.setProperty("--bokeh-radius", `${effectiveRadiusPx}px`);
  root.style.setProperty("--bokeh-aperture", config.aperture.toFixed(1));
  root.style.setProperty("--bokeh-angle", `${Math.round(config.angleDeg)}deg`);
  root.style.setProperty("--bokeh-focal-x", `${Math.round(clamp(config.focalX, 0, 1) * 100)}%`);
  root.style.setProperty("--bokeh-focal-y", `${Math.round(clamp(config.focalY, 0, 1) * 100)}%`);
  root.style.setProperty("--bokeh-focal-band", `${Math.round(clamp(config.focalBand, 0.1, 0.9) * 100)}%`);
  root.style.setProperty("--bokeh-blades", String(Math.round(clamp(config.bladeCount, 5, 9))));
  root.style.setProperty("--bokeh-highlight", clamp(config.highlightGain, 0, 1).toFixed(2));

  return { reducedMotion, effectiveRadiusPx };
}

export function createBokehController(
  target: HTMLElement,
  initial: Partial<BokehConfig> = {},
): BokehController {
  const initialMode = getBokehModeSpec(initial.mode ?? DEFAULT_BOKEH_CONFIG.mode);
  let state: BokehConfig = {
    ...DEFAULT_BOKEH_CONFIG,
    ...initialMode.defaults,
    ...initial,
  };
  let lastMeta = applyBokehToRoot(target, state);

  return {
    update(patch) {
      if (patch.mode && patch.mode !== state.mode) {
        const nextSpec = getBokehModeSpec(patch.mode);
        state = {
          ...state,
          ...nextSpec.defaults,
          ...patch,
          mode: nextSpec.id,
        };
      } else {
        state = { ...state, ...patch };
      }
      lastMeta = applyBokehToRoot(target, state);
    },
    getState() {
      return { ...state, ...lastMeta };
    },
    destroy() {
      delete target.dataset.bokeh;
      delete target.dataset.bokehMode;
      delete target.dataset.bokehLowPower;
      target.style.removeProperty("--bokeh-radius");
    },
  };
}
