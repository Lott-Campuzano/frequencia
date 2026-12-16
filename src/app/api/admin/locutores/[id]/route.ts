import { bad, guardAdmin, json, readJson } from "@/lib/api";
import { logAudit } from "@/lib/audit";
import { isValidLocutorSlug } from "@/lib/radio";
import { deleteLocutor, updateLocutor } from "@/lib/repo";
import { locutorPatchSchema, zodMessage } from "@/lib/schemas";

export const dynamic = "force-dynamic";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const denied = await guardAdmin(request);
  if (denied) return denied;

  const { id } = await context.params;
  if (!isValidLocutorSlug(id)) return bad("Identificador de locutor inválido.");

  let body: unknown;
  try {
    body = await readJson(request);
  } catch {
    return bad("JSON inválido.");
  }

  const parsed = locutorPatchSchema.safeParse(body);
  if (!parsed.success) return bad(zodMessage(parsed.error));

  try {
    const updated = await updateLocutor(id, parsed.data);
    await logAudit(request, "update", "locutor", id, updated.name);
    return json(updated);
  } catch (err) {
    return bad(err instanceof Error ? err.message : "No se pudo actualizar el locutor.", 400);
  }
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  const denied = await guardAdmin(request);
  if (denied) return denied;

  const { id } = await context.params;
  if (!isValidLocutorSlug(id)) return bad("Identificador de locutor inválido.");

  try {
    await deleteLocutor(id);
    await logAudit(request, "delete", "locutor", id);
    return json({ ok: true });
  } catch (err) {
    return bad(err instanceof Error ? err.message : "No se pudo eliminar el locutor.", 400);
  }
}
