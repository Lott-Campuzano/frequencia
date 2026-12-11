import { bad, clientIp, guardAdmin, json, tooMany } from "@/lib/api";
import { logAudit } from "@/lib/audit";
import { rateLimit } from "@/lib/rate-limit";
import { storeImageFile } from "@/lib/storage";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

/**
 * Sube una imagen (carátula de canción o foto de locutor).
 * Valida sesión admin, límite por IP y magic bytes reales (JPG/PNG/WebP).
 */
export async function POST(request: Request) {
  const denied = await guardAdmin(request);
  if (denied) return denied;

  const limit = rateLimit(`upload-image:${clientIp(request)}`, 30, 60 * 60 * 1000);
  if (!limit.ok) return tooMany(limit.retryAfter);

  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.includes("multipart/form-data")) {
    return bad("Se esperaba multipart/form-data.");
  }

  const form = await request.formData();
  const file = form.get("file");
  const rawFolder = form.get("folder");
  const folder = rawFolder === "hosts" ? "hosts" : "covers";

  if (!(file instanceof File)) return bad("Falta la imagen.");
  if (file.size > MAX_IMAGE_BYTES) return bad("La imagen supera 5 MB.", 413);

  const result = await storeImageFile(file, folder);
  if ("error" in result) return bad(result.error);

  await logAudit(request, "upload", folder === "hosts" ? "host_photo" : "song_cover", null, result.url);
  return json(result, 201);
}
