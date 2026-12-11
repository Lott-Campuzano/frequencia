"use client";

import { useRadio } from "./player-provider";
import { PauseIcon, PlayIcon, SkipIcon } from "./icons";

export function MobileDock() {
  const { current, status, toggle, skip, host } = useRadio();
  const title =
    current?.type === "song"
      ? current.song.title
      : current?.type === "voice"
        ? `Habla ${host?.name ?? "Locutor"}`
        : "La Frequencia";
  const artist =
    current?.type === "song"
      ? (current.song.artist?.name ?? "Artista local")
      : "Voz al aire";

  return (
    <div
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/95 backdrop-blur lg:hidden"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <div className="flex items-center gap-3 px-4 py-2.5">
        <button
          type="button"
          onClick={toggle}
          className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-signal text-[var(--on-signal)]"
          aria-label={status === "playing" ? "Pausar radio" : "Reproducir radio"}
        >
          {status === "playing" ? (
            <PauseIcon className="h-4 w-4" />
          ) : (
            <PlayIcon className="ml-0.5 h-4 w-4" />
          )}
        </button>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-paper">{title}</p>
          <p className="truncate text-xs text-muted">{artist}</p>
        </div>
        <button
          type="button"
          onClick={skip}
          className="grid h-9 w-9 place-items-center rounded-full border border-line text-paper"
          aria-label="Siguiente"
        >
          <SkipIcon className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
