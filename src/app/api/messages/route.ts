import { bad, clientIp, json, readJson, tooMany } from "@/lib/api";
import { sameOrigin } from "@/lib/auth";
import { rateLimit } from "@/lib/rate-limit";
import { createMessage } from "@/lib/repo";
import { messageSchema, zodMessage } from "@/lib/schemas";

export const dynamic = "force-dynamic";

/**
 * Buzón de dedicatorias y mensajes de oyentes.
 * Se guarda para moderación; los locutores lo leen en el siguiente corte.
 */
export async function POST(request: Request) {
  if (!sameOrigin(request)) return bad("Origen no permitido.", 403);

  const ip = clientIp(request);
  const limit = rateLimit(`message:${ip}`, 5, 10 * 60 * 1000);
  if (!limit.ok) return tooMany(limit.retryAfter);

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

  try {
    await createMessage({ ...data, ip });
    return json({ ok: true }, 201);
  } catch (error) {
    console.error(
      "No se pudo guardar el mensaje:",
      error instanceof Error ? error.message : "error desconocido",
    );
    return bad("No se pudo guardar el mensaje. Intenta de nuevo en un momento.", 500);
  }
}
