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
    <article className="group flex flex-col border border-line bg-surface transition-colors hover:border-line-strong">
      <ArtistTile artist={artist} className="aspect-[4/3] w-full" />
      <div className="flex flex-1 flex-col p-4">
        <h3 className="display text-[clamp(1.8rem,3vw,2.5rem)] leading-[0.88]">{artist.name}</h3>
        <p className="meta mt-2 text-signal">
          {artist.city}, {artist.state}
        </p>
        <p className="meta mt-1.5">
          {artist.genre} · {songs} {songs === 1 ? "rola" : "rolas"}
        </p>
        <p className="mt-3 line-clamp-2 text-pretty text-sm leading-relaxed text-muted">
          {artist.bio_short ?? "Falta bio_short: no se puede presentar al aire."}
        </p>

        <div className="mt-auto flex items-end justify-between gap-3 border-t border-line pt-4">
          <div>
            <p className="display text-3xl leading-none">{plays.toLocaleString("es-MX")}</p>
            <p className="meta mt-1">plays</p>
          </div>
          <div className="text-right">
            <p className="display text-3xl leading-none text-acid">{retention}%</p>
            <p className="meta mt-1">retención</p>
          </div>
        </div>

        {artist.instagram ? (
          <p className="mt-3 truncate font-mono text-[10px] tracking-[0.06em] text-muted">
            {artist.instagram}
          </p>
        ) : null}
      </div>
    </article>
  );
}
