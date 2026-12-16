import { json } from "@/lib/api";
import { getEmergencyState } from "@/lib/repo";
import { listCircuitSnapshots } from "@/lib/resilience";
import { dataMode } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export async function GET() {
  const emergency = await getEmergencyState().catch(() => null);
  return json({
    ok: true,
    version: "3.0.0",
    codename: "Reno Ichikawa",
    mode: dataMode(),
    circuits: listCircuitSnapshots(),
    maintenance: Boolean(emergency?.maintenance_mode),
    timestamp: new Date().toISOString(),
  });
}
