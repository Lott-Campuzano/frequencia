import { bad, guardAdmin, json, readJson } from "@/lib/api";
import { createArtist } from "@/lib/repo";
import { artistSchema, zodMessage } from "@/lib/schemas";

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

  const parsed = artistSchema.safeParse(body);
  if (!parsed.success) return bad(zodMessage(parsed.error));

  const artist = await createArtist({
    ...parsed.data,
    is_active: parsed.data.is_active ?? true,
  });
  return json(artist, 201);
}
