import { bad, clientIp, guardAdmin, json, tooMany } from "@/lib/api";
import { logAudit } from "@/lib/audit";
import { rateLimit } from "@/lib/rate-limit";
import { storeSongAudio } from "@/lib/storage";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const MAX_UPLOAD_BYTES = 40 * 1024 * 1024;

export async function POST(request: Request) {
  const denied = await guardAdmin(request);
  if (denied) return denied;

  const limit = rateLimit(`upload:${clientIp(request)}`, 12, 60 * 60 * 1000);
  if (!limit.ok) return tooMany(limit.retryAfter);

  const declared = Number(request.headers.get("content-length") ?? 0);
  if (Number.isFinite(declared) && declared > MAX_UPLOAD_BYTES + 1_000_000) {
    return bad("El archivo supera el límite de 40 MB.", 413);
  }

  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.includes("multipart/form-data")) {
    return bad("Se esperaba multipart/form-data.");
  }

  const form = await request.formData();
  const file = form.get("file");
  if (!(file instanceof File)) return bad("Falta el archivo de audio.");
  if (file.size > MAX_UPLOAD_BYTES) return bad("El archivo supera el límite de 40 MB.", 413);

  const result = await storeSongAudio(file);
  if ("error" in result) return bad(result.error);

  await logAudit(request, "upload", "song_audio", null, result.url);
  return json(result, 201);
}
