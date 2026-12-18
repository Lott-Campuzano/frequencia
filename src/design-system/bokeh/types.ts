/**
 * Bokeh — Motor de desenfoque óptico con 7 modos fotográficos realistas,
 * control de apertura/diafragma, modo bajo consumo y respeto a prefers-reduced-motion.
 */

export type BokehModeId =
  | "movimiento"
  | "radial"
  | "miniatura"
  | "gaussiano"
  | "fondo"
  | "selectivo"
  | "de-lente";

export interface BokehOpticalParams {
  /** Intensidad de radio en píxeles [0..40] */
  radiusPx: number;
  /** Apertura equivalente f-stop [1.2 .. 16.0] */
  aperture: number;
  /** Ángulo direccional para modo movimiento (grados 0..360) */
  angleDeg: number;
  /** Centro focal normalizado [0..1] para radial/selectivo */
  focalX: number;
  focalY: number;
  /** Ancho de banda enfocada [0.1..0.9] para miniatura (tilt-shift) */
  focalBand: number;
  /** Hojas del diafragma [5..9] para modo de lente */
  bladeCount: number;
  /** Ganancia especular de discos bokeh [0..1] */
  highlightGain: number;
}

export interface BokehModeSpec {
  id: BokehModeId;
  label: string;
  description: string;
  defaults: BokehOpticalParams;
  /** Tope seguro de radio en modo bajo consumo */
  lowPowerRadiusCap: number;
  /** Indica si depende de animación/dirección que se atenúa en prefers-reduced-motion */
  motionSensitive: boolean;
}

export interface BokehConfig extends BokehOpticalParams {
  enabled: boolean;
  mode: BokehModeId;
  lowPower: boolean;
}

export interface BokehController {
  update: (patch: Partial<BokehConfig>) => void;
  getState: () => BokehConfig & { reducedMotion: boolean; effectiveRadiusPx: number };
  destroy: () => void;
}
