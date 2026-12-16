/**
 * Efectos de sonido domésticos y ambientales realistas para llamadas desde casa (Sección 3.5).
 *
 * Por qué existe:
 * - La Freqüencia no ocurre en una cabina profesional: son 4 amigos conectados en
 *   videollamada/audiollamada desde sus casas.
 * - Estos efectos sutiles refuerzan esa naturalidad en las intervenciones y cambios
 *   de turno:
 *   1. `desk_drop`: caída accidental de un objeto/material en el escritorio.
 *   2. `signal_glitch`: breve interferencia o microcorte de señal porque se apagó o
 *      reinició la computadora durante el cambio de locutor.
 *   3. `dog_bark`: ladrido breve y lejano de un perro en el patio.
 *   4. `home_interruption`: timbre suave de llamada entrante o aviso doméstico de fondo.
 *
 * Cómo evita romper el audio (sin "voz de ardilla"):
 * - En el backend, si existen clips MP3 Mono 44.1 kHz pre-renderizados en
 *   `public/audio/sfx/<efecto>.mp3` (generados por `scripts/generate-sfx.mjs` con
 *   la misma topología exactísima que ElevenLabs `mp3_44100_128` Mono), `stitchMp3Clips`
 *   los intercala de forma segura sin cambiar frecuencia ni canales.
 * - En el navegador (Web Audio API), [`playDomesticAmbientWebAudio`] también puede
 *   reproducir una capa sutil no intrusiva sobre el grafo de salida al detectar
 *   transiciones de llamada, sin jamás alterar el stream principal del decodificador.
 */
import { promises as fs } from "node:fs";
import path from "node:path";
import type { DomesticSfxKind, DialogueMode } from "./types";

export type DomesticSfxDescriptor = {
  kind: DomesticSfxKind;
  label: string;
  scriptCue: string;
  file: string;
};

export const DOMESTIC_SFX_CATALOG: Record<DomesticSfxKind, DomesticSfxDescriptor> = {
  desk_drop: {
    kind: "desk_drop",
    label: "Objeto cayendo en el escritorio",
    scriptCue:
      "Se cae accidentalmente una taza, pluma o placa sobre tu escritorio y sueltas una reacción breve y natural antes de seguir hablando.",
    file: "desk_drop.mp3",
  },
  signal_glitch: {
    kind: "signal_glitch",
    label: "Corte de señal / PC reiniciándose",
    scriptCue:
      "Al cambiar de turno hubo un microcorte de llamada porque se reinició la laptop o falló el WiFi; lo comentan con humor en una frase corta.",
    file: "signal_glitch.mp3",
  },
  dog_bark: {
    kind: "dog_bark",
    label: "Perro ladrando en el patio",
    scriptCue:
      "Se alcanza a colar el ladrido de un perro en el patio por el micrófono abierto de casa y alguien hace un comentario rápido de compas.",
    file: "dog_bark.mp3",
  },
  home_interruption: {
    kind: "home_interruption",
    label: "Interrupción cotidiana en casa / llamada entrante",
    scriptCue:
      "Entra brevemente un aviso cotidiano en casa (por ejemplo la mamá pidiendo ayuda desde el pasillo o el tono de una llamada entrante) y el locutor responde rapidísimo y retoma la plática.",
    file: "home_interruption.mp3",
  },
};

/**
 * Elige un efecto doméstico verosímil según el tipo de bloque:
 * - En `interrupcion_cambio` prioriza `signal_glitch` o `home_interruption` (~45 % de las veces).
 * - En `rutina_libre` intercala ocasionalmente (~35 %) uno de los 4 efectos para que
 *   se sienta orgánico y nunca repetitivo.
 */
export function pickDomesticSfxForBlock(
  mode: DialogueMode,
  seed = Date.now(),
): DomesticSfxKind | null {
  const roll = Math.abs(seed % 100);
  if (mode === "interrupcion_cambio") {
    if (roll < 35) return "signal_glitch";
    if (roll < 55) return "home_interruption";
    if (roll < 70) return "desk_drop";
    return null;
  }
  if (roll < 15) return "desk_drop";
  if (roll < 28) return "dog_bark";
  if (roll < 40) return "home_interruption";
  if (roll < 48) return "signal_glitch";
  return null;
}

/**
 * Lee los bytes MP3 de un efecto doméstico si existe pre-generado en `public/audio/sfx/`.
 * Devuelve `null` silenciosamente si todavía no está renderizado, degradando con gracia.
 */
export async function loadDomesticSfxMp3(kind: DomesticSfxKind): Promise<Buffer | null> {
  const desc = DOMESTIC_SFX_CATALOG[kind];
  if (!desc) return null;
  const fullPath = path.join(process.cwd(), "public", "audio", "sfx", desc.file);
  try {
    const buf = await fs.readFile(fullPath);
    return buf.length >= 256 ? buf : null;
  } catch {
    return null;
  }
}
