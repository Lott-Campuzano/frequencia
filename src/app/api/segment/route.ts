/**
 * Generación de un corte individual de voz (`POST /api/segment`).
 *
 * Por qué tiene `maxDuration = 60`:
 * - En Vercel el límite por defecto de una función suele ser 10 s; encadenar OpenAI,
 *   ElevenLabs (con posible reintento ante 429) y subida a Supabase Storage necesita
 *   margen para no cortar el audio a la mitad.
 *
 * Cuándo se llama:
 * - Como respaldo cuando `/api/dialogue` no está disponible o solo se requiere un host.
 * - Devuelve HTTP `409` (`MISSING_BIO`) si el artista no tiene `bio_short`, para que
 *   el reproductor salte la voz en vez de inventar datos.
 */
import { bad, clientIp, json, readJson, tooMany } from "@/lib/api";
import { sameOrigin } from "@/lib/auth";
import { rateLimit } from "@/lib/rate-limit";
import { generateSegment, MissingBioError } from "@/lib/segment";
import { segmentSchema, zodMessage } from "@/lib/schemas";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(request: Request) {
  if (!sameOrigin(request)) return bad("Origen no permitido.", 403);

  // Generar voz cuesta dinero (OpenAI + ElevenLabs): límite por IP.
  const limit = rateLimit(`segment:${clientIp(request)}`, 10, 60_000);
  if (!limit.ok) return tooMany(limit.retryAfter);

  let body: unknown;
  try {
    body = await readJson(request);
  } catch {
    return bad("JSON inválido.");
  }

  const parsed = segmentSchema.safeParse(body);
  if (!parsed.success) return bad(zodMessage(parsed.error));

  try {
    const segment = await generateSegment(parsed.data);
    return json(segment);
  } catch (error) {
    if (error instanceof MissingBioError) {
      return json(
        { error: error.message, code: "MISSING_BIO", artist: error.artistName },
        409,
      );
    }
    const message = error instanceof Error ? error.message : "No se pudo generar el segmento.";
    return bad(message, 500);
  }
}
