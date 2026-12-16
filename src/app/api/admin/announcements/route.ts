import { bad, guardAdmin, json, readJson } from "@/lib/api";
import { logAudit } from "@/lib/audit";
import { moderateContent } from "@/lib/moderation";
import { createAnnouncement, listAnnouncements, listModerationTerms } from "@/lib/repo";
import { announcementSchema, zodMessage } from "@/lib/schemas";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const denied = await guardAdmin(request);
  if (denied) return denied;
  const announcements = await listAnnouncements(false);
  return json({ announcements });
}

export async function POST(request: Request) {
  const denied = await guardAdmin(request);
  if (denied) return denied;

  let body: unknown;
  try {
    body = await readJson(request);
  } catch {
    return bad("JSON inválido.");
  }

  const parsed = announcementSchema.safeParse(body);
  if (!parsed.success) return bad(zodMessage(parsed.error));

  const terms = await listModerationTerms(true).catch(() => []);
  const mod = await moderateContent({
    scope: parsed.data.category === "patrocinio" ? "business" : "announcement",
    text: `${parsed.data.title} ${parsed.data.summary} ${parsed.data.body}`,
    links: parsed.data.cta_url,
    localTerms: terms,
  });
  if (!mod.allowed) {
    return bad(mod.message ?? "El anuncio fue rechazado por el filtro de moderación.", 422);
  }

  const created = await createAnnouncement(parsed.data);
  await logAudit(request, "create", "announcement", created.id, created.title);
  return json(created, 201);
}
