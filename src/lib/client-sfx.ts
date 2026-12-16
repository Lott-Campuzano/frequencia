"use client";

/**
 * Sintetizador ligero de efectos domésticos en Web Audio API (Sección 3.5).
 *
 * Por qué existe:
 * - Complementa los guiones de llamada desde casa con micro-efectos realistas y
 *   sutiles en volumen bajo (-18 dB) que jamás alteran el flujo del decodificador
 *   ni requieren descargas pesadas:
 *   1. `desk_drop`: golpe seco breve y rebote de objeto sobre escritorio de madera.
 *   2. `signal_glitch`: microcorte digital / chasquido corto de reconexión de llamada.
 *   3. `dog_bark`: dos ladridos lejanos filtrados pasa-banda (patio).
 *   4. `home_interruption`: doble tono suave de notificación/llamada entrante en casa.
 */
import type { DomesticSfxKind } from "./types";

export function playDomesticSfxInBrowser(
  ctx: AudioContext | null,
  destination: AudioNode | null,
  kind: DomesticSfxKind,
): void {
  if (!ctx || !destination || ctx.state !== "running") return;

  try {
    const now = ctx.currentTime + 0.05;
    const bus = ctx.createGain();
    bus.gain.setValueAtTime(0.14, now);
    bus.connect(destination);

    if (kind === "desk_drop") {
      // Golpe inicial de objeto en madera + pequeño rebote a los 110ms
      [0, 0.11, 0.19].forEach((offset, i) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(190 - i * 28, now + offset);
        osc.frequency.exponentialRampToValueAtTime(52, now + offset + 0.07);
        g.gain.setValueAtTime(0.45 / (i + 1), now + offset);
        g.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.085);
        osc.connect(g).connect(bus);
        osc.start(now + offset);
        osc.stop(now + offset + 0.09);
      });
      return;
    }

    if (kind === "signal_glitch") {
      // Micro-interferencia de paquete perdido / reconexión de llamada
      const bufferSize = Math.floor(ctx.sampleRate * 0.16);
      const noiseBuf = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < bufferSize; i += 1) {
        const chop = Math.floor(i / 640) % 2 === 0 ? 1 : 0.08;
        data[i] = (Math.random() * 2 - 1) * chop * 0.35;
      }
      const src = ctx.createBufferSource();
      src.buffer = noiseBuf;
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.setValueAtTime(1450, now);
      bp.Q.setValueAtTime(3.2, now);
      src.connect(bp).connect(bus);
      src.start(now);
      src.stop(now + 0.16);
      return;
    }

    if (kind === "dog_bark") {
      // Dos ladridos lejanos filtrados para sonar en el patio
      [0, 0.28].forEach((offset) => {
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const g = ctx.createGain();
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(310, now + offset);
        osc.frequency.exponentialRampToValueAtTime(520, now + offset + 0.04);
        osc.frequency.exponentialRampToValueAtTime(220, now + offset + 0.14);
        filter.type = "bandpass";
        filter.frequency.setValueAtTime(680, now + offset);
        filter.Q.setValueAtTime(2.5, now + offset);
        g.gain.setValueAtTime(0.001, now + offset);
        g.gain.linearRampToValueAtTime(0.24, now + offset + 0.025);
        g.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.16);
        osc.connect(filter).connect(g).connect(bus);
        osc.start(now + offset);
        osc.stop(now + offset + 0.17);
      });
      return;
    }

    if (kind === "home_interruption") {
      // Doble timbre suave de llamada entrante en el celular de casa
      [0, 0.22].forEach((offset) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(offset === 0 ? 660 : 880, now + offset);
        g.gain.setValueAtTime(0.001, now + offset);
        g.gain.linearRampToValueAtTime(0.22, now + offset + 0.02);
        g.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.18);
        osc.connect(g).connect(bus);
        osc.start(now + offset);
        osc.stop(now + offset + 0.19);
      });
    }
  } catch {
    /* degradación silenciosa si el navegador restringe Web Audio */
  }
}
