"use client";

import { useState } from "react";
import { motion } from "@/design-system/audaz";
import { TACTILE_SPRING, TactileSurface } from "@/design-system/primitives";
import { CoverArt } from "./cover-art";
import { useRadio } from "./player-provider";

function mmss(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return "—:—";
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

function SongThumb({
  src,
  title,
  artist,
}: {
  src: string | null | undefined;
  title: string;
  artist: string;
}) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) {
    return (
      <div
        data-ui-media="true"
        className="fq-media h-11 w-11 shrink-0 border border-line"
        style={{ borderRadius: "var(--ui-radius-media, 10px)" }}
      >
        <CoverArt
          name={`${title} ${artist}`}
          title={`Miniatura de ${title}`}
          className="h-full w-full"
        />
      </div>
    );
  }
  return (
    <img
      src={src}
      alt={`Carátula de ${title}`}
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
      data-ui-media="true"
      className="fq-media h-11 w-11 shrink-0 border border-line bg-surface-2 object-cover"
      style={{ borderRadius: "var(--ui-radius-media, 10px)" }}
    />
  );
}

/**
 * Cola de próximas canciones con miniaturas WebP 200x200 (`loading="lazy"`)
 * y microinteracciones táctiles de Framer Motion.
 */
export function UpcomingSongs() {
  const { items, index, status, playIndex } = useRadio();

  const entries = items
    .map((item, queueIndex) => ({ item, queueIndex }))
    .filter((entry): entry is { item: Extract<(typeof items)[number], { type: "song" }>; queueIndex: number } =>
      entry.item.type === "song",
    )
    .slice(0, 8);

  return (
    <TactileSurface className="flex flex-col overflow-hidden">
      <div className="flex items-baseline justify-between border-b border-line px-4 py-3">
        <div>
          <h2 className="text-lg font-bold text-paper">Siguientes canciones</h2>
          <p className="text-[11px] text-muted">Toca cualquiera para brincar al instante</p>
        </div>
        <span className="font-mono text-xs text-muted">{entries.length} en cola</span>
      </div>

      <ol className="divide-y divide-line">
        {entries.length === 0 ? (
          <li className="px-4 py-6 text-sm text-muted">Cargando programación…</li>
        ) : (
          entries.map(({ item, queueIndex }) => {
            const active = queueIndex === index;
            const song = item.song;
            const thumb = song.cover_200_url || song.cover_800_url || song.cover_url;

            return (
              <li key={item.id}>
                <motion.button
                  type="button"
                  whileHover={{ x: 2 }}
                  whileTap={{ scale: 0.99 }}
                  transition={TACTILE_SPRING}
                  onClick={() => playIndex(queueIndex)}
                  className={`flex w-full items-center gap-3 px-4 py-2.5 text-left transition-colors ${
                    active ? "bg-surface-2/90" : "hover:bg-surface-2/60"
                  }`}
                  aria-current={active ? "true" : undefined}
                >
                  <SongThumb
                    src={thumb}
                    title={song.title}
                    artist={song.artist?.name ?? "Artista local"}
                  />

                  <div className="min-w-0 flex-1">
                    <p className={`truncate text-sm font-medium ${active ? "text-signal" : "text-paper"}`}>
                      {song.title}
                    </p>
                    <p className="truncate text-xs text-muted">
                      {song.artist?.name ?? "Artista local"}
                      {song.artist?.city ? ` · ${song.artist.city}` : ""}
                    </p>
                  </div>

                  <span className="shrink-0 font-mono text-xs tabular-nums text-muted">
                    {active && status === "playing" ? (
                      <span className="text-signal font-semibold">Sonando</span>
                    ) : (
                      mmss(song.duration_sec)
                    )}
                  </span>
                </motion.button>
              </li>
            );
          })
        )}
      </ol>
    </TactileSurface>
  );
}
