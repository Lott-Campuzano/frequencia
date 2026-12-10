import type { Artist } from "@/lib/types";
import { ArtistTile } from "./artist-tile";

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
    <article className="group flex flex-col border border-line bg-surface transition-colors hover:border-paper/50">
      <ArtistTile artist={artist} className="aspect-[16/10] w-full" />
      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-start justify-between gap-3">
          <h3 className="display text-2xl leading-none">{artist.name}</h3>
          <span className="shrink-0 font-mono text-[10px] uppercase tracking-[0.12em] text-muted">
            {plays.toLocaleString("es-MX")} plays
          </span>
        </div>
        <p className="mt-2 font-mono text-[10px] uppercase tracking-[0.14em] text-signal">
          {artist.city}, {artist.state}
        </p>
        <p className="mt-0.5 font-mono text-[10px] uppercase tracking-[0.14em] text-muted">
          {artist.genre} · {songs} {songs === 1 ? "rola" : "rolas"}
        </p>
        <p className="mt-3 line-clamp-2 text-pretty text-sm leading-relaxed text-muted">
          {artist.bio_short ?? "Falta bio_short: no se puede presentar al aire."}
        </p>

        <div className="mt-auto pt-4">
          <div className="flex items-center justify-between font-mono text-[9px] uppercase tracking-[0.12em] text-muted">
            <span>Retención</span>
            <span className="text-paper">{retention}%</span>
          </div>
          <div className="mt-1.5 h-1 w-full bg-line">
            <div className="h-full bg-acid" style={{ width: `${retention}%` }} />
          </div>
          {artist.instagram ? (
            <p className="mt-3 font-mono text-[10px] tracking-[0.08em] text-muted">
              {artist.instagram}
            </p>
          ) : null}
        </div>
      </div>
    </article>
  );
}
