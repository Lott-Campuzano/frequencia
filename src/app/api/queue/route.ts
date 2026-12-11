import { clientIp, json, tooMany } from "@/lib/api";
import { rateLimit } from "@/lib/rate-limit";
import { getLatestContext, listHosts, listSongs, listSponsors } from "@/lib/repo";
import {
  activeSponsor,
  buildQueue,
  isHostId,
  mexicoClock,
  publicBlock,
  resolveBlock,
  resolveBlockForHost,
} from "@/lib/radio";
import { dataMode } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const limit = rateLimit(`queue:${clientIp(request)}`, 120, 60_000);
  if (!limit.ok) return tooMany(limit.retryAfter);

  const [hosts, songs, context, sponsors] = await Promise.all([
    listHosts(),
    listSongs(true),
    getLatestContext(),
    listSponsors(),
  ]);

  const url = new URL(request.url);
  const requested = url.searchParams.get("host");
  const block =
    requested && isHostId(requested)
      ? resolveBlockForHost(hosts, requested)
      : resolveBlock(hosts);

  // La cola cambia cada 10 minutos para que dos oyentes no escuchen lo mismo.
  // `mix` permite forzar una selección nueva cuando el oyente cambia de locutor.
  const mixParam = Number(url.searchParams.get("mix") ?? "");
  const seed =
    Number.isFinite(mixParam) && mixParam > 0
      ? Math.floor(mixParam)
      : Math.floor(Date.now() / (1000 * 60 * 10));
  const items = buildQueue(songs, block.host.id, 3, seed, block.host.genre_focus);

  return json({
    station: "La Frequencia",
    clock: mexicoClock(),
    block: publicBlock(block),
    hosts: hosts.map(({ id, name, genre_focus, catchphrase, block_hours, photo_url }) => ({
      id,
      name,
      genre_focus,
      catchphrase,
      block_hours,
      photo_url: photo_url ?? null,
    })),
    sponsor: activeSponsor(sponsors, block),
    context,
    items,
    mode: dataMode(),
    generatedAt: new Date().toISOString(),
  });
}
