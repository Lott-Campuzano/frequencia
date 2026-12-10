import { bad, guardAdmin, json, readJson } from "@/lib/api";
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
  return json(await createSponsor({ ...parsed.data, is_active: parsed.data.is_active ?? true }), 201);
}
