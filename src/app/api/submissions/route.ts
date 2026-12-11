import { bad, clientIp, json, readJson, tooMany } from "@/lib/api";
import { sameOrigin } from "@/lib/auth";
import { notifySubmission } from "@/lib/notify";
import { rateLimit } from "@/lib/rate-limit";
import { createSubmission } from "@/lib/repo";
import { submissionSchema, zodMessage } from "@/lib/schemas";

export const dynamic = "force-dynamic";

/**
 * Formularios públicos de artistas y patrocinios.
 *
 * - Solo acepta POST del mismo origen.
 * - Limita a 5 envíos cada 15 minutos por IP.
 * - Guarda siempre en la base; el correo (Resend) es best-effort.
 * - Incluye un honeypot (`website`) que los bots suelen rellenar.
 */
export async function POST(request: Request) {
  if (!sameOrigin(request)) return bad("Origen no permitido.", 403);

  const ip = clientIp(request);
  const limit = rateLimit(`submission:${ip}`, 5, 15 * 60 * 1000);
  if (!limit.ok) return tooMany(limit.retryAfter);

  let body: unknown;
  try {
    body = await readJson(request);
  } catch {
    return bad("JSON inválido.");
  }

  const parsed = submissionSchema.safeParse(body);
  if (!parsed.success) return bad(zodMessage(parsed.error));

  const { website, ...data } = parsed.data;
  // Honeypot lleno: respondemos como si todo hubiera salido bien y no guardamos.
  if (website) return json({ ok: true });

  try {
    const submission = await createSubmission({ ...data, ip });
    await notifySubmission(submission);
    return json({ ok: true }, 201);
  } catch (error) {
    console.error(
      "No se pudo guardar la solicitud:",
      error instanceof Error ? error.message : "error desconocido",
    );
    return bad("No se pudo guardar la solicitud. Intenta de nuevo en un momento.", 500);
  }
}
