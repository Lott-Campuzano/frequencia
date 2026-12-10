import Link from "next/link";
import { PlayerProvider } from "@/components/player-provider";
import { OnAirCard } from "@/components/on-air-card";
import { NowPlaying } from "@/components/now-playing";
import { QueuePanel } from "@/components/queue-panel";
import { MobileDock } from "@/components/mobile-dock";
import { Ticker } from "@/components/ticker";
import { ArtistCard } from "@/components/artist-card";
import { ArrowUpRight } from "@/components/icons";
import { getLatestContext, listArtistStats, listHosts, listSongs, listSponsors } from "@/lib/repo";
import { activeSponsor, buildQueue, mexicoClock, mexicoDate, resolveBlock } from "@/lib/radio";
import { dataMode } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [hosts, songs, context, sponsors, stats] = await Promise.all([
    listHosts(),
    listSongs(true),
    getLatestContext(),
    listSponsors(),
    listArtistStats(),
  ]);

  const block = resolveBlock(hosts);
  const items = buildQueue(songs, block.host.id, 3);
  const sponsor = activeSponsor(sponsors, block);
  const initial = { items, block, context, sponsor, mode: dataMode() };

  const ranked = [...songs]
    .filter((s) => s.artist)
    .sort((a, b) => (b.plays_count ?? 0) - (a.plays_count ?? 0))
    .filter((song, index, array) => array.findIndex((s) => s.artist_id === song.artist_id) === index)
    .slice(0, 6)
    .map((song) => {
      const artist = song.artist!;
      const stat = stats.find((s) => s.artist === artist.name);
      const count = songs.filter((s) => s.artist_id === artist.id).length;
      return {
        artist,
        plays: stat?.plays ?? 0,
        retention: stat?.retention_percent ?? 0,
        songs: count,
      };
    });

  const ticker = [
    `Al aire: ${block.host.name} · ${block.label}`,
    context?.weather_temp != null
      ? `${context.weather_temp}°C en ${context.city_focus}`
      : "Contexto local pendiente",
    context?.local_news ?? "Sin noticias verificadas por ahora",
    "3 canciones · 1 intervención de voz",
    sponsor ? `Bloque presentado por ${sponsor.name}` : "Patrocinios abiertos",
  ];

  return (
    <PlayerProvider initial={initial}>
      <section className="border-b border-line">
        <div className="shell py-5 sm:py-7">
          <div className="flex flex-col gap-4 border-b border-line pb-5 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-3">
                <span className="pill border-live/60 text-live">
                  <span className="live-dot" aria-hidden="true" />
                  En vivo
                </span>
                <span className="label">{mexicoDate()} · {mexicoClock()} CDMX</span>
              </div>
              <h1 className="display mt-3 text-[clamp(2.8rem,7vw,5.4rem)] leading-[0.82]">
                La señal <span className="text-signal">de Neza</span>
              </h1>
            </div>
            <p className="max-w-sm text-pretty text-sm leading-relaxed text-muted">
              Música de artistas locales, cuatro hosts sintéticos que suenan humanos y una
              voz cada tres canciones. Todo automatizado. Nada de programas en vivo.
            </p>
          </div>

          <div className="mt-4 grid gap-3 lg:grid-cols-12">
            <div className="order-2 lg:order-1 lg:col-span-4">
              <OnAirCard />
            </div>
            <div className="order-1 lg:order-2 lg:col-span-5">
              <NowPlaying />
            </div>
            <div className="order-3 lg:col-span-3">
              <QueuePanel />
            </div>
          </div>
        </div>
      </section>

      <Ticker items={ticker} live />

      <div className="shell">
        <section id="como-suena" className="scroll-mt-24 py-12 sm:py-16">
          <div className="flex flex-col gap-3 border-b border-line pb-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="label">Cómo suena</p>
              <h2 className="display mt-2 text-[clamp(2.2rem,4vw,3.6rem)] leading-none">
                La música manda.<br />
                <span className="text-signal">La voz solo entra.</span>
              </h2>
            </div>
            <p className="max-w-sm text-sm leading-relaxed text-muted">
              No es una radio de locutores. Es una radio musical con cuatro personas
              sintéticas que aparecen cuando la canción lo pide.
            </p>
          </div>

          <div className="mt-6 grid gap-3 md:grid-cols-3">
            {[
              {
                n: "01",
                title: "Tres canciones",
                body: "La programación corre por bloques de tres rolas de artistas locales. Sin cortes comerciales largos, sin relleno.",
              },
              {
                n: "02",
                title: "Una intervención",
                body: "Después del tercer tema entra un host: 20 a 25 segundos con clima, noticia o un dato real del artista. Nunca inventa.",
              },
              {
                n: "03",
                title: "Otro bloque",
                body: "La señal sigue. La voz cambia según la hora: Sari, Bry, Jai o Xander. Cada uno con una voz fija y su propio desmadre.",
              },
            ].map((item) => (
              <article key={item.n} className="border border-line bg-surface p-5">
                <p className="font-mono text-[10px] tracking-[0.2em] text-signal">{item.n}</p>
                <h3 className="display mt-3 text-2xl leading-none">{item.title}</h3>
                <p className="mt-3 text-sm leading-relaxed text-muted">{item.body}</p>
              </article>
            ))}
          </div>

          <div className="mt-3 grid gap-3 md:grid-cols-4">
            {hosts.map((host) => (
              <div key={host.id} className="border border-line p-4">
                <div className="flex items-center justify-between">
                  <p className="display text-2xl leading-none">{host.name}</p>
                  <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-muted">
                    {host.block_hours}
                  </span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-muted">{host.genre_focus}</p>
                <p className="mt-3 border-t border-line pt-2 font-mono text-[10px] uppercase tracking-[0.1em] text-acid">
                  “{host.catchphrase}”
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="py-12 sm:py-16" aria-labelledby="escena">
          <div className="flex flex-col gap-3 border-b border-line pb-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="label">La escena</p>
              <h2 id="escena" className="display mt-2 text-[clamp(2.2rem,4vw,3.6rem)] leading-none">
                Suenan en la 140.1
              </h2>
            </div>
            <Link
              href="/artistas"
              className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.16em] text-muted transition-colors hover:text-paper"
            >
              Ver todos los artistas <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {ranked.map((entry) => (
              <ArtistCard
                key={entry.artist.id}
                artist={entry.artist}
                plays={entry.plays}
                retention={entry.retention}
                songs={entry.songs}
              />
            ))}
          </div>
          {ranked.length === 0 ? (
            <p className="mt-6 border border-line p-6 text-sm text-muted">
              Todavía no hay artistas cargados. Entra a{" "}
              <Link className="text-acid underline" href="/admin">/admin</Link> para subir el primero.
            </p>
          ) : null}
        </section>

        <section id="patrocinios" className="scroll-mt-24 pb-16">
          <div className="grid gap-3 border border-line bg-surface p-5 sm:p-8 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <p className="label">Monetización honesta</p>
              <h2 className="display mt-3 text-[clamp(2rem,4vw,3.4rem)] leading-none">
                Patrocina un bloque.<br />
                <span className="text-acid">No compres plays.</span>
              </h2>
              <p className="mt-4 max-w-xl text-sm leading-relaxed text-muted">
                Cada bloque tiene un negocio local que lo presenta. El host lo menciona
                una vez, de forma natural, dentro de su guion generado. Los artistas no
                pagan por sonar: reciben reporte de plays, oyentes promedio y retención.
              </p>
            </div>
            <div className="flex flex-col justify-between gap-4 border-t border-line pt-5 lg:col-span-5 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
              <div>
                <p className="label">Espacios disponibles</p>
                <ul className="mt-3 space-y-2 font-mono text-[11px] uppercase tracking-[0.12em]">
                  <li className="flex justify-between border-b border-line pb-2">
                    <span>Mañana</span>
                    <span className="text-muted">08:00–12:00</span>
                  </li>
                  <li className="flex justify-between border-b border-line pb-2">
                    <span>Tarde</span>
                    <span className="text-muted">12:00–16:00</span>
                  </li>
                  <li className="flex justify-between border-b border-line pb-2">
                    <span>Atardecer</span>
                    <span className="text-muted">16:00–20:00</span>
                  </li>
                  <li className="flex justify-between">
                    <span>Noche</span>
                    <span className="text-muted">20:00–08:00</span>
                  </li>
                </ul>
              </div>
              <Link href="/admin" className="btn btn-acid w-full">
                Administrar patrocinios
              </Link>
            </div>
          </div>
        </section>
      </div>

      <MobileDock />
      <div className="h-20 lg:hidden" aria-hidden="true" />
    </PlayerProvider>
  );
}
