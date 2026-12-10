import type { Metadata } from "next";
import { ArtistExplorer } from "@/components/artist-explorer";
import { listArtistStats, listArtists, listSongs } from "@/lib/repo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Artistas",
  description: "Directorio de artistas locales que suenan en FREQUENCIA 140.1: plays, oyentes y retención.",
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

  const totalPlays = entries.reduce((sum, entry) => sum + entry.plays, 0);
  const avgRetention = entries.length
    ? Math.round(entries.reduce((sum, entry) => sum + entry.retention, 0) / entries.length)
    : 0;

  return (
    <>
      <section className="border-b border-line">
        <div className="shell py-10 sm:py-14">
          <p className="label">Directorio · {new Date().getFullYear()}</p>
          <h1 className="display mt-3 text-[clamp(3rem,9vw,7rem)] leading-[0.8]">
            La <span className="text-signal">escena</span>
          </h1>
          <div className="mt-5 flex flex-col gap-5 border-t border-line pt-5 lg:flex-row lg:items-end lg:justify-between">
            <p className="max-w-xl text-pretty text-sm leading-relaxed text-muted">
              Artistas independientes del pueblo a la ciudad. Nadie paga por sonar:
              la señal se gana con rolas y con gente que se queda escuchando.
            </p>
            <dl className="grid grid-cols-2 gap-x-8 gap-y-3 sm:grid-cols-4">
              <div>
                <dt className="label">Artistas</dt>
                <dd className="display text-3xl">{entries.length}</dd>
              </div>
              <div>
                <dt className="label">Rolas</dt>
                <dd className="display text-3xl">{songs.length}</dd>
              </div>
              <div>
                <dt className="label">Plays</dt>
                <dd className="display text-3xl">{totalPlays.toLocaleString("es-MX")}</dd>
              </div>
              <div>
                <dt className="label">Retención</dt>
                <dd className="display text-3xl text-acid">{avgRetention}%</dd>
              </div>
            </dl>
          </div>
        </div>
      </section>

      <div className="shell py-8 sm:py-10">
        <ArtistExplorer entries={entries} />
      </div>
    </>
  );
}
