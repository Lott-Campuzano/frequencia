import { bad, guardAdmin, json, readJson } from "@/lib/api";
import { deleteSong, updateSong } from "@/lib/repo";
import { songPatchSchema, zodMessage } from "@/lib/schemas";

export const dynamic = "force-dynamic";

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

  return json(await updateSong(id, parsed.data));
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  const denied = await guardAdmin(request);
  if (denied) return denied;
  const { id } = await context.params;
  if (!id) return bad("Falta el id.");
  await deleteSong(id);
  return json({ ok: true });
}
