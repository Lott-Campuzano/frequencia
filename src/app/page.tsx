import Link from "next/link";
import { PlayerProvider } from "@/components/player-provider";
import { OnAirCard } from "@/components/on-air-card";
import { NowPlaying } from "@/components/now-playing";
import { QueuePanel } from "@/components/queue-panel";
import { MobileDock } from "@/components/mobile-dock";
import { Ticker } from "@/components/ticker";
import { HostPicker } from "@/components/host-picker";
import { MixtapePanel } from "@/components/mixtape-panel";
import { ListenerMessageForm } from "@/components/listener-message-form";
import { ArrowUpRight } from "@/components/icons";
import { getLatestContext, listArtistStats, listHosts, listSongs, listSponsors } from "@/lib/repo";
import {
  activeSponsor,
  buildQueue,
  mexicoClock,
  mexicoDate,
  mixtapeForHost,
  publicBlock,
  resolveBlock,
} from "@/lib/radio";
import { dataMode } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [hosts, songs, context, sponsors] = await Promise.all([
    listHosts(),
    listSongs(true),
    getLatestContext(),
    listSponsors(),
  ]);

  const block = resolveBlock(hosts);
  const items = buildQueue(songs, block.host.id, 3);
  const sponsor = activeSponsor(sponsors, block);
  const initial = {
    items,
    block: publicBlock(block),
    hosts: hosts.map(({ id, name, genre_focus, catchphrase, block_hours }) => ({
      id,
      name,
      genre_focus,
      catchphrase,
      block_hours,
    })),
    context,
    sponsor,
    mode: dataMode(),
  };

  const mixtapes = hosts.map((host) => ({
    host: {
      id: host.id,
      name: host.name,
      genre_focus: host.genre_focus,
      catchphrase: host.catchphrase,
      block_hours: host.block_hours,
    },
    songs: mixtapeForHost(songs, host, 3),
  }));
  const currentMixtape = mixtapes.find((entry) => entry.host.id === block.host.id) ?? mixtapes[0];

  const ticker = [
    `Al aire: ${block.host.name} · ${block.label}`,
    currentMixtape?.songs.length
      ? `${block.host.name} trae: ${currentMixtape.songs.map((song) => song.title).join(" · ")}`
      : "Mixtape en preparación",
    context?.weather_temp != null ? `${context.weather_temp}°C en ${context.city_focus}` : "",
    context?.local_news ?? "",
    sponsor ? `Bloque presentado por ${sponsor.name}` : "",
  ].filter(Boolean);

  return (
    <PlayerProvider initial={initial}>
      <section className="border-b border-line">
        <div className="shell py-6 sm:py-9">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3">
            <div className="flex items-center gap-3">
              <span className="pill border-live/60 text-live">
                <span className="live-dot" aria-hidden="true" />
                En vivo
              </span>
              <span className="meta">San José Tenería · Edomex</span>
            </div>
            <span className="meta">
              {mexicoDate()} · {mexicoClock()} MX
            </span>
          </div>

          <div className="mt-6 grid gap-5 lg:grid-cols-12 lg:gap-6">
            <div className="flex flex-col lg:col-span-5">
              <h1 className="display text-[clamp(3.8rem,9vw,7.6rem)] leading-[0.74]">
                LA
                <br />
                <span className="text-signal">FREQUENCIA</span>
              </h1>
              <p className="mt-5 max-w-md text-sm leading-relaxed text-muted">
                Cuatro locutores sintéticos y su propio mixtape. La Frequencia existe
                para exponer la escena musical local: la música corre todo el día y la
                voz entra cada tres canciones.
              </p>

              {dataMode() === "local" ? (
                <p className="mt-3 font-mono text-[10px] uppercase tracking-[0.14em] text-signal">
                  Modo demo · catálogo ficticio
                </p>
              ) : null}

              <dl className="mt-7 grid grid-cols-3 gap-4 border-t border-line pt-4">
                <div>
                  <dt className="meta">Locutores</dt>
                  <dd className="display mt-1.5 text-4xl leading-none">{hosts.length}</dd>
                </div>
                <div>
                  <dt className="meta">Rolas</dt>
                  <dd className="display mt-1.5 text-4xl leading-none">{songs.length}</dd>
                </div>
                <div>
                  <dt className="meta">Voz cada</dt>
                  <dd className="display mt-1.5 text-4xl leading-none text-acid">3</dd>
                </div>
              </dl>

              <Link
                href="/artistas"
                className="rail-link mt-6 border-t border-line pt-3"
              >
                Directorio de artistas <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="lg:col-span-7">
              <NowPlaying />
            </div>
          </div>

          <div className="mt-5 grid gap-3 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <OnAirCard />
            </div>

            <div className="lg:col-span-7">
              <MixtapePanel entries={mixtapes} />
            </div>
          </div>
        </div>
      </section>

      <Ticker items={ticker} live />

      <div className="shell">
        <section className="py-10 sm:py-14" aria-labelledby="locutores">
          <div className="flex flex-col gap-3 border-b border-line pb-4 sm:flex-row sm:items-end sm:justify-between">
            <h2 id="locutores" className="display text-[clamp(2.8rem,6vw,5rem)] leading-[0.82]">
              Locutores<span className="text-signal">.</span>
            </h2>
            <p className="max-w-sm text-sm leading-relaxed text-muted">
              Cada turno tiene su propia selección. La voz cambia con la hora; el
              mixtape también.
            </p>
          </div>

          <div className="mt-4">
            <HostPicker entries={mixtapes} />
          </div>
        </section>

        <section
          className="border-t border-line py-8 sm:py-10"
          aria-labelledby="dedicatorias"
        >
          <div className="flex flex-col gap-3 border-b border-line pb-4 sm:flex-row sm:items-end sm:justify-between">
            <h2
              id="dedicatorias"
              className="display text-[clamp(2.8rem,6vw,5rem)] leading-[0.82]"
            >
              Dedicatorias<span className="text-signal">.</span>
            </h2>
            <p className="max-w-sm text-sm leading-relaxed text-muted">
              La cabina también es de quien escucha. Manda una dedicatoria y los
              locutores la pueden leer entre canción y canción.
            </p>
          </div>

          <div className="mt-4 grid gap-3 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <ListenerMessageForm />
            </div>
            <div className="flex flex-col justify-between border border-line bg-surface p-5 lg:col-span-7">
              <div>
                <p className="meta">Cómo funciona</p>
                <ol className="mt-3 space-y-3">
                  {[
                    "Mandas el mensaje y se guarda en la cabina.",
                    "La cabina lo revisa: nada de doxxear, insultar o spamear.",
                    "Si pasa, un locutor lo lee en el siguiente corte de voz.",
                  ].map((step, index) => (
                    <li key={step} className="flex gap-3">
                      <span className="font-mono text-[10px] leading-5 text-signal">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <span className="text-sm leading-relaxed text-paper/80">{step}</span>
                    </li>
                  ))}
                </ol>
              </div>
              <p className="mt-5 border-t border-line pt-3 text-xs leading-relaxed text-muted">
                Las dedicatorias son públicas cuando salen al aire. No compartas
                datos personales que no quieras que se escuchen en la estación.
              </p>
            </div>
          </div>
        </section>

        <section className="border-t border-line py-8 sm:py-10" aria-labelledby="adentro">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <h2 id="adentro" className="display text-[clamp(2.2rem,5vw,3.6rem)] leading-[0.84]">
              Adentro<span className="text-signal">.</span>
            </h2>
            <p className="max-w-md text-sm leading-relaxed text-muted">
              La historia de la estación, la convocatoria para artistas y los espacios
              para negocios locales. Todo el proyecto es de código abierto.
            </p>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Link
              href="/historia"
              className="group flex min-h-28 flex-col justify-between border border-line bg-surface p-4 transition-colors hover:border-signal"
            >
              <span className="meta">Origen y locutores</span>
              <span className="display text-3xl leading-none">Historia</span>
              <ArrowUpRight className="h-4 w-4 self-end text-muted transition-colors group-hover:text-signal" />
            </Link>
            <Link
              href="/participa"
              className="group flex min-h-28 flex-col justify-between border border-line bg-surface p-4 transition-colors hover:border-signal"
            >
              <span className="meta">Convocatoria</span>
              <span className="display text-3xl leading-none">Manda tu música</span>
              <ArrowUpRight className="h-4 w-4 self-end text-muted transition-colors group-hover:text-signal" />
            </Link>
            <Link
              href="/patrocinios"
              className="group flex min-h-28 flex-col justify-between border border-line bg-surface p-4 transition-colors hover:border-signal"
            >
              <span className="meta">Negocios locales</span>
              <span className="display text-3xl leading-none">Patrocina</span>
              <ArrowUpRight className="h-4 w-4 self-end text-muted transition-colors group-hover:text-signal" />
            </Link>
            <Link
              href="/legal"
              className="group flex min-h-28 flex-col justify-between border border-line bg-surface p-4 transition-colors hover:border-signal"
            >
              <span className="meta">Reglas y datos</span>
              <span className="display text-3xl leading-none">Legal</span>
              <ArrowUpRight className="h-4 w-4 self-end text-muted transition-colors group-hover:text-signal" />
            </Link>
          </div>
        </section>

        <section className="pb-14" aria-label="Programación y contexto">
          <QueuePanel />
        </section>
      </div>

      <MobileDock />
      <div className="h-20 lg:hidden" aria-hidden="true" />
    </PlayerProvider>
  );
}
