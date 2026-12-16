"use client";

/**
 * Proveedor React del motor de radio (`useRadioEngine`).
 *
 * Por qué monta dos `<audio>` ocultos con `crossOrigin="anonymous"` y `playsInline`:
 * - Dos elementos (`a` y `b`) permiten hacer *crossfade* real con Web Audio API sin cortar
 *   la reproducción mientras carga la siguiente pista o intervención de voz.
 * - `crossOrigin="anonymous"` es obligatorio para conectar `<audio>` a `AnalyserNode`
 *   (espectrograma) cuando el audio proviene de otro origen (Supabase Storage o R2).
 * - `playsInline` evita que navegadores móviles (especialmente iOS Safari) secuestren el
 *   audio en un reproductor a pantalla completa.
 */
import { createContext, useContext, type ReactNode } from "react";
import { useRadioEngine, type QueueResponse, type RadioEngine } from "@/hooks/use-radio-engine";

const RadioContext = createContext<RadioEngine | null>(null);

export function PlayerProvider({
  children,
  initial,
}: {
  children: ReactNode;
  initial?: QueueResponse;
}) {
  const engine = useRadioEngine(initial);
  return (
    <RadioContext.Provider value={engine}>
      {children}
      <audio
        ref={engine.audioRefs.a}
        crossOrigin="anonymous"
        preload="metadata"
        playsInline
        className="hidden"
      />
      <audio
        ref={engine.audioRefs.b}
        crossOrigin="anonymous"
        preload="metadata"
        playsInline
        className="hidden"
      />
    </RadioContext.Provider>
  );
}

export function useRadio(): RadioEngine {
  const context = useContext(RadioContext);
  if (!context) throw new Error("useRadio debe usarse dentro de PlayerProvider");
  return context;
}
