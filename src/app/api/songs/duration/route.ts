import { bad, clientIp, json, readJson, tooMany } from "@/lib/api";
import { sameOrigin } from "@/lib/auth";
import { probeRemoteAudio } from "@/lib/audio-meta";
import { rateLimit } from "@/lib/rate-limit";
import { getSongById, updateSong } from "@/lib/repo";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * POST /api/songs/duration — Auto-curación segura de duración para canciones
 * externas (R2, Drive, Dropbox, etc.). Solo acepta `{ songId }`; el servidor
 * consulta y verifica el archivo directamente sin confiar en datos del cliente.
 */
export async function POST(request: Request) {
  if (!sameOrigin(request)) return bad("Origen no permitido.", 403);

  const limit = rateLimit(`song-duration:${clientIp(request)}`, 20, 60_000);
  if (!limit.ok) return tooMany(limit.retryAfter);

  let body: { songId?: unknown };
  try {
    body = (await readJson(request)) as { songId?: unknown };
  } catch {
    return bad("JSON inválido.");
  }

  const songId = typeof body?.songId === "string" ? body.songId.trim() : "";
  if (!UUID_RE.test(songId)) return bad("songId inválido.");

  const song = await getSongById(songId);
  if (!song || !song.file_url) return bad("Canción no encontrada.", 404);

  if (!/^https?:\/\//i.test(song.file_url)) {
    return json({ songId: song.id, durationSec: song.duration_sec, updated: false });
  }

  const probe = await probeRemoteAudio(song.file_url);
  if (!probe.ok || !probe.durationSec) {
    return json({ songId: song.id, durationSec: song.duration_sec, updated: false });
  }

  if (Math.abs(probe.durationSec - song.duration_sec) >= 2) {
    await updateSong(song.id, { duration_sec: probe.durationSec });
    return json({ songId: song.id, durationSec: probe.durationSec, updated: true });
  }

  return json({ songId: song.id, durationSec: song.duration_sec, updated: false });
}
