import type { Metadata } from "next";
import { ArtistExplorer } from "@/components/artist-explorer";
import { listArtistStats, listArtists, listSongs } from "@/lib/repo";
import { dataMode } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Artistas",
  description: "Artistas locales que suenan en La Frequencia.",
};

export default async function ArtistsPage() {
  const [artists, songs, stats] = await Promise.all([
    listArtists(false),
    listSongs(false),
    listArtistStats(),
  ]);

  const entries = artists
    .map((artist) => {
      const stat = stats.find((s) => s.artist === artist.name);
      return {
        artist,
        plays: stat?.plays ?? 0,
        retention: stat?.retention_percent ?? 0,
        songs: songs.filter((s) => s.artist_id === artist.id).length,
      };
    })
    .sort((a, b) => b.plays - a.plays);

  return (
    <div className="shell py-6 sm:py-8">
      <div className="mb-6 flex flex-col gap-2 border-b border-line pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Artistas</h1>
          <p className="mt-1 text-sm text-muted">
            Proyectos independientes de la zona que suenan en la radio.
          </p>
        </div>
        <p className="font-mono text-xs text-muted">
          {entries.length} artistas · {songs.length} rolas
        </p>
      </div>

      {dataMode() === "local" ? (
        <div className="mb-5 rounded-lg border border-signal/40 bg-signal/5 px-3.5 py-2.5 text-xs text-paper-dim">
          <strong className="text-signal">Modo demo local:</strong> estos artistas son de ejemplo.
          Al conectar Supabase verás el catálogo real.
        </div>
      ) : null}

      <ArtistExplorer entries={entries} />
    </div>
  );
}
