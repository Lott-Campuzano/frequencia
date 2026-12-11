import { bad, clientIp, json, readJson, tooMany } from "@/lib/api";
import { sameOrigin } from "@/lib/auth";
import { generateDialogue } from "@/lib/dialogue";
import { dialogueStatus } from "@/lib/locutors";
import { rateLimit } from "@/lib/rate-limit";
import { listHosts } from "@/lib/repo";
import { dialogueRequestSchema, zodMessage } from "@/lib/schemas";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * Diálogo entre locutores para el reproductor público.
 *
 * - Modo `rutina_libre`: la plática de 45–90 s entre bloques.
 * - Modo `interrupcion_cambio`: el clip corto cuando un oyente cambia de locutor.
 *
 * Generar voz cuesta dinero (OpenAI + ElevenLabs), así que el límite es bajo.
 */
export async function POST(request: Request) {
  if (!sameOrigin(request)) return bad("Origen no permitido.", 403);

  const limit = rateLimit(`dialogue:${clientIp(request)}`, 8, 60_000);
  if (!limit.ok) return tooMany(limit.retryAfter);

  let body: unknown;
  try {
    body = await readJson(request);
  } catch {
    return bad("JSON inválido.");
  }

  const parsed = dialogueRequestSchema.safeParse(body);
  if (!parsed.success) return bad(zodMessage(parsed.error));

  // En el reproductor público no gastamos OpenAI si luego no hay voz real:
  // el motor cae al segmento clásico. El panel sí puede probar el modo demo.
  const hosts = await listHosts();
  if (dialogueStatus(hosts).missing.length > 0) {
    return bad("El diálogo con voz no está configurado todavía.", 503);
  }

  try {
    const result = await generateDialogue(parsed.data);
    return json(result, 200, { "cache-control": "no-store" });
  } catch (error) {
    console.error(
      "No se pudo generar el diálogo:",
      error instanceof Error ? error.message : "error desconocido",
    );
    return bad(
      error instanceof Error ? error.message : "No se pudo generar el diálogo.",
      500,
    );
  }
}
