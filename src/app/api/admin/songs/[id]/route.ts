import { bad, guardAdmin, json, readJson } from "@/lib/api";
import { logAudit } from "@/lib/audit";
import { normalizeExternalAudioUrl, probeRemoteAudio } from "@/lib/audio-meta";
import { getSongById, deleteSong, updateSong } from "@/lib/repo";
import { songPatchSchema, zodMessage } from "@/lib/schemas";
import { deleteStorageMediaUrls } from "@/lib/storage";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const denied = await guardAdmin(request);
  if (denied) return denied;
  const { id } = await context.params;
  if (!id) return bad("Falta el id.");

  let body: unknown;
  try {
    body = await readJson(request);
  } catch {
    return bad("JSON inválido.");
  }
  const parsed = songPatchSchema.safeParse(body);
  if (!parsed.success) return bad(zodMessage(parsed.error));

  const data = { ...parsed.data };
  if (data.file_url && /^https?:\/\//i.test(data.file_url)) {
    const norm = normalizeExternalAudioUrl(data.file_url);
    data.file_url = norm.url;

    if (data.duration_sec === undefined || data.duration_sec < 1) {
      const probe = await probeRemoteAudio(data.file_url);
      if (probe.ok && probe.durationSec) {
        data.duration_sec = probe.durationSec;
      }
    }
  }

  if (data.duration_sec !== undefined && data.duration_sec < 1) {
    delete data.duration_sec;
  }

  const updated = await updateSong(id, data);
  await logAudit(request, "update", "song", id, updated.title);
  return json(updated);
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  const denied = await guardAdmin(request);
  if (denied) return denied;
  const { id } = await context.params;
  if (!id) return bad("Falta el id.");
  const existing = await getSongById(id);
  await deleteSong(id);
  if (existing) {
    await deleteStorageMediaUrls([
      existing.file_url,
      existing.cover_url,
      existing.opus_128_url,
      existing.opus_96_url,
      existing.hls_url,
      existing.waveform_url,
      existing.cover_800_url,
      existing.cover_200_url,
      existing.master_storage_path,
    ]);
  }
  await logAudit(request, "delete", "song", id);
  return json({ ok: true });
}
