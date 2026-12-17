import { getActiveSessionStatus } from "@/lib/active-sessions";
import { json } from "@/lib/api";
import { R2_MAX_POOL_BYTES } from "@/lib/r2-clips";
import { SONGS_PER_INTERVENTION } from "@/lib/radio";
import { getEmergencyState } from "@/lib/repo";
import { listCircuitSnapshots } from "@/lib/resilience";
import { dataMode } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export async function GET() {
  const [emergency, sessions] = await Promise.all([
    getEmergencyState().catch(() => null),
    getActiveSessionStatus().catch(() => null),
  ]);
  return json({
    ok: true,
    version: "3.1.0",
    mode: dataMode(),
    songsPerIntervention: SONGS_PER_INTERVENTION,
    r2MaxPoolGb: Math.round(R2_MAX_POOL_BYTES / (1024 * 1024 * 1024)),
    activeListeners: sessions?.activeListeners ?? 0,
    stationVoicePaused: sessions?.stationPaused ?? true,
    circuits: listCircuitSnapshots(),
    maintenance: Boolean(emergency?.maintenance_mode),
    timestamp: new Date().toISOString(),
  });
}
