"use client";

import { useEffect, useRef } from "react";
import { useRadio } from "./player-provider";

const BAR_COUNT = 28;

/**
 * Espectrograma en tiempo real conectado al `AnalyserNode` de Web Audio.
 *
 * Por qué usa `<canvas>` + `requestAnimationFrame` en vez de barras DOM en React:
 * - Actualizar 28 barras a 60 fps mediante estado React dispararía re-renders constantes
 *   en todo el reproductor; leer `getFrequencyData(bins)` directo en un bucle `rAF` mantiene
 *   el costo casi en cero y respeta `prefers-reduced-motion: reduce` (dibuja solo la línea
 *   base estática) y `devicePixelRatio` (topado a 2× para no saturar GPUs móviles).
 * - Cuando está en pausa muestra una línea base tranquila sin animación falsa.
 */
export function Spectrogram({ isVoice = false }: { isVoice?: boolean }) {
  const { status, getFrequencyData } = useRadio();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const bins = new Uint8Array(64);
    const peaks = new Float32Array(BAR_COUNT);
    let rafId = 0;

    const draw = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = canvas.clientWidth || 320;
      const height = canvas.clientHeight || 52;
      if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, width, height);

      const styles = getComputedStyle(document.documentElement);
      const activeColor = styles.getPropertyValue(isVoice ? "--acid" : "--signal").trim() || "#d44d28";
      const idleColor = styles.getPropertyValue("--line-strong").trim() || "#888";

      const hasAudio = !reducedMotion && status === "playing" && getFrequencyData(bins);
      const gap = 3;
      const barWidth = Math.max(3, (width - gap * (BAR_COUNT - 1)) / BAR_COUNT);

      for (let i = 0; i < BAR_COUNT; i += 1) {
        let ratio = 0.08;
        if (hasAudio) {
          // Agrupa las frecuencias bajas/medias donde vive la mayor parte de la música.
          const binIndex = Math.min(bins.length - 1, Math.floor((i / BAR_COUNT) * 38));
          const energy = bins[binIndex] / 255;
          ratio = Math.max(0.08, Math.min(1, energy * 1.15));
        }

        peaks[i] = Math.max(ratio, peaks[i] - 0.025);

        const barH = Math.max(4, Math.round(ratio * (height - 6)));
        const x = i * (barWidth + gap);
        const y = height - barH;

        ctx.fillStyle = hasAudio ? activeColor : idleColor;
        ctx.globalAlpha = hasAudio ? 0.9 : 0.45;
        ctx.beginPath();
        ctx.roundRect(x, y, barWidth, barH, 2);
        ctx.fill();

        if (hasAudio && peaks[i] > 0.14) {
          const peakY = Math.max(2, height - Math.round(peaks[i] * (height - 6)) - 3);
          ctx.globalAlpha = 0.45;
          ctx.fillRect(x, peakY, barWidth, 2);
        }
      }

      ctx.restore();

      if (status === "playing" && !reducedMotion) {
        rafId = window.requestAnimationFrame(draw);
      }
    };

    draw();
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [status, getFrequencyData, isVoice]);

  return (
    <div
      className="rounded-lg border border-line bg-surface-2/60 px-2.5 py-2"
      aria-hidden="true"
    >
      <canvas ref={canvasRef} className="block h-12 w-full" />
    </div>
  );
}
