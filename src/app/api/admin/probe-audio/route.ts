import { bad, guardAdmin, json, readJson } from "@/lib/api";
import { probeRemoteAudio } from "@/lib/audio-meta";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

/**
 * POST /api/admin/probe-audio — Normaliza un enlace externo (R2, Google Drive,
 * Dropbox, OneDrive, GitHub, etc.) y detecta su duración real leyendo cabeceras
 * binarias vía HTTP Range.
 */
export async function POST(request: Request) {
  const denied = await guardAdmin(request);
  if (denied) return denied;

  let body: { url?: unknown };
  try {
    body = (await readJson(request)) as { url?: unknown };
  } catch {
    return bad("JSON inválido.");
  }

  const rawUrl = typeof body?.url === "string" ? body.url.trim() : "";
  if (!rawUrl || rawUrl.length > 1000) {
    return bad("Pega una URL válida del archivo de audio.");
  }

  const result = await probeRemoteAudio(rawUrl);
  return json(result, result.ok ? 200 : 422);
}
