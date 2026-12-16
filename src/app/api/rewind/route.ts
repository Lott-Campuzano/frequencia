import { bad, clientIp, json, readJson, tooMany } from "@/lib/api";
import { sameOrigin } from "@/lib/auth";
import { RATE_LIMIT_POLICIES, rateLimit } from "@/lib/rate-limit";
import { getRewindSummaryByIpHash, recordRewindEvent } from "@/lib/repo";
import { hashIpForPrivacy, sanitizePlainText } from "@/lib/sanitize";

export const dynamic = "force-dynamic";

/**
 * Rewind de La Freqüencia (estilo Spotify Wrapped sin registro ni cuentas).
 *
 * Privacidad:
 * - Asocia las métricas únicamente a la huella HMAC-SHA256 de la dirección IP
 *   que el servidor ya recibe para control de tráfico, sin recolectar correos,
 *   nombres ni cuentas de usuario.
 */
export async function GET(request: Request) {
  const ip = clientIp(request);
  const limit = rateLimit(
    `pub:rewind:${ip}`,
    RATE_LIMIT_POLICIES.publicRead.limit,
    RATE_LIMIT_POLICIES.publicRead.windowMs,
  );
  if (!limit.ok) return tooMany(limit.retryAfter);

  try {
    const summary = await getRewindSummaryByIpHash(hashIpForPrivacy(ip));
    return json(summary);
  } catch {
    return bad("No se pudo calcular tu Rewind en este momento.", 500);
  }
}

export async function POST(request: Request) {
  if (!sameOrigin(request)) return bad("Origen no permitido.", 403);
  const ip = clientIp(request);
  const limit = rateLimit(`pub:rewind:write:${ip}`, 60, 60_000);
  if (!limit.ok) return tooMany(limit.retryAfter);

  let body: {
    locutorId?: string;
    locutorName?: string;
    genre?: string;
    section?: string;
    topic?: string;
    durationSec?: number;
  };
  try {
    body = await readJson(request);
  } catch {
    return bad("JSON inválido.");
  }

  await recordRewindEvent({
    ip_hash: hashIpForPrivacy(ip),
    locutor_id: body.locutorId ? sanitizePlainText(body.locutorId, 40) : null,
    locutor_name: body.locutorName ? sanitizePlainText(body.locutorName, 80) : null,
    genre: body.genre ? sanitizePlainText(body.genre, 80) : null,
    section: body.section ? sanitizePlainText(body.section, 60) : "radio",
    topic: body.topic ? sanitizePlainText(body.topic, 120) : null,
    duration_sec: Math.min(300, Math.max(0, Math.round(Number(body.durationSec) || 0))),
  }).catch(() => undefined);

  return json({ ok: true });
}
