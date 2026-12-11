import type { Metadata } from "next";
import { ArtistExplorer } from "@/components/artist-explorer";
import { listArtistStats, listArtists, listSongs } from "@/lib/repo";
import { dataMode } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Artistas",
  description: "Directorio de artistas locales que suenan en La Frequencia: plays, oyentes y retención.",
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
          <p className="meta">Directorio · {new Date().getFullYear()}</p>
          <h1 className="display mt-3 text-[clamp(3rem,9vw,7rem)] leading-[0.8]">
            La <span className="text-signal">escena</span>
          </h1>
          <div className="mt-5 flex flex-col gap-5 border-t border-line pt-5 lg:flex-row lg:items-end lg:justify-between">
            <p className="max-w-xl text-pretty text-sm leading-relaxed text-muted">
              Artistas independientes de San José Tenería, Tenancingo y la zona.
              Nadie paga por sonar: la señal se gana con rolas y con gente que se
              queda escuchando.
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
        {dataMode() === "local" ? (
          <div className="mb-5 border border-signal/60 bg-signal/5 p-3 text-xs leading-relaxed text-paper/80">
            <strong className="text-signal">Modo demostración.</strong> Los artistas y
            canciones de este directorio son ficticios y existen solo para probar la
            radio. Conecta Supabase y carga el catálogo real antes de publicar el sitio.
          </div>
        ) : null}
        <ArtistExplorer entries={entries} />
      </div>
    </>
  );
}
