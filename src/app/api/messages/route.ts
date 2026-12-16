import { bad, clientIp, json, readJson, tooMany } from "@/lib/api";
import { sameOrigin } from "@/lib/auth";
import { moderateContent } from "@/lib/moderation";
import { RATE_LIMIT_POLICIES, rateLimit } from "@/lib/rate-limit";
import { createMessage, getEmergencyState, listModerationTerms } from "@/lib/repo";
import { messageSchema, zodMessage } from "@/lib/schemas";

export const dynamic = "force-dynamic";

/**
 * Buzón de dedicatorias de oyentes (v3.0.0).
 * - Sanitización anti-XSS + honeypot + CSRF sameOrigin + rate limit por IP.
 * - Pasa obligatoriamente por el bot de moderación antes de guardarse.
 */
export async function POST(request: Request) {
  if (!sameOrigin(request)) return bad("Origen no permitido.", 403);

  const ip = clientIp(request);
  const limit = rateLimit(
    `message:${ip}`,
    RATE_LIMIT_POLICIES.messages.limit,
    RATE_LIMIT_POLICIES.messages.windowMs,
  );
  if (!limit.ok) return tooMany(limit.retryAfter);

  const emergency = await getEmergencyState();
  if (emergency.maintenance_mode || !emergency.dedications_enabled) {
    return bad("El buzón de dedicatorias está pausado temporalmente por mantenimiento.", 503);
  }

  let body: unknown;
  try {
    body = await readJson(request);
  } catch {
    return bad("JSON inválido.");
  }

  const parsed = messageSchema.safeParse(body);
  if (!parsed.success) return bad(zodMessage(parsed.error));

  const { website, ...data } = parsed.data;
  if (website) return json({ ok: true });

  const terms = await listModerationTerms(true).catch(() => []);
  const moderation = await moderateContent({
    scope: "dedication",
    text: data.message,
    author: data.name,
    ip,
    localTerms: terms,
  });

  if (!moderation.allowed) {
    return bad(
      moderation.message ??
        "Tu mensaje no pudo publicarse porque infringe las normas comunitarias de La Freqüencia.",
      422,
    );
  }

  try {
    await createMessage({ ...data, ip });
    return json({ ok: true }, 201);
  } catch {
    return bad("No se pudo guardar el mensaje. Intenta de nuevo en un momento.", 500);
  }
}
