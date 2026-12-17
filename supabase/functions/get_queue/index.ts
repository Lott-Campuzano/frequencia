// Edge Function: get_queue
//
// Por qué existe y cómo protege datos internos:
// - Devuelve una cola determinista de bloques (6 canciones por intervención) que rota
//   cada 10 minutos para que distintos oyentes sintonicen una programación 24/7 coherente.
// - Selecciona solo columnas públicas de `locutores` para nunca filtrar `personality_prompt`
//   ni `elevenlabs_voice_id` en respuestas públicas.
import { createClient } from "npm:@supabase/supabase-js@2";
import {
  CORS_HEADERS,
  SONGS_PER_INTERVENTION,
  activeSponsor,
  blockForLocutor,
  buildQueue,
  currentBlock,
  json,
  locutorIdForHour,
  mexicoClock,
  mexicoHour,
  type LocutorId,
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

  const [{ data: locutores }, { data: songs }, { data: context }, { data: sponsors }] =
    await Promise.all([
      supabase
        .from("locutores")
        .select("id, name, genre_focus, catchphrase, block_hours, photo_url"),
      supabase
        .from("songs")
        .select(
          "id, artist_id, title, genre, duration_sec, file_url, plays_count, created_at, artist:artists(*)",
        ),
      supabase.from("local_context").select("*").order("created_at", { ascending: false }).limit(1).maybeSingle(),
      supabase.from("sponsors").select("*").eq("is_active", true),
    ]);

  const locutorList = (locutores ?? []) as Array<{ id: LocutorId } & Record<string, unknown>>;
  const url = new URL(req.url);
  const requested = url.searchParams.get("locutor") as LocutorId | null;
  const locutorId =
    requested && locutorList.some((locutor) => locutor.id === requested)
      ? requested
      : locutorIdForHour(mexicoHour());

  const base = currentBlock();
  const block = requested ? blockForLocutor(locutorId) : base;
  const locutor = locutorList.find((item) => item.id === locutorId) ?? null;

  const seed = Math.floor(Date.now() / (1000 * 60 * 10));
  const items = buildQueue((songs ?? []) as Song[], locutorId, seed, 2);

  return json({
    station: "La Freqüencia",
    clock: mexicoClock(),
    block: { ...block, locutor },
    sponsor: activeSponsor((sponsors ?? []) as Sponsor[], block),
    context: (context ?? null) as LocalContext | null,
    songsPerIntervention: SONGS_PER_INTERVENTION,
    items,
    mode: "supabase",
    generatedAt: new Date().toISOString(),
  });
});
