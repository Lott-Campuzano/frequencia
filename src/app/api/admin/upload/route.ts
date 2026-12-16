import { bad, clientIp, guardAdmin, json, tooMany } from "@/lib/api";
import { logAudit } from "@/lib/audit";
import { MAX_AUDIO_BYTES } from "@/lib/media-security";
import { RATE_LIMIT_POLICIES, rateLimitPersistent } from "@/lib/rate-limit";
import { getEmergencyState } from "@/lib/repo";
import { storeSongAudio } from "@/lib/storage";

export const dynamic = "force-dynamic";
export const maxDuration = 120;

/**
 * Ingesta segura de archivos de audio (Secciones 3.1 – 3.4).
 * - Límite de ingesta estricto: máximo **1 archivo por minuto por IP** (429).
 * - Límite de tamaño: **200 MB** (413).
 * - Magic Bytes reales (MP3/WAV/OGG/FLAC), rechazo de dobles extensiones, cuarentena
 *   y transcodificación automática a OPUS 128k/96k + HLS + waveform JSON.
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
  if (!limit.ok) {
    return tooMany(limit.retryAfter);
  }

  const declared = Number(request.headers.get("content-length") ?? 0);
  if (Number.isFinite(declared) && declared > MAX_AUDIO_BYTES + 2_000_000) {
    return bad("El archivo supera el límite máximo de 200 MB.", 413);
  }

  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.includes("multipart/form-data")) {
    return bad("Se esperaba multipart/form-data.");
  }

  const form = await request.formData();
  const file = form.get("file");
  if (!(file instanceof File)) return bad("Falta el archivo de audio.");
  if (file.size > MAX_AUDIO_BYTES) return bad("El archivo supera el límite máximo de 200 MB.", 413);

  const result = await storeSongAudio(file, ip);
  if ("error" in result) return bad(result.error, 422);

  await logAudit(
    request,
    "upload",
    "song_audio",
    null,
    `${result.url} (${result.originalBytes}B -> ${result.servedBytes}B)`,
  );
  return json(result, 201);
}
