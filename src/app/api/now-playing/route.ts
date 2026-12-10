import { json } from "@/lib/api";
import { getLatestContext, listHosts, listSongs, listSponsors } from "@/lib/repo";
import { activeSponsor, mexicoClock, mexicoDate, resolveBlock } from "@/lib/radio";
import { dataMode } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export async function GET() {
  const [hosts, songs, context, sponsors] = await Promise.all([
    listHosts(),
    listSongs(true),
    getLatestContext(),
    listSponsors(),
  ]);

  const block = resolveBlock(hosts);
  const playable = songs.filter((s) => s.artist && s.artist.is_active);
  const pick = playable.length
    ? playable[Math.floor(Date.now() / 1000 / 90) % playable.length]
    : null;

  return json({
    station: "FREQUENCIA 140.1",
    city: "Nezahualcóyotl",
    clock: mexicoClock(),
    date: mexicoDate(),
    block,
    nowPlaying: pick,
    sponsor: activeSponsor(sponsors, block),
    context,
    mode: dataMode(),
  });
}
