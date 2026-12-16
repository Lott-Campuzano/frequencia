"use client";

import { useEffect, useRef } from "react";
import { useRadio } from "./player-provider";

const BAR_COUNT = 36;

/**
 * Espectrómetro híbrido de onda sinusoidal y FFT (v3.0.0):
 * - Si la canción dispone de `waveform.json` precalculado (`waveformPeaks`), dibuja la
 *   onda real completa instantáneamente sin descargar ni decodificar el audio en el cliente,
 *   iluminando el avance real con el acento activo del tema.
 * - Cuando está reproduciendo, combina los datos en vivo del `AnalyserNode` en `<canvas>`
 *   con `requestAnimationFrame` respetando `prefers-reduced-motion`.
 */
export function Spectrogram({ isVoice = false }: { isVoice?: boolean }) {
  const { status, getFrequencyData, waveformPeaks, progress } = useRadio();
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
      const activeColor =
        styles.getPropertyValue(isVoice ? "--acid" : "--signal").trim() || "#e85d04";
      const idleColor = styles.getPropertyValue("--line-strong").trim() || "#888";

      const hasAudio = !reducedMotion && status === "playing" && getFrequencyData(bins);
      const gap = 2.5;
      const barWidth = Math.max(2.5, (width - gap * (BAR_COUNT - 1)) / BAR_COUNT);
      const ratioPlayed =
        progress.duration > 0 ? Math.min(1, progress.current / progress.duration) : 0;

      for (let i = 0; i < BAR_COUNT; i += 1) {
        const precomputed =
          waveformPeaks && waveformPeaks.length > 0
            ? waveformPeaks[Math.floor((i / BAR_COUNT) * waveformPeaks.length)] ?? 0.2
            : null;

        let ratio = precomputed !== null ? Math.max(0.12, precomputed * 0.92) : 0.1;
        if (hasAudio) {
          const binIndex = Math.min(bins.length - 1, Math.floor((i / BAR_COUNT) * 38));
          const energy = bins[binIndex] / 255;
          ratio =
            precomputed !== null
              ? Math.max(0.12, Math.min(1, precomputed * 0.55 + energy * 0.65))
              : Math.max(0.08, Math.min(1, energy * 1.15));
        }

        peaks[i] = Math.max(ratio, peaks[i] - 0.025);

        const barH = Math.max(4, Math.round(ratio * (height - 6)));
        const x = i * (barWidth + gap);
        const y = (height - barH) / 2;

        const isBeforeCursor = precomputed !== null && i / BAR_COUNT <= ratioPlayed;
        ctx.fillStyle = hasAudio || isBeforeCursor ? activeColor : idleColor;
        ctx.globalAlpha = hasAudio ? (isBeforeCursor ? 0.96 : 0.78) : isBeforeCursor ? 0.85 : 0.42;
        ctx.beginPath();
        ctx.roundRect(x, y, barWidth, barH, 2);
        ctx.fill();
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
  }, [status, getFrequencyData, isVoice, waveformPeaks, progress.current, progress.duration]);

  return (
    <div
      className="rounded-xl border border-line bg-surface-2/60 px-2.5 py-2"
      aria-hidden="true"
    >
      <canvas ref={canvasRef} className="block h-12 w-full" />
    </div>
  );
}
