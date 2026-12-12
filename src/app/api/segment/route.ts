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
