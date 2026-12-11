import { clientIp } from "./api";
import { insertAudit } from "./repo";

/**
 * Registro de acciones administrativas. Nunca debe romper la mutación:
 * si la auditoría falla (tabla ausente, red), se ignora y se sigue.
 */
export async function logAudit(
  request: Request,
  action: string,
  entity: string,
  entityId: string | null = null,
  detail: string | null = null,
): Promise<void> {
  try {
    await insertAudit({
      action,
      entity,
      entity_id: entityId,
      detail,
      ip: clientIp(request),
    });
  } catch {
    /* la auditoría es best-effort */
  }
}
