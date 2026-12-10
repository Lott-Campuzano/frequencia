import { bad, guardAdmin, json, readJson } from "@/lib/api";
import { isHostId } from "@/lib/radio";
import { updateHost } from "@/lib/repo";
import { hostPatchSchema, zodMessage } from "@/lib/schemas";

export const dynamic = "force-dynamic";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const denied = await guardAdmin(request);
  if (denied) return denied;
  const { id } = await context.params;
  if (!isHostId(id)) return bad("Host inválido.");

  let body: unknown;
  try {
    body = await readJson(request);
  } catch {
    return bad("JSON inválido.");
  }
  const parsed = hostPatchSchema.safeParse(body);
  if (!parsed.success) return bad(zodMessage(parsed.error));

  return json(await updateHost(id, parsed.data));
}
