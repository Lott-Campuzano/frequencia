import { PlayerProvider } from "@/components/player-provider";
import { IpodPlayer } from "@/components/ipod-player";
import { UpcomingSongs } from "@/components/upcoming-songs";
import { HostList } from "@/components/host-list";
import { ListenerMessageForm } from "@/components/listener-message-form";
import { StationContextCard } from "@/components/station-context-card";
import { MobileDock } from "@/components/mobile-dock";
import { getLatestContext, listHosts, listSongs, listSponsors } from "@/lib/repo";
import { activeSponsor, buildQueue, publicBlock, resolveBlock } from "@/lib/radio";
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
  const items = buildQueue(songs, block.host.id, 3, Date.now(), block.host.genre_focus);
  const sponsor = activeSponsor(sponsors, block);

  const publicHosts = hosts.map(
    ({ id, name, genre_focus, catchphrase, block_hours, photo_url }) => ({
      id,
      name,
      genre_focus,
      catchphrase,
      block_hours,
      photo_url: photo_url ?? null,
    }),
  );

  const initial = {
    items,
    block: publicBlock(block),
    hosts: publicHosts,
    context,
    sponsor,
    mode: dataMode(),
  };

  return (
    <PlayerProvider initial={initial}>
      <div className="shell space-y-6 py-5 sm:py-7">
        {/* 1. Reproductor estilo iPod justo debajo de la navbar */}
        <IpodPlayer />

        {/* 2. Izquierda: canciones siguientes para elegir · Derecha: lista de locutores */}
        <div className="grid items-start gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <UpcomingSongs />
          </div>
          <div className="lg:col-span-5">
            <HostList fallbackHosts={publicHosts} />
          </div>
        </div>

        {/* 3. Buzón de dedicatorias y datos locales del bloque */}
        <div className="grid items-start gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <ListenerMessageForm />
          </div>
          <div className="lg:col-span-5">
            <StationContextCard />
          </div>
        </div>
      </div>

      <MobileDock />
      <div className="h-16 lg:hidden" aria-hidden="true" />
    </PlayerProvider>
  );
}
