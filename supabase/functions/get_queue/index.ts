// Edge Function: get_queue
//
// Por qué existe y cómo protege datos internos:
// - Devuelve una cola determinista de 3 bloques (9 canciones + 3 cortes de voz) que rota
//   cada 10 minutos para que distintos oyentes sintonicen una programación coherente.
// - Selecciona solo columnas públicas de `hosts` para nunca filtrar `personality_prompt`
//   ni `elevenlabs_voice_id` en respuestas públicas.
import { createClient } from "npm:@supabase/supabase-js@2";
import {
  CORS_HEADERS,
  activeSponsor,
  blockForHost,
  buildQueue,
  currentBlock,
  hostIdForHour,
  json,
  mexicoClock,
  mexicoHour,
  type HostId,
  type LocalContext,
  type Song,
  type Sponsor,
} from "../_shared/radio.ts";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS_HEADERS });
  if (req.method !== "GET") return json({ error: "Método no permitido." }, 405);

  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  const supabase = createClient(Deno.env.get("SUPABASE_URL") ?? "", serviceKey, {
    auth: { persistSession: false },
  });

  const [{ data: hosts }, { data: songs }, { data: context }, { data: sponsors }] =
    await Promise.all([
      supabase
        .from("hosts")
        .select("id, name, genre_focus, catchphrase, block_hours, photo_url"),
      supabase
        .from("songs")
        .select(
          "id, artist_id, title, genre, duration_sec, file_url, plays_count, created_at, artist:artists(*)",
        ),
      supabase.from("local_context").select("*").order("created_at", { ascending: false }).limit(1).maybeSingle(),
      supabase.from("sponsors").select("*").eq("is_active", true),
    ]);

  const hostList = (hosts ?? []) as Array<{ id: HostId } & Record<string, unknown>>;
  const url = new URL(req.url);
  const requested = url.searchParams.get("host") as HostId | null;
  const hostId =
    requested && hostList.some((host) => host.id === requested)
      ? requested
      : hostIdForHour(mexicoHour());

  const base = currentBlock();
  const block = requested ? blockForHost(hostId) : base;
  const host = hostList.find((item) => item.id === hostId) ?? null;

  const seed = Math.floor(Date.now() / (1000 * 60 * 10));
  const items = buildQueue((songs ?? []) as Song[], hostId, seed, 3);

  return json({
    station: "La Freqüencia",
    clock: mexicoClock(),
    block: { ...block, host },
    sponsor: activeSponsor((sponsors ?? []) as Sponsor[], block),
    context: (context ?? null) as LocalContext | null,
    items,
    mode: "supabase",
    generatedAt: new Date().toISOString(),
  });
});
