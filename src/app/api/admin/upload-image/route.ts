import { bad, clientIp, guardAdmin, json, tooMany } from "@/lib/api";
import { logAudit } from "@/lib/audit";
import { MAX_COVER_BYTES } from "@/lib/media-security";
import { RATE_LIMIT_POLICIES, rateLimitPersistent } from "@/lib/rate-limit";
import { getEmergencyState } from "@/lib/repo";
import { storeImageFile } from "@/lib/storage";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * Ingesta segura de portadas y fotos de locutores (Sección 3.3 – 3.4).
 * - Límite: **10 MB**, dimensiones máximas 5000x5000px, **1 archivo por minuto por IP**.
 * - Magic Bytes reales (JPG/PNG/WebP), bloqueo absoluto de SVG/GIF/BMP y re-encode a WebP 800/200 sin EXIF.
 */
export async function POST(request: Request) {
  const denied = await guardAdmin(request);
  if (denied) return denied;

  const emergency = await getEmergencyState();
  if (!emergency.ingest_enabled || emergency.maintenance_mode) {
    return bad("La ingesta multimedia está pausada temporalmente por protocolo de emergencia.", 503);
  }

  const ip = clientIp(request);
  const limit = await rateLimitPersistent(
    `ingest:media:${ip}`,
    RATE_LIMIT_POLICIES.mediaIngest.limit,
    RATE_LIMIT_POLICIES.mediaIngest.windowMs,
  );
  if (!limit.ok) return tooMany(limit.retryAfter);

  const declared = Number(request.headers.get("content-length") ?? 0);
  if (Number.isFinite(declared) && declared > MAX_COVER_BYTES + 1_000_000) {
    return bad("La imagen supera el límite máximo de 10 MB.", 413);
  }

  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.includes("multipart/form-data")) {
    return bad("Se esperaba multipart/form-data.");
  }

  const form = await request.formData();
  const file = form.get("file");
  const rawFolder = form.get("folder");
  const folder = rawFolder === "locutores" ? "locutores" : "covers";

  if (!(file instanceof File)) return bad("Falta la imagen.");
  if (file.size > MAX_COVER_BYTES) return bad("La imagen supera el límite máximo de 10 MB.", 413);

  const result = await storeImageFile(file, folder, ip);
  if ("error" in result) return bad(result.error, 422);

  await logAudit(
    request,
    "upload",
    folder === "locutores" ? "locutor_photo" : "song_cover",
    null,
    `${result.url} (${result.originalBytes}B -> ${result.servedBytes}B)`,
  );
  return json(result, 201);
}
