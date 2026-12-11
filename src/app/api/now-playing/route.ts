import { clientIp, json, tooMany } from "@/lib/api";
import { rateLimit } from "@/lib/rate-limit";
import { getLatestContext, listHosts, listSongs, listSponsors } from "@/lib/repo";
import { activeSponsor, mexicoClock, mexicoDate, publicBlock, resolveBlock } from "@/lib/radio";
import { dataMode } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const limit = rateLimit(`now:${clientIp(request)}`, 120, 60_000);
  if (!limit.ok) return tooMany(limit.retryAfter);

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
    station: "La Frequencia",
    city: "San José Tenería",
    clock: mexicoClock(),
    date: mexicoDate(),
    block: publicBlock(block),
    nowPlaying: pick,
    sponsor: activeSponsor(sponsors, block),
    context,
    mode: dataMode(),
  });
}
