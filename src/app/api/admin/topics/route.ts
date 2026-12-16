import { bad, guardAdmin, json, readJson } from "@/lib/api";
import { logAudit } from "@/lib/audit";
import {
  refreshAllLocutorTopics,
  refreshTopicsForLocutor,
} from "@/lib/locutor-topics";
import { isValidLocutorSlug } from "@/lib/radio";
import { listLocutorTopics } from "@/lib/repo";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET(request: Request) {
  const denied = await guardAdmin(request);
  if (denied) return denied;
  const url = new URL(request.url);
  const locutorId = (url.searchParams.get("locutor") ?? "").trim();
  const topics = await listLocutorTopics(locutorId && isValidLocutorSlug(locutorId) ? locutorId : undefined, 80);
  return json({ topics });
}

export async function POST(request: Request) {
  const denied = await guardAdmin(request);
  if (denied) return denied;

  let body: { locutorId?: string } = {};
  try {
    body = await readJson(request);
  } catch {
    body = {};
  }

  if (body.locutorId && isValidLocutorSlug(body.locutorId)) {
    const result = await refreshTopicsForLocutor(body.locutorId);
    await logAudit(request, "refresh", "locutor_topics", body.locutorId, `${result.fetched} temas`);
    return json({ results: [result] });
  }

  const results = await refreshAllLocutorTopics();
  const total = results.reduce((sum, r) => sum + r.fetched, 0);
  await logAudit(request, "refresh", "locutor_topics", "all", `${total} temas`);
  return json({ results });
}
