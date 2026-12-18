/**
 * Audaz × Bokeh — Motor de Motion Blur direccional impulsado por velocidad.
 *
 * Conecta directamente con `engines/bokeh` (modo `"movimiento"`) para calcular
 * el tope óptico por apertura f-stop, respetar `lowPowerRadiusCap` en bajo consumo
 * y degradar a `0px` bajo `prefers-reduced-motion: reduce`.
 *
 * En navegador inyecta un filtro SVG anisotrópico (`<feGaussianBlur stdDeviation="bx by">`)
 * que estira la estela únicamente a lo largo del eje real de velocidad `(vx, vy)` —sin
 * enturbiar el eje perpendicular— y limpia `filter` al instante de llegar al reposo.
 */

import { computeEffectiveBokehRadius } from "../bokeh/controller";
import { getBokehModeSpec } from "../bokeh/modes";
import type { AudazMotionBlurMetrics, AudazMotionBlurOptions } from "./types";

export const DEFAULT_MOTION_BLUR_OPTIONS: Required<AudazMotionBlurOptions> = {
  enabled: true,
  intensity: 0.65,
  shutterAngle: 180,
  aperture: 2.8,
  maxBlurPx: 10,
  thresholdPxPerSec: 120,
  lowPower: false,
  renderMode: "auto",
};

const SVG_NS = "http://www.w3.org/2000/svg";
const DEFS_SVG_ID = "audaz-bokeh-motion-blur-defs";
let nextFilterSeq = 1;

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export function normalizeMotionBlurOptions(
  input: boolean | AudazMotionBlurOptions | undefined,
  fallback: AudazMotionBlurOptions = DEFAULT_MOTION_BLUR_OPTIONS,
): Required<AudazMotionBlurOptions> {
  if (input === false) {
    return { ...DEFAULT_MOTION_BLUR_OPTIONS, ...fallback, enabled: false };
  }
  if (input === true || input === undefined) {
    return {
      ...DEFAULT_MOTION_BLUR_OPTIONS,
      ...fallback,
      enabled: input === true ? true : (fallback.enabled ?? DEFAULT_MOTION_BLUR_OPTIONS.enabled),
    };
  }
  return {
    ...DEFAULT_MOTION_BLUR_OPTIONS,
    ...fallback,
    ...input,
    enabled: input.enabled ?? fallback.enabled ?? true,
  };
}

/**
 * Calcula el desenfoque direccional anisotrópico `(blurX, blurY)` a partir del vector
 * de velocidad `(vx, vy)` en px/s, delegando el techo óptico al modo `"movimiento"` de **Bokeh**.
 */
export function computeBokehMotionBlur(
  vx: number,
  vy: number,
  options: boolean | AudazMotionBlurOptions = DEFAULT_MOTION_BLUR_OPTIONS,
  reducedMotion = false,
): AudazMotionBlurMetrics {
  const cfg = normalizeMotionBlurOptions(options);
  const spec = getBokehModeSpec("movimiento");
  const speed = Math.hypot(vx, vy);
  const angleDeg = speed > 0.001 ? Number(((Math.atan2(vy, vx) * 180) / Math.PI).toFixed(1)) : 0;

  if (!cfg.enabled || reducedMotion) {
    return {
      blurX: 0,
      blurY: 0,
      magnitude: 0,
      angleDeg,
      speed: Number(speed.toFixed(1)),
      active: false,
      bokehCapPx: 0,
    };
  }

  // Consulta directa a Bokeh ("movimiento"): aplica apertura f-stop, bajo consumo y reduced-motion.
  const bokehCapPx = computeEffectiveBokehRadius(
    {
      ...spec.defaults,
      enabled: true,
      mode: "movimiento",
      radiusPx: clamp(cfg.maxBlurPx, 0, 24),
      aperture: clamp(cfg.aperture, 1.2, 16),
      angleDeg,
      lowPower: cfg.lowPower,
    },
    reducedMotion,
  );

  if (bokehCapPx <= 0 || speed <= cfg.thresholdPxPerSec) {
    return {
      blurX: 0,
      blurY: 0,
      magnitude: 0,
      angleDeg,
      speed: Number(speed.toFixed(1)),
      active: false,
      bokehCapPx,
    };
  }

  const effectiveSpeed = speed - cfg.thresholdPxPerSec;
  const shutterFactor = clamp(cfg.shutterAngle, 0, 360) / 180; // 180° = 1.0x cinematográfico
  const intensity = clamp(cfg.intensity, 0, 1.5);
  // 1600 px/s alcanza ~100% del radio permitido por Bokeh con shutter 180° e intensity 1.0
  const normalized = clamp((effectiveSpeed / 1600) * shutterFactor * intensity, 0, 1);
  const magnitude = Number((normalized * bokehCapPx).toFixed(2));

  const dirX = Math.abs(vx) / speed;
  const dirY = Math.abs(vy) / speed;
  const blurX = Number((magnitude * dirX).toFixed(2));
  const blurY = Number((magnitude * dirY).toFixed(2));

  return {
    blurX,
    blurY,
    magnitude,
    angleDeg,
    speed: Number(speed.toFixed(1)),
    active: magnitude >= 0.15,
    bokehCapPx,
  };
}

function ensureSvgDefsContainer(): SVGDefsElement | null {
  if (typeof document === "undefined" || !document.body) return null;
  let svg = document.getElementById(DEFS_SVG_ID) as SVGSVGElement | null;
  if (!svg) {
    svg = document.createElementNS(SVG_NS, "svg");
    svg.id = DEFS_SVG_ID;
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");
    svg.style.position = "fixed";
    svg.style.width = "0";
    svg.style.height = "0";
    svg.style.pointerEvents = "none";
    svg.style.overflow = "hidden";
    const defs = document.createElementNS(SVG_NS, "defs");
    svg.appendChild(defs);
    document.body.appendChild(svg);
    return defs;
  }
  return (svg.querySelector("defs") as SVGDefsElement | null) ?? null;
}

export interface BokehMotionBlurController {
  setVelocity(vx: number, vy: number, reducedMotion?: boolean): AudazMotionBlurMetrics;
  /** Emite un pulso de Motion Blur sincronizado con un desplazamiento `(dx, dy)` en `durationMs`. */
  pulse(dx: number, dy: number, durationMs: number, reducedMotion?: boolean): AudazMotionBlurMetrics;
  clear(): void;
  getLastMetrics(): AudazMotionBlurMetrics;
  destroy(): void;
}

/**
 * Conecta el Motion Blur direccional de **Bokeh** sobre un elemento HTML concreto.
 * Usa filtro SVG anisotrópico `feGaussianBlur stdDeviation="blurX blurY"` cuando está disponible,
 * o cae con seguridad a `filter: blur(...)` CSS.
 */
export function createBokehMotionBlur(
  el: HTMLElement | null,
  options: boolean | AudazMotionBlurOptions = DEFAULT_MOTION_BLUR_OPTIONS,
): BokehMotionBlurController {
  const cfg = normalizeMotionBlurOptions(options);
  let lastMetrics: AudazMotionBlurMetrics = {
    blurX: 0,
    blurY: 0,
    magnitude: 0,
    angleDeg: 0,
    speed: 0,
    active: false,
    bokehCapPx: 0,
  };

  let filterId: string | null = null;
  let filterNode: SVGFilterElement | null = null;
  let blurNode: SVGFEGaussianBlurElement | null = null;
  let pulseRafId = 0;

  const ensureFilter = (): boolean => {
    if (cfg.renderMode === "css") return false;
    if (blurNode && filterId) return true;
    const defs = ensureSvgDefsContainer();
    if (!defs || typeof document === "undefined") return false;
    filterId = `audaz-bokeh-mb-${nextFilterSeq}`;
    nextFilterSeq += 1;

    filterNode = document.createElementNS(SVG_NS, "filter");
    filterNode.id = filterId;
    filterNode.setAttribute("x", "-25%");
    filterNode.setAttribute("y", "-25%");
    filterNode.setAttribute("width", "150%");
    filterNode.setAttribute("height", "150%");

    blurNode = document.createElementNS(SVG_NS, "feGaussianBlur");
    blurNode.setAttribute("in", "SourceGraphic");
    blurNode.setAttribute("stdDeviation", "0 0");
    blurNode.setAttribute("edgeMode", "none");

    filterNode.appendChild(blurNode);
    defs.appendChild(filterNode);
    return true;
  };

  const clear = () => {
    if (pulseRafId && typeof cancelAnimationFrame === "function") {
      cancelAnimationFrame(pulseRafId);
      pulseRafId = 0;
    }
    if (blurNode) blurNode.setAttribute("stdDeviation", "0 0");
    if (el && el.style) {
      if (el.dataset?.audazMotionBlur === "active") {
        el.style.filter = "";
        delete el.dataset.audazMotionBlur;
      }
      el.style.removeProperty("--bokeh-motion-blur-x");
      el.style.removeProperty("--bokeh-motion-blur-y");
      el.style.removeProperty("--bokeh-motion-angle");
      el.style.removeProperty("--bokeh-motion-speed");
    }
    lastMetrics = { ...lastMetrics, blurX: 0, blurY: 0, magnitude: 0, speed: 0, active: false };
  };

  const applyMetrics = (m: AudazMotionBlurMetrics): AudazMotionBlurMetrics => {
    lastMetrics = m;
    if (!el || !el.style) return m;

    if (!m.active) {
      clear();
      return m;
    }

    el.dataset.audazMotionBlur = "active";
    el.style.setProperty("--bokeh-motion-blur-x", `${m.blurX}px`);
    el.style.setProperty("--bokeh-motion-blur-y", `${m.blurY}px`);
    el.style.setProperty("--bokeh-motion-angle", `${m.angleDeg}deg`);
    el.style.setProperty("--bokeh-motion-speed", String(m.speed));

    if (ensureFilter() && blurNode && filterId) {
      blurNode.setAttribute("stdDeviation", `${m.blurX} ${m.blurY}`);
      el.style.filter = `url(#${filterId})`;
    } else {
      // Fallback CSS seguro (suavizado al 65% por ser isotrópico)
      const iso = Number((m.magnitude * 0.65).toFixed(2));
      el.style.filter = `blur(${iso}px)`;
    }
    return m;
  };

  const setVelocity = (vx: number, vy: number, reducedMotion = false): AudazMotionBlurMetrics => {
    const m = computeBokehMotionBlur(vx, vy, cfg, reducedMotion);
    return applyMetrics(m);
  };

  const pulse = (
    dx: number,
    dy: number,
    durationMs: number,
    reducedMotion = false,
  ): AudazMotionBlurMetrics => {
    if (pulseRafId && typeof cancelAnimationFrame === "function") {
      cancelAnimationFrame(pulseRafId);
      pulseRafId = 0;
    }
    const safeSec = Math.max(durationMs / 1000, 0.08);
    // Velocidad pico aproximada de un resorte amortiguado: ~2.1x la velocidad media
    const peakVx = (dx / safeSec) * 2.1;
    const peakVy = (dy / safeSec) * 2.1;
    const peak = computeBokehMotionBlur(peakVx, peakVy, cfg, reducedMotion);

    if (!peak.active || !el || typeof requestAnimationFrame !== "function") {
      return applyMetrics(peak);
    }

    const startTs = performance.now();
    const totalMs = Math.max(110, Math.min(durationMs, 900));

    const frame = (now: number) => {
      const p = Math.min(1, Math.max(0, (now - startTs) / totalMs));
      // Envolvente rápida de velocidad de resorte: pico en p ~= 0.22 y caída limpia a 0
      const envelope = Math.sin(Math.PI * Math.pow(p, 0.65));
      if (p >= 1 || envelope < 0.04) {
        clear();
        return;
      }
      applyMetrics({
        ...peak,
        blurX: Number((peak.blurX * envelope).toFixed(2)),
        blurY: Number((peak.blurY * envelope).toFixed(2)),
        magnitude: Number((peak.magnitude * envelope).toFixed(2)),
        speed: Number((peak.speed * envelope).toFixed(1)),
        active: peak.magnitude * envelope >= 0.15,
      });
      pulseRafId = requestAnimationFrame(frame);
    };

    pulseRafId = requestAnimationFrame(frame);
    return peak;
  };

  return {
    setVelocity,
    pulse,
    clear,
    getLastMetrics: () => ({ ...lastMetrics }),
    destroy() {
      clear();
      filterNode?.remove();
      filterNode = null;
      blurNode = null;
      filterId = null;
    },
  };
}
