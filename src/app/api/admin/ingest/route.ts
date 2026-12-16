import { bad, clientIp, guardAdmin, json, readJson, tooMany } from "@/lib/api";
import { logAudit } from "@/lib/audit";
import { processAudioPipeline, processCoverPipeline } from "@/lib/media-pipeline";
import { fetchIsolatedMedia, recordMediaSecurityLog, sha256Hex } from "@/lib/media-security";
import { RATE_LIMIT_POLICIES, rateLimitPersistent } from "@/lib/rate-limit";
import { getEmergencyState } from "@/lib/repo";
import { ingestExternalUrlSchema, zodMessage } from "@/lib/schemas";

export const dynamic = "force-dynamic";
export const maxDuration = 120;

/**
 * Ingesta aislada de enlaces externos (Google Drive, OneDrive, GitHub, Cloudflare R2, directo).
 * Ejecuta resolución obligatoria, Anti-SSRF, Magic Bytes, cuarentena y transcodificación
 * a OPUS 128k/96k + HLS + waveform JSON o WebP 800/200 sin EXIF.
 */
export async function POST(request: Request) {
  const denied = await guardAdmin(request);
  if (denied) return denied;

  const emergency = await getEmergencyState();
  if (!emergency.ingest_enabled || emergency.maintenance_mode) {
    return bad("Ingesta multimedia pausada por protocolo de emergencia.", 503);
  }

  const ip = clientIp(request);
  const limit = await rateLimitPersistent(
    `ingest:media:${ip}`,
    RATE_LIMIT_POLICIES.mediaIngest.limit,
    RATE_LIMIT_POLICIES.mediaIngest.windowMs,
  );
  if (!limit.ok) return tooMany(limit.retryAfter);

  let rawBody: { url?: string; kind?: "audio" | "cover" };
  try {
    rawBody = await readJson(request);
  } catch {
    return bad("JSON inválido.");
  }

  const parsed = ingestExternalUrlSchema.safeParse(rawBody);
  if (!parsed.success) return bad(zodMessage(parsed.error));

  const kind: "audio" | "cover" = rawBody.kind === "cover" ? "cover" : "audio";
  const fetched = await fetchIsolatedMedia({ rawUrl: parsed.data.url, kind });
  if (!fetched.ok) {
    await recordMediaSecurityLog({
      ip,
      sha256: sha256Hex(Buffer.from(parsed.data.url)),
      media_type: kind,
      source_url: parsed.data.url,
      validation_result: "rejected",
      rejection_reason: fetched.reason,
    });
    return bad(fetched.reason, 422);
  }

  const pipelineResult =
    kind === "audio"
      ? await processAudioPipeline({
          buffer: fetched.buffer,
          filename: fetched.filename,
          ip,
          sourceUrl: fetched.finalUrl,
          requireExtensionMatch: false,
        })
      : await processCoverPipeline({
          buffer: fetched.buffer,
          filename: fetched.filename,
          ip,
          sourceUrl: fetched.finalUrl,
          requireExtensionMatch: false,
        });

  if (!pipelineResult.ok) {
    return bad(pipelineResult.error, 422);
  }

  await logAudit(
    request,
    "ingest_url",
    kind,
    pipelineResult.assetId,
    `${fetched.sourceKind}: ${pipelineResult.originalBytes}B -> ${pipelineResult.servedBytes}B`,
  );
  return json(pipelineResult, 201);
}
