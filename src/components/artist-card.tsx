import type { Artist } from "@/lib/types";
import { CoverArt } from "./cover-art";

export function ArtistCard({
  artist,
  plays,
  retention,
  songs,
}: {
  artist: Artist;
  plays: number;
  retention: number;
  songs: number;
}) {
  return (
    <article className="panel flex flex-col overflow-hidden">
      <div className="flex items-center gap-3 border-b border-line p-4">
        <div
          data-ui-media="true"
          className="fq-media h-12 w-12 shrink-0 border border-line"
          style={{ borderRadius: "var(--ui-radius-media, 10px)" }}
        >
          <CoverArt name={artist.name} className="h-full w-full" />
        </div>
        <div className="min-w-0">
          <h2 className="truncate font-semibold text-paper">{artist.name}</h2>
          <p className="truncate text-xs text-muted">
            {artist.city} · {artist.genre}
          </p>
        </div>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <p className="line-clamp-3 text-sm leading-relaxed text-paper-dim">
          {artist.bio_short ?? "Sin biografía registrada todavía."}
        </p>

        <div className="mt-auto flex items-center justify-between border-t border-line pt-3 text-xs text-muted">
          <span className="font-mono">
            {songs} {songs === 1 ? "rola" : "rolas"} · {plays.toLocaleString("es-MX")} plays
          </span>
          <span className="font-mono text-acid">{retention}% ret.</span>
        </div>

        {artist.instagram ? (
          <p className="mt-2 truncate font-mono text-[11px] text-muted">{artist.instagram}</p>
        ) : null}
      </div>
    </article>
  );
}
