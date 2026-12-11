import { bad, guardAdmin, json, readJson } from "@/lib/api";
import { logAudit } from "@/lib/audit";
import { createSponsor } from "@/lib/repo";
import { sponsorSchema, zodMessage } from "@/lib/schemas";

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
  const parsed = sponsorSchema.safeParse(body);
  if (!parsed.success) return bad(zodMessage(parsed.error));
  const sponsor = await createSponsor({
    ...parsed.data,
    is_active: parsed.data.is_active ?? true,
  });
  await logAudit(request, "create", "sponsor", sponsor.id, sponsor.name);
  return json(sponsor, 201);
}
