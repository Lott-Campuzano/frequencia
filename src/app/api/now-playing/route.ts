import { bad, clientIp, json, tooMany } from "@/lib/api";
import { activeSponsor, publicBlock, resolveBlock } from "@/lib/radio";
import { RATE_LIMIT_POLICIES, rateLimit } from "@/lib/rate-limit";
import { getEmergencyState, getLatestContext, listLocutores, listSongs, listSponsors } from "@/lib/repo";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const limit = rateLimit(
    `pub:now:${clientIp(request)}`,
    RATE_LIMIT_POLICIES.publicRead.limit,
    RATE_LIMIT_POLICIES.publicRead.windowMs,
  );
  if (!limit.ok) return tooMany(limit.retryAfter);

  try {
    const [locutores, songs, context, sponsors, emergency] = await Promise.all([
      listLocutores(false),
      listSongs(true),
      getLatestContext(),
      listSponsors(),
      getEmergencyState(),
    ]);
    if (!locutores.length) return bad("No hay locutores activos.", 503);
    const block = resolveBlock(locutores);
    return json({
      block: publicBlock(block),
      song: songs[0] ?? null,
      context,
      sponsor: activeSponsor(sponsors, block),
      emergency: {
        maintenance_mode: emergency.maintenance_mode,
        emergency_banner: emergency.emergency_banner,
      },
    });
  } catch {
    return bad("No se pudo consultar el bloque actual.", 500);
  }
}
