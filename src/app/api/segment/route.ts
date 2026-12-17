import { registerActiveSession } from "@/lib/active-sessions";
import { bad, clientIp, json, readJson, tooMany } from "@/lib/api";
import { sameOrigin } from "@/lib/auth";
import { RATE_LIMIT_POLICIES, rateLimit } from "@/lib/rate-limit";
import { dialogueRequestSchema, segmentSchema, zodMessage } from "@/lib/schemas";
import { generateSegment } from "@/lib/segment";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(request: Request) {
  if (!sameOrigin(request)) return bad("Origen no permitido.", 403);

  const limit = rateLimit(
    `voice:segment:${clientIp(request)}`,
    RATE_LIMIT_POLICIES.voiceGeneration.limit,
    RATE_LIMIT_POLICIES.voiceGeneration.windowMs,
  );
  if (!limit.ok) return tooMany(limit.retryAfter);

  let body: unknown = {};
  try {
    body = await readJson(request);
  } catch {
    body = {};
  }

  const parsed = segmentSchema.safeParse(body);
  if (!parsed.success) return bad(zodMessage(parsed.error));

  try {
    if (parsed.data.sessionId) {
      await registerActiveSession({
        session_id: parsed.data.sessionId,
        city: "San José Tenería",
        state: "playing",
        current_block: null,
        current_artist: null,
        last_heartbeat: new Date().toISOString(),
      }).catch(() => undefined);
    }
    const result = await generateSegment({ ...parsed.data, bypassSessionCheck: false });
    return json(result);
  } catch {
    return bad("No se pudo generar el segmento en este momento.", 500);
  }
}

export type _KeepSchema = typeof dialogueRequestSchema;
