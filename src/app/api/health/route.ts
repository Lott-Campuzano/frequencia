import { serverSupabase } from "@/lib/supabase";

export const dynamic = "force-dynamic";

type Health = {
  ok: boolean;
  station: string;
  mode: "supabase" | "local";
  database: "ok" | "unavailable" | "local";
  latencyMs: number;
  uptimeSec: number;
  timestamp: string;
};

/**
 * Healthcheck para Docker, Tailscale y monitoreo externo.
 * No revela mensajes de error ni credenciales: solo si la base responde.
 */
export async function GET() {
  const started = Date.now();
  const client = serverSupabase();
  let database: Health["database"] = "local";
  let ok = true;

  if (client) {
    try {
      const { error } = await client.from("hosts").select("id").limit(1);
      database = error ? "unavailable" : "ok";
      ok = !error;
    } catch {
      database = "unavailable";
      ok = false;
    }
  }

  const body: Health = {
    ok,
    station: "La Frequencia",
    mode: client ? "supabase" : "local",
    database,
    latencyMs: Date.now() - started,
    uptimeSec: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
  };

  return Response.json(body, {
    status: ok ? 200 : 503,
    headers: { "cache-control": "no-store" },
  });
}
