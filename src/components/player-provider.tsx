"use client";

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
        preload="auto"
        playsInline
        className="hidden"
      />
      <audio
        ref={engine.audioRefs.b}
        crossOrigin="anonymous"
        preload="auto"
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
