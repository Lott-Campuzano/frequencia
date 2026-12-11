import { bad, clientIp, json, readJson, tooMany } from "@/lib/api";
import { sameOrigin } from "@/lib/auth";
import { rateLimit } from "@/lib/rate-limit";
import { incrementPlays, touchSession } from "@/lib/repo";
import { heartbeatSchema, zodMessage } from "@/lib/schemas";

export const dynamic = "force-dynamic";

const playMarks = new Map<string, number>();

export async function POST(request: Request) {
  if (!sameOrigin(request)) return bad("Origen no permitido.", 403);

  const ipLimit = rateLimit(`heartbeat:ip:${clientIp(request)}`, 240, 60_000);
  if (!ipLimit.ok) return tooMany(ipLimit.retryAfter);

  let body: unknown;
  try {
    body = await readJson(request);
  } catch {
    return bad("JSON inválido.");
  }

  const parsed = heartbeatSchema.safeParse(body);
  if (!parsed.success) return bad(zodMessage(parsed.error));
  const data = parsed.data;

  const sessionLimit = rateLimit(`heartbeat:session:${data.sessionId}`, 12, 60_000);
  if (!sessionLimit.ok) return tooMany(sessionLimit.retryAfter);

  try {
    await touchSession({
      session_id: data.sessionId,
      last_heartbeat: new Date().toISOString(),
      state: data.state ?? "playing",
      city: data.city ?? null,
      current_block: data.currentBlock ?? null,
      current_artist: data.currentArtist ?? null,
    });

    if (data.event === "song_start" && data.songId) {
      const key = `${data.sessionId}:${data.songId}`;
      const now = Date.now();
      const last = playMarks.get(key) ?? 0;
      if (now - last > 1000 * 60 * 3) {
        playMarks.set(key, now);
        if (playMarks.size > 2000) playMarks.clear();
        await incrementPlays(data.songId);
      }
    }

    return json({ ok: true });
  } catch (error) {
    return bad(error instanceof Error ? error.message : "No se pudo registrar.", 500);
  }
}
