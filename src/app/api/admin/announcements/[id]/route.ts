import { bad, guardAdmin, json, readJson } from "@/lib/api";
import { logAudit } from "@/lib/audit";
import { deleteAnnouncement, updateAnnouncement } from "@/lib/repo";
import { announcementPatchSchema, zodMessage } from "@/lib/schemas";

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

  const parsed = announcementPatchSchema.safeParse(body);
  if (!parsed.success) return bad(zodMessage(parsed.error));

  const updated = await updateAnnouncement(id, parsed.data);
  await logAudit(request, "update", "announcement", id, updated.title);
  return json(updated);
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  const denied = await guardAdmin(request);
  if (denied) return denied;
  const { id } = await context.params;
  if (!id) return bad("Falta el id.");

  await deleteAnnouncement(id);
  await logAudit(request, "delete", "announcement", id);
  return json({ ok: true });
}
