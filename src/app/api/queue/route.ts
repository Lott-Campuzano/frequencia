import { getActiveSessionStatus } from "@/lib/active-sessions";
import { bad, clientIp, json, tooMany } from "@/lib/api";
import {
  activeSponsor,
  buildQueue,
  publicBlock,
  resolveBlock,
  resolveBlockForLocutor,
  SONGS_PER_INTERVENTION,
  toLocutorSummary,
} from "@/lib/radio";
import { RATE_LIMIT_POLICIES, rateLimit } from "@/lib/rate-limit";
import { getEmergencyState, getLatestContext, listLocutores, listSongs, listSponsors } from "@/lib/repo";
import { dataMode } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const limit = rateLimit(
    `pub:queue:${clientIp(request)}`,
    RATE_LIMIT_POLICIES.publicRead.limit,
    RATE_LIMIT_POLICIES.publicRead.windowMs,
  );
  if (!limit.ok) return tooMany(limit.retryAfter);

  try {
    const url = new URL(request.url);
    const requestedLocutor = (url.searchParams.get("locutor") ?? "").trim();
    const mixParam = Number(url.searchParams.get("mix") ?? "");
    const seed = Number.isFinite(mixParam) && mixParam > 0 ? mixParam : Date.now();

    const [locutores, songs, context, sponsors, emergency, sessionStatus] = await Promise.all([
      listLocutores(false),
      listSongs(true),
      getLatestContext(),
      listSponsors(),
      getEmergencyState(),
      getActiveSessionStatus(),
    ]);

    if (!locutores.length) return bad("No hay locutores activos disponibles.", 503);

    const block = requestedLocutor
      ? resolveBlockForLocutor(locutores, requestedLocutor)
      : resolveBlock(locutores);
    const items = buildQueue(
      songs,
      block.locutor.id,
      SONGS_PER_INTERVENTION,
      seed,
      block.locutor.genre_focus,
    );

    return json({
      items,
      block: publicBlock(block),
      locutores: locutores.map(toLocutorSummary),
      context,
      sponsor: activeSponsor(sponsors, block),
      emergency: {
        maintenance_mode: emergency.maintenance_mode,
        emergency_banner: emergency.emergency_banner,
        dedications_enabled: emergency.dedications_enabled,
        submissions_enabled: emergency.submissions_enabled,
      },
      songsPerIntervention: SONGS_PER_INTERVENTION,
      sessionStatus,
      mode: dataMode(),
    });
  } catch {
    return bad("No se pudo cargar la programación.", 500);
  }
}
