import { bad, clientIp, guardAdmin, json, readJson } from "@/lib/api";
import { logAudit } from "@/lib/audit";
import { getEmergencyState, updateEmergencyState } from "@/lib/repo";
import { listCircuitSnapshots, resetCircuit } from "@/lib/resilience";
import { emergencyPatchSchema, zodMessage } from "@/lib/schemas";

export const dynamic = "force-dynamic";

/**
 * Panel operativo de protocolos de emergencia (kill switches y reset de circuitos).
 */
export async function GET(request: Request) {
  const denied = await guardAdmin(request);
  if (denied) return denied;
  const state = await getEmergencyState();
  return json({ state, circuits: listCircuitSnapshots() });
}

export async function PATCH(request: Request) {
  const denied = await guardAdmin(request);
  if (denied) return denied;

  let body: Record<string, unknown>;
  try {
    body = await readJson(request);
  } catch {
    return bad("JSON inválido.");
  }

  if (typeof body.resetCircuit === "string" && body.resetCircuit.trim()) {
    resetCircuit(body.resetCircuit.trim());
    await logAudit(request, "reset_circuit", "emergency", body.resetCircuit.trim());
    return json({ ok: true, circuits: listCircuitSnapshots() });
  }

  const parsed = emergencyPatchSchema.safeParse(body);
  if (!parsed.success) return bad(zodMessage(parsed.error));

  const updated = await updateEmergencyState({
    ...parsed.data,
    updated_by_ip: clientIp(request),
  });
  await logAudit(
    request,
    "update",
    "emergency",
    "1",
    `voice=${updated.voice_ai_enabled} ded=${updated.dedications_enabled} sub=${updated.submissions_enabled} maint=${updated.maintenance_mode}`,
  );
  return json({ state: updated, circuits: listCircuitSnapshots() });
}
