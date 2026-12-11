"use client";

import { useRadio } from "./player-provider";
import type { HostSummary, SongWithArtist } from "@/lib/types";

function mmss(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

export type HostTape = {
  host: HostSummary;
  songs: SongWithArtist[];
};

export function HostPicker({ entries }: { entries: HostTape[] }) {
  const { host: liveHost, switchingHost, selectHost } = useRadio();

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 border border-line bg-surface px-3 py-2">
        <p className="meta">
          Cabina actual · <span className="text-paper">{liveHost?.name ?? "—"}</span>
        </p>
        <p className="text-[11px] leading-relaxed text-muted">
          Elige locutor: entra con un clip de interrupción y arma un mix nuevo.
        </p>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        {entries.map(({ host, songs }) => {
          const live = host.id === liveHost?.id;
          const switching = switchingHost === host.id;
          return (
            <article
              key={host.id}
              className={`flex flex-col border bg-surface ${live ? "border-signal" : "border-line"}`}
            >
              <div className="flex items-start justify-between gap-4 border-b border-line p-4">
                <div>
                  <h3 className="display text-[clamp(2.4rem,5vw,3.6rem)] leading-[0.82]">
                    {host.name}
                  </h3>
                  <p className="meta mt-2 text-signal">{host.genre_focus}</p>
                </div>
                <div className="text-right">
                  <p className="meta">{host.block_hours}</p>
                  {live ? (
                    <span className="mt-2 inline-flex items-center gap-1.5 font-mono text-[9px] uppercase tracking-[0.12em] text-live">
                      <span className="live-dot" aria-hidden="true" /> Al aire
                    </span>
                  ) : (
                    <button
                      type="button"
                      className="btn btn-ghost mt-2 min-h-8 px-2.5 py-1 text-[10px]"
                      onClick={() => selectHost(host.id)}
                      disabled={Boolean(switchingHost)}
                    >
                      {switching ? "Cambiando…" : "Poner mix"}
                    </button>
                  )}
                </div>
              </div>

              <ol className="flex-1">
                {songs.map((song, index) => (
                  <li
                    key={song.id}
                    className="flex items-center gap-3 border-b border-line px-4 py-2.5 last:border-b-0"
                  >
                    <span className="w-5 font-mono text-[10px] tabular-nums text-muted">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] text-paper/90">{song.title}</p>
                      <p className="truncate text-[11px] text-muted">
                        {song.artist?.name ?? "Artista local"}
                      </p>
                    </div>
                    <span className="meta tabular-nums">{mmss(song.duration_sec)}</span>
                  </li>
                ))}
                {!songs.length ? (
                  <li className="px-4 py-5 text-sm text-muted">
                    Sin rolas en su género todavía.
                  </li>
                ) : null}
              </ol>

              <p className="border-t border-line p-4 text-xs leading-relaxed text-muted">
                “{host.catchphrase}”
              </p>
            </article>
          );
        })}
      </div>
    </div>
  );
}
