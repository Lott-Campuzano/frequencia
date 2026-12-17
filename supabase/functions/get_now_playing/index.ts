// Edge Function: get_now_playing
//
// Por qué existe y cómo protege datos internos:
// - Endpoint público de solo lectura para consultar bloque al aire, pista actual y contexto
//   local directamente desde Supabase Edge.
// - Selecciona explícitamente solo columnas públicas de `locutores` (nunca `personality_prompt`
//   ni `elevenlabs_voice_id`) para mantener la misma frontera de privacidad que `/api/now-playing`.
import { createClient } from "npm:@supabase/supabase-js@2";
import {
  CORS_HEADERS,
  activeSponsor,
  currentBlock,
  json,
  mexicoClock,
  mexicoDate,
  type LocalContext,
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
        .select("id, artist_id, title, genre, duration_sec, file_url, plays_count, artist:artists(*)"),
      supabase.from("local_context").select("*").order("created_at", { ascending: false }).limit(1).maybeSingle(),
      supabase.from("sponsors").select("*").eq("is_active", true),
    ]);

  const block = currentBlock();
  const locutorList = (locutores ?? []) as Array<{ id: string } & Record<string, unknown>>;
  const playable = ((songs ?? []) as Record<string, unknown>[]).filter((song) => {
    const artist = song.artist as { is_active?: boolean } | null;
    return artist && artist.is_active !== false;
  });
  const pick = playable.length
    ? playable[Math.floor(Date.now() / 1000 / 90) % playable.length]
    : null;
  const ctx = (context ?? null) as LocalContext | null;

  return json({
    station: "La Freqüencia",
    city: ctx?.city_focus ?? "San José Tenería",
    clock: mexicoClock(),
    date: mexicoDate(),
    block: {
      ...block,
      locutor: locutorList.find((item) => item.id === block.locutorId) ?? null,
    },
    nowPlaying: pick,
    sponsor: activeSponsor((sponsors ?? []) as Sponsor[], block),
    context: ctx,
    mode: "supabase",
  });
});
