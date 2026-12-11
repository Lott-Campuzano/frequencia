import { bad, guardAdmin, json, readJson } from "@/lib/api";
import { logAudit } from "@/lib/audit";
import { createSong } from "@/lib/repo";
import { songSchema, zodMessage } from "@/lib/schemas";

export const dynamic = "force-dynamic";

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

  const song = await createSong(parsed.data);
  await logAudit(request, "create", "song", song.id, song.title);
  return json(song, 201);
}
