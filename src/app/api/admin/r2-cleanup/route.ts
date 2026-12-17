import { guardAdmin, json } from "@/lib/api";
import { getActiveSessionStatus, purgeGhostSessions } from "@/lib/active-sessions";
import { logAudit } from "@/lib/audit";
import { enforceR2QuotaAndTtl, getR2PoolStats } from "@/lib/r2-clips";

export const dynamic = "force-dynamic";

/**
 * GET /api/admin/r2-cleanup — Devuelve el uso actual del pool de clips en Cloudflare R2
 * (cuota de 3 GB, TTL de 30 días/24 h) y el estado de sesiones activas.
 */
export async function GET(request: Request) {
  const denied = await guardAdmin(request);
  if (denied) return denied;

  const [stats, sessions] = await Promise.all([getR2PoolStats(), getActiveSessionStatus()]);
  return json({ stats, sessions });
}

/**
 * POST /api/admin/r2-cleanup — Ejecuta depuración inmediata de clips expirados (TTL 24h noticias /
 * 30 días reutilizables), aplica el tope estricto de 3 GB en Cloudflare R2 y limpia sesiones fantasma.
 */
export async function POST(request: Request) {
  const denied = await guardAdmin(request);
  if (denied) return denied;

  const [cleanup, ghostSessionsRemoved] = await Promise.all([
    enforceR2QuotaAndTtl(0),
    purgeGhostSessions(),
  ]);
  const [stats, sessions] = await Promise.all([getR2PoolStats(), getActiveSessionStatus()]);

  await logAudit(
    request,
    "cleanup",
    "r2_clip_pool",
    null,
    `Expirados: ${cleanup.expiredRemoved}, cuota 3GB: ${cleanup.quotaRemoved}, liberados: ${cleanup.freedBytes} B, sesiones fantasma: ${ghostSessionsRemoved}`,
  );

  return json({ ok: true, cleanup, ghostSessionsRemoved, stats, sessions });
}
