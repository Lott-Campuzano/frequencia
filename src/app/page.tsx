import type { Metadata } from "next";
import { IpodPlayer } from "@/components/ipod-player";
import { ListenerMessageForm } from "@/components/listener-message-form";
import { LocutorList } from "@/components/locutor-list";
import { MobileDock } from "@/components/mobile-dock";
import { PlayerProvider } from "@/components/player-provider";
import { StationContextCard } from "@/components/station-context-card";
import { UpcomingSongs } from "@/components/upcoming-songs";
import { activeSponsor, buildQueue, publicBlock, resolveBlock, toLocutorSummary } from "@/lib/radio";
import {
  getEmergencyState,
  getLatestContext,
  listLocutores,
  listSongs,
  listSponsors,
} from "@/lib/repo";
import { dataMode } from "@/lib/supabase";

export const metadata: Metadata = {
  verification: {
    google: "JuuGQDVxtVb1dcJTKWPb3dhLxwYgau8G5M1n8tK5YeE",
  },
};

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [locutores, songs, context, sponsors, emergency] = await Promise.all([
    listLocutores(false),
    listSongs(true),
    getLatestContext(),
    listSponsors(),
    getEmergencyState(),
  ]);

  const block = resolveBlock(locutores);
  const items = buildQueue(
    songs,
    block.locutor.id,
    3,
    Date.now(),
    block.locutor.genre_focus,
  );
  const sponsor = activeSponsor(sponsors, block);
  const publicLocutores = locutores.map(toLocutorSummary);

  const initial = {
    items,
    block: publicBlock(block),
    locutores: publicLocutores,
    context,
    sponsor,
    emergency: {
      maintenance_mode: emergency.maintenance_mode,
      emergency_banner: emergency.emergency_banner,
      dedications_enabled: emergency.dedications_enabled,
      submissions_enabled: emergency.submissions_enabled,
    },
    mode: dataMode(),
  };

  return (
    <PlayerProvider initial={initial}>
      <div className="shell space-y-6 py-5 sm:py-7">
        {/* 1. Reproductor principal táctil */}
        <IpodPlayer />

        {/* 2. Izquierda: canciones siguientes · Derecha: lista de locutores */}
        <div className="grid items-start gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <UpcomingSongs />
          </div>
          <div className="lg:col-span-5">
            <LocutorList fallbackLocutores={publicLocutores} />
          </div>
        </div>

        {/* 3. Buzón de dedicatorias y contexto local del bloque */}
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
