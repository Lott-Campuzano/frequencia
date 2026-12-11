import { bad, guardAdmin, json } from "@/lib/api";
import { logAudit } from "@/lib/audit";
import { refreshArtistStats } from "@/lib/repo";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const denied = await guardAdmin(request);
  if (denied) return denied;

  try {
    await refreshArtistStats();
    await logAudit(request, "refresh", "artist_stats");
    return json({ ok: true });
  } catch (error) {
    return bad(error instanceof Error ? error.message : "No se pudieron recalcular las métricas.", 500);
  }
}
