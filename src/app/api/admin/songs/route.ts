import { bad, guardAdmin, json, readJson } from "@/lib/api";
import { logAudit } from "@/lib/audit";
import { normalizeExternalAudioUrl, probeRemoteAudio } from "@/lib/audio-meta";
import { createSong } from "@/lib/repo";
import { songSchema, zodMessage } from "@/lib/schemas";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

export async function POST(request: Request) {
  const denied = await guardAdmin(request);
  if (denied) return denied;

  let body: unknown;
  try {
    body = await readJson(request);
  } catch {
    return bad("JSON inválido.");
  }
  const parsed = songSchema.safeParse(body);
  if (!parsed.success) return bad(zodMessage(parsed.error));

  const data = { ...parsed.data };
  if (/^https?:\/\//i.test(data.file_url)) {
    const norm = normalizeExternalAudioUrl(data.file_url);
    data.file_url = norm.url;

    // Si no llegó duración real (vacía o 0), la detectamos automáticamente desde el enlace
    if (!data.duration_sec || data.duration_sec < 1) {
      const probe = await probeRemoteAudio(data.file_url);
      if (probe.ok && probe.durationSec) {
        data.duration_sec = probe.durationSec;
      }
    }
  }

  if (!data.duration_sec || data.duration_sec < 1) {
    data.duration_sec = 30;
  }

  const song = await createSong(data);
  await logAudit(request, "create", "song", song.id, song.title);
  return json(song, 201);
}
