import { bad, clientIp, json, readJson, tooMany } from "@/lib/api";
import { sameOrigin } from "@/lib/auth";
import { RATE_LIMIT_POLICIES, rateLimit } from "@/lib/rate-limit";
import { incrementPlays, recordRewindEvent, touchSession } from "@/lib/repo";
import { hashIpForPrivacy } from "@/lib/sanitize";
import { heartbeatSchema, zodMessage } from "@/lib/schemas";

export const dynamic = "force-dynamic";

const playMarks = new Map<string, number>();

/**
 * Heartbeat de oyentes y alimentación anónima de métricas Rewind por IP (sin cuentas).
 */
export async function POST(request: Request) {
  if (!sameOrigin(request)) return bad("Origen no permitido.", 403);

  const ip = clientIp(request);
  const ipLimit = rateLimit(
    `heartbeat:ip:${ip}`,
    RATE_LIMIT_POLICIES.heartbeatIp.limit,
    RATE_LIMIT_POLICIES.heartbeatIp.windowMs,
  );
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

  const sessionLimit = rateLimit(
    `heartbeat:session:${data.sessionId}`,
    RATE_LIMIT_POLICIES.heartbeatSession.limit,
    RATE_LIMIT_POLICIES.heartbeatSession.windowMs,
  );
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

    // Registra métricas anónimas de Rewind asociadas únicamente al hash de la IP
    if (data.state === "playing" || data.event === "song_start" || data.event === "page_view") {
      const delta =
        data.durationDeltaSec !== undefined
          ? data.durationDeltaSec
          : data.event === "heartbeat"
            ? 15
            : 0;
      await recordRewindEvent({
        ip_hash: hashIpForPrivacy(ip),
        locutor_id: data.locutorId ?? null,
        locutor_name: data.locutorName ?? null,
        genre: data.genre ?? null,
        section: data.section ?? "radio",
        topic: data.topic ?? null,
        duration_sec: delta,
      }).catch(() => undefined);
    }

    return json({ ok: true });
  } catch {
    return bad("No se pudo registrar el pulso de escucha.", 500);
  }
}
