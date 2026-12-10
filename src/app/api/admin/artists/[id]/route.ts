import { bad, guardAdmin, json, readJson } from "@/lib/api";
import { deleteArtist, updateArtist } from "@/lib/repo";
import { artistPatchSchema, zodMessage } from "@/lib/schemas";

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
  const parsed = artistPatchSchema.safeParse(body);
  if (!parsed.success) return bad(zodMessage(parsed.error));

  const updated = await updateArtist(id, parsed.data);
  return json(updated);
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  const denied = await guardAdmin(request);
  if (denied) return denied;
  const { id } = await context.params;
  if (!id) return bad("Falta el id.");
  await deleteArtist(id);
  return json({ ok: true });
}
