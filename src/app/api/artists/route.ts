import { bad, clientIp, json, tooMany } from "@/lib/api";
import { RATE_LIMIT_POLICIES, rateLimit } from "@/lib/rate-limit";
import { listArtists } from "@/lib/repo";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const limit = rateLimit(
    `pub:artists:${clientIp(request)}`,
    RATE_LIMIT_POLICIES.publicRead.limit,
    RATE_LIMIT_POLICIES.publicRead.windowMs,
  );
  if (!limit.ok) return tooMany(limit.retryAfter);

  try {
    const artists = await listArtists(true);
    return json({ artists });
  } catch {
    return bad("No se pudieron cargar los artistas.", 500);
  }
}
