import { bad, clientIp, json, readJson, tooMany } from "@/lib/api";
import { sameOrigin } from "@/lib/auth";
import { moderateContent } from "@/lib/moderation";
import { notifySubmission } from "@/lib/notify";
import { RATE_LIMIT_POLICIES, rateLimit } from "@/lib/rate-limit";
import { createSubmission, getEmergencyState, listModerationTerms } from "@/lib/repo";
import { submissionSchema, zodMessage } from "@/lib/schemas";

export const dynamic = "force-dynamic";

/**
 * Formularios públicos de artistas, patrocinios/negocios y convocatoria de talento.
 * - Incluye bot de moderación automática (especialmente estricto para anuncios de negocios).
 */
export async function POST(request: Request) {
  if (!sameOrigin(request)) return bad("Origen no permitido.", 403);

  const ip = clientIp(request);
  const limit = rateLimit(
    `submission:${ip}`,
    RATE_LIMIT_POLICIES.submissions.limit,
    RATE_LIMIT_POLICIES.submissions.windowMs,
  );
  if (!limit.ok) return tooMany(limit.retryAfter);

  const emergency = await getEmergencyState();
  if (emergency.maintenance_mode || !emergency.submissions_enabled) {
    return bad("El registro de solicitudes está pausado temporalmente por mantenimiento.", 503);
  }

  let body: unknown;
  try {
    body = await readJson(request);
  } catch {
    return bad("JSON inválido.");
  }

  const parsed = submissionSchema.safeParse(body);
  if (!parsed.success) return bad(zodMessage(parsed.error));

  const { website, ...data } = parsed.data;
  if (website) return json({ ok: true });

  const terms = await listModerationTerms(true).catch(() => []);
  const moderation = await moderateContent({
    scope: data.kind === "sponsor" ? "business" : "dedication",
    text: data.message,
    author: data.name,
    links: data.links,
    ip,
    localTerms: terms,
  });

  if (!moderation.allowed) {
    return bad(
      moderation.message ??
        "La solicitud no pudo enviarse porque incumple las políticas de contenido de La Freqüencia.",
      422,
    );
  }

  try {
    const submission = await createSubmission({ ...data, ip });
    await notifySubmission(submission);
    return json({ ok: true }, 201);
  } catch {
    return bad("No se pudo guardar la solicitud. Intenta de nuevo en un momento.", 500);
  }
}
