"use client";

import { motion } from "framer-motion";
import { TACTILE_SPRING } from "@/design-system/primitives";
import { PauseIcon, PlayIcon, SkipIcon } from "./icons";
import { useRadio } from "./player-provider";

export function MobileDock() {
  const { current, status, toggle, skip, locutor } = useRadio();
  const title =
    current?.type === "song"
      ? current.song.title
      : current?.type === "voice"
        ? `En llamada: ${locutor?.name ?? "Locutor"}`
        : "La Freqüencia";
  const artist =
    current?.type === "song"
      ? (current.song.artist?.name ?? "Artista local")
      : "Conversación desde casa";

  return (
    <div
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/95 backdrop-blur-md lg:hidden"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <div className="flex items-center gap-3 px-4 py-2.5">
        <motion.button
          type="button"
          whileTap={{ scale: 0.9 }}
          transition={TACTILE_SPRING}
          onClick={toggle}
          className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-signal text-[var(--on-signal)] shadow-md"
          aria-label={status === "playing" ? "Pausar radio" : "Reproducir radio"}
        >
          {status === "playing" ? (
            <PauseIcon className="h-4 w-4" />
          ) : (
            <PlayIcon className="ml-0.5 h-4 w-4" />
          )}
        </motion.button>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-paper">{title}</p>
          <p className="truncate text-xs text-muted">{artist}</p>
        </div>
        <motion.button
          type="button"
          whileTap={{ scale: 0.9 }}
          transition={TACTILE_SPRING}
          onClick={skip}
          className="fq-hardware-btn grid h-9 w-9 place-items-center rounded-full"
          aria-label="Siguiente"
        >
          <SkipIcon className="h-4 w-4" />
        </motion.button>
      </div>
    </div>
  );
}
