import { bad, guardAdmin, json, readJson } from "@/lib/api";
import { refreshAllHostTopics, refreshTopicsForHost } from "@/lib/host-topics";
import { isHostId } from "@/lib/radio";
import { listHostTopics } from "@/lib/repo";
import type { HostId } from "@/lib/types";

export const dynamic = "force-dynamic";

/**
 * GET /api/admin/topics?host=jai — lista temas reales y de origen en rotación.
 */
export async function GET(request: Request) {
  const denied = await guardAdmin(request);
  if (denied) return denied;

  const url = new URL(request.url);
  const rawHost = url.searchParams.get("host");
  const hostId: HostId | undefined = rawHost && isHostId(rawHost) ? rawHost : undefined;
  const topics = await listHostTopics(hostId, 80);
  return json({ topics, count: topics.length });
}

/**
 * POST /api/admin/topics — refresca noticias reales (Google News, Reddit, Jikan,
 * iNaturalist, Wikipedia, Open-Meteo, OpenStreetMap/Google Maps) para uno o todos los locutores.
 */
export async function POST(request: Request) {
  const denied = await guardAdmin(request);
  if (denied) return denied;

  const body = (await readJson(request).catch(() => ({}))) as { hostId?: string };
  if (body.hostId) {
    if (!isHostId(body.hostId)) return bad("Locutor inválido.");
    const result = await refreshTopicsForHost(body.hostId);
    return json({ results: [result] });
  }

  const results = await refreshAllHostTopics();
  return json({ results });
}
