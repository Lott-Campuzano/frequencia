import { bad, json, readJson } from "@/lib/api";
import { incrementPlays, touchSession } from "@/lib/repo";
import { heartbeatSchema, zodMessage } from "@/lib/schemas";

export const dynamic = "force-dynamic";

const playMarks = new Map<string, number>();

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await readJson(request);
  } catch {
    return bad("JSON inválido.");
  }

  const parsed = heartbeatSchema.safeParse(body);
  if (!parsed.success) return bad(zodMessage(parsed.error));
  const data = parsed.data;

  try {
    await touchSession({
      session_id: data.sessionId,
      last_heartbeat: new Date().toISOString(),
      state: data.state ?? "playing",
      city: data.city ?? null,
      current_block: data.currentBlock ?? null,
      current_artist: data.currentArtist ?? null,
    });

    if (data.event === "song_start" && data.songId) {
      const key = `${data.sessionId}:${data.songId}`;
      const now = Date.now();
      const last = playMarks.get(key) ?? 0;
      if (now - last > 1000 * 60 * 3) {
        playMarks.set(key, now);
        if (playMarks.size > 2000) playMarks.clear();
        await incrementPlays(data.songId);
      }
    }

    return json({ ok: true });
  } catch (error) {
    return bad(error instanceof Error ? error.message : "No se pudo registrar.", 500);
  }
}
