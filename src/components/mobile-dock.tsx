"use client";

import { useRadio } from "./player-provider";
import { PauseIcon, PlayIcon, SkipIcon } from "./icons";

export function MobileDock() {
  const { current, status, toggle, skip } = useRadio();
  const title =
    current?.type === "song" ? current.song.title : current?.type === "voice" ? "Intervención" : "FREQUENCIA 140.1";
  const artist =
    current?.type === "song" ? (current.song.artist?.name ?? "Artista local") : "Voz al aire";

  return (
    <div
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-ink/95 backdrop-blur-md lg:hidden"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <div className="flex items-center gap-3 px-4 py-3">
        <button
          type="button"
          onClick={toggle}
          className="grid h-12 w-12 shrink-0 place-items-center rounded-full border border-signal bg-signal text-ink"
          aria-label={status === "playing" ? "Pausar radio" : "Reproducir radio"}
        >
          {status === "playing" ? (
            <PauseIcon className="h-5 w-5" />
          ) : (
            <PlayIcon className="ml-0.5 h-5 w-5" />
          )}
        </button>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm text-paper">{title}</p>
          <p className="truncate font-mono text-[10px] uppercase tracking-[0.12em] text-muted">
            {artist}
          </p>
        </div>
        <button
          type="button"
          onClick={skip}
          className="grid h-10 w-10 place-items-center border border-line text-paper"
          aria-label="Siguiente"
        >
          <SkipIcon className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
