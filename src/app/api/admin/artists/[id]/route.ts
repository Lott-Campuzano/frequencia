import { bad, guardAdmin, json, readJson } from "@/lib/api";
import { logAudit } from "@/lib/audit";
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
  await logAudit(request, "update", "artist", id, updated.name);
  return json(updated);
}

/**
 * Eliminación en cascada: borra al artista, toda su discografía en base de datos
 * y todos sus archivos multimedia asociados en Storage.
 */
export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  const denied = await guardAdmin(request);
  if (denied) return denied;
  const { id } = await context.params;
  if (!id) return bad("Falta el id.");

  const summary = await deleteArtist(id);
  await logAudit(
    request,
    "delete_cascade",
    "artist",
    id,
    `Canciones eliminadas: ${summary.deletedSongs}, archivos borrados: ${summary.deletedFiles}`,
  );
  return json({ ok: true, ...summary });
}
