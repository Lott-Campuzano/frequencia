/**
 * Bokeh — Catálogo de los 7 modos ópticos canónicos.
 */

import type { BokehModeId, BokehModeSpec } from "./types";

export const BOKEH_MODES: readonly BokehModeSpec[] = [
  {
    id: "movimiento",
    label: "Movimiento",
    description: "Estela direccional parametrizada por ángulo y velocidad con atenuación segura.",
    defaults: {
      radiusPx: 14,
      aperture: 2.8,
      angleDeg: 15,
      focalX: 0.5,
      focalY: 0.5,
      focalBand: 0.45,
      bladeCount: 7,
      highlightGain: 0.25,
    },
    lowPowerRadiusCap: 6,
    motionSensitive: true,
  },
  {
    id: "radial",
    label: "Radial",
    description: "Desenfoque concéntrico desde el punto focal hacia la periferia del encuadre.",
    defaults: {
      radiusPx: 16,
      aperture: 2.0,
      angleDeg: 0,
      focalX: 0.5,
      focalY: 0.46,
      focalBand: 0.38,
      bladeCount: 8,
      highlightGain: 0.35,
    },
    lowPowerRadiusCap: 7,
    motionSensitive: true,
  },
  {
    id: "miniatura",
    label: "Miniatura",
    description: "Efecto tilt-shift con franja nítida central y caída progresiva superior/inferior.",
    defaults: {
      radiusPx: 12,
      aperture: 1.8,
      angleDeg: 0,
      focalX: 0.5,
      focalY: 0.5,
      focalBand: 0.34,
      bladeCount: 7,
      highlightGain: 0.3,
    },
    lowPowerRadiusCap: 6,
    motionSensitive: false,
  },
  {
    id: "gaussiano",
    label: "Gaussiano",
    description: "Difusión uniforme isotrópica calibrada por radio en píxeles para máxima estabilidad.",
    defaults: {
      radiusPx: 14,
      aperture: 2.8,
      angleDeg: 0,
      focalX: 0.5,
      focalY: 0.5,
      focalBand: 0.5,
      bladeCount: 6,
      highlightGain: 0.15,
    },
    lowPowerRadiusCap: 8,
    motionSensitive: false,
  },
  {
    id: "fondo",
    label: "Fondo",
    description: "Separa la capa ambiental posterior preservando texto y controles principales nítidos.",
    defaults: {
      radiusPx: 20,
      aperture: 1.4,
      angleDeg: 0,
      focalX: 0.5,
      focalY: 0.5,
      focalBand: 0.6,
      bladeCount: 9,
      highlightGain: 0.42,
    },
    lowPowerRadiusCap: 10,
    motionSensitive: false,
  },
  {
    id: "selectivo",
    label: "Selectivo",
    description: "Máscara focal inteligente centrada en el plano activo con transición suave al entorno.",
    defaults: {
      radiusPx: 18,
      aperture: 1.6,
      angleDeg: 0,
      focalX: 0.5,
      focalY: 0.45,
      focalBand: 0.42,
      bladeCount: 8,
      highlightGain: 0.4,
    },
    lowPowerRadiusCap: 8,
    motionSensitive: false,
  },
  {
    id: "de-lente",
    label: "De lente",
    description: "Discos de confusión ópticos modelados por apertura f-stop, hojas de diafragma y altas luces.",
    defaults: {
      radiusPx: 22,
      aperture: 1.2,
      angleDeg: 0,
      focalX: 0.5,
      focalY: 0.5,
      focalBand: 0.4,
      bladeCount: 7,
      highlightGain: 0.65,
    },
    lowPowerRadiusCap: 9,
    motionSensitive: false,
  },
] as const;

export const BOKEH_MODE_MAP: ReadonlyMap<BokehModeId, BokehModeSpec> = new Map(
  BOKEH_MODES.map((m) => [m.id, m]),
);

export function getBokehModeSpec(id: string | null | undefined): BokehModeSpec {
  if (!id) return BOKEH_MODES[4]; // "fondo" por defecto
  return BOKEH_MODE_MAP.get(id as BokehModeId) ?? BOKEH_MODES[4];
}
