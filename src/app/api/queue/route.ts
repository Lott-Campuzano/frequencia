import { json } from "@/lib/api";
import { getLatestContext, listHosts, listSongs, listSponsors } from "@/lib/repo";
import { activeSponsor, buildQueue, mexicoClock, resolveBlock } from "@/lib/radio";
import { dataMode } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const [hosts, songs, context, sponsors] = await Promise.all([
    listHosts(),
    listSongs(true),
    getLatestContext(),
    listSponsors(),
  ]);

  const url = new URL(request.url);
  const requested = url.searchParams.get("host");
  const baseBlock = resolveBlock(hosts);
  const block =
    requested && hosts.some((h) => h.id === requested)
      ? { ...baseBlock, host: hosts.find((h) => h.id === requested)! }
      : baseBlock;

  // La cola cambia cada 10 minutos para que dos oyentes no escuchen lo mismo.
  const seed = Math.floor(Date.now() / (1000 * 60 * 10));
  const items = buildQueue(songs, block.host.id, 3, seed);

  return json({
    station: "FREQUENCIA 140.1",
    clock: mexicoClock(),
    block,
    sponsor: activeSponsor(sponsors, block),
    context,
    items,
    mode: dataMode(),
    generatedAt: new Date().toISOString(),
  });
}
