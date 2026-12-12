import { guardAdmin, json } from "@/lib/api";
import { logAudit } from "@/lib/audit";
import { probeRemoteAudio } from "@/lib/audio-meta";
import { listSongs, updateSong } from "@/lib/repo";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * POST /api/admin/songs/sync-durations — Recalcula automáticamente la duración real
 * (y normaliza enlaces compartidos de Drive/Dropbox/GitHub si hace falta) para
 * todas las canciones externas guardadas en la base de datos.
 */
export async function POST(request: Request) {
  const denied = await guardAdmin(request);
  if (denied) return denied;

  const songs = await listSongs(true);
  const external = songs.filter((s) => /^https?:\/\//i.test(s.file_url));

  const results: {
    id: string;
    title: string;
    previousSec: number;
    durationSec: number | null;
    provider: string;
    updated: boolean;
    error: string | null;
  }[] = [];

  for (let i = 0; i < external.length; i += 4) {
    const batch = external.slice(i, i + 4);
    const batchOut = await Promise.all(
      batch.map(async (song) => {
        const probe = await probeRemoteAudio(song.file_url);
        if (!probe.ok || !probe.durationSec) {
          return {
            id: song.id,
            title: song.title,
            previousSec: song.duration_sec,
            durationSec: probe.durationSec,
            provider: probe.provider,
            updated: false,
            error: probe.error ?? "No se pudo leer la duración del encabezado.",
          };
        }

        const patch: { duration_sec?: number; file_url?: string } = {};
        if (probe.durationSec !== song.duration_sec) {
          patch.duration_sec = probe.durationSec;
        }
        if (probe.normalizedUrl && probe.normalizedUrl !== song.file_url) {
          patch.file_url = probe.normalizedUrl;
        }

        if (Object.keys(patch).length > 0) {
          await updateSong(song.id, patch);
          return {
            id: song.id,
            title: song.title,
            previousSec: song.duration_sec,
            durationSec: probe.durationSec,
            provider: probe.provider,
            updated: true,
            error: null,
          };
        }

        return {
          id: song.id,
          title: song.title,
          previousSec: song.duration_sec,
          durationSec: probe.durationSec,
          provider: probe.provider,
          updated: false,
          error: null,
        };
      }),
    );
    results.push(...batchOut);
  }

  const updatedCount = results.filter((r) => r.updated).length;
  const failedCount = results.filter((r) => r.error).length;

  await logAudit(
    request,
    "sync",
    "song",
    "all",
    `Duraciones sincronizadas: ${updatedCount} actualizadas, ${failedCount} con error`,
  );

  return json({
    total: external.length,
    updated: updatedCount,
    failed: failedCount,
    results,
  });
}
