import { bad, guardAdmin, json, readJson } from "@/lib/api";
import { logAudit } from "@/lib/audit";
import { deleteSubmission, updateSubmissionStatus } from "@/lib/repo";
import { submissionStatusSchema, zodMessage } from "@/lib/schemas";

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

  const parsed = submissionStatusSchema.safeParse(body);
  if (!parsed.success) return bad(zodMessage(parsed.error));

  await updateSubmissionStatus(id, parsed.data.status);
  await logAudit(request, "update", "submission", id, parsed.data.status);
  return json({ ok: true });
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  const denied = await guardAdmin(request);
  if (denied) return denied;

  const { id } = await context.params;
  if (!id) return bad("Falta el id.");

  await deleteSubmission(id);
  await logAudit(request, "delete", "submission", id);
  return json({ ok: true });
}
