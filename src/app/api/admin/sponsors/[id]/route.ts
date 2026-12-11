import { bad, guardAdmin, json, readJson } from "@/lib/api";
import { logAudit } from "@/lib/audit";
import { deleteSponsor, updateSponsor } from "@/lib/repo";
import { sponsorPatchSchema, zodMessage } from "@/lib/schemas";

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
  const parsed = sponsorPatchSchema.safeParse(body);
  if (!parsed.success) return bad(zodMessage(parsed.error));
  const updated = await updateSponsor(id, parsed.data);
  await logAudit(request, "update", "sponsor", id, updated.name);
  return json(updated);
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  const denied = await guardAdmin(request);
  if (denied) return denied;
  const { id } = await context.params;
  if (!id) return bad("Falta el id.");
  await deleteSponsor(id);
  await logAudit(request, "delete", "sponsor", id);
  return json({ ok: true });
}
