// Edge function: get_now_playing
// Devuelve el bloque al aire, una canción determinista y el contexto local.
// Pública: solo lectura.
import { createClient } from "npm:@supabase/supabase-js@2";
import {
  CORS_HEADERS,
  activeSponsor,
  currentBlock,
  json,
  mexicoClock,
  mexicoDate,
  type Host,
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

  const [{ data: hosts }, { data: songs }, { data: context }, { data: sponsors }] =
    await Promise.all([
      supabase.from("hosts").select("*"),
      supabase
        .from("songs")
        .select("id, artist_id, title, genre, duration_sec, file_url, plays_count, artist:artists(*)"),
      supabase.from("local_context").select("*").order("created_at", { ascending: false }).limit(1).maybeSingle(),
      supabase.from("sponsors").select("*").eq("is_active", true),
    ]);

  const block = currentBlock();
  const hostList = (hosts ?? []) as Host[];
  const playable = ((songs ?? []) as Record<string, unknown>[]).filter((song) => {
    const artist = song.artist as { is_active?: boolean } | null;
    return artist && artist.is_active !== false;
  });
  const pick = playable.length
    ? playable[Math.floor(Date.now() / 1000 / 90) % playable.length]
    : null;

  return json({
    station: "FREQUENCIA 140.1",
    city: "Nezahualcóyotl",
    clock: mexicoClock(),
    date: mexicoDate(),
    block: {
      ...block,
      host: hostList.find((item) => item.id === block.hostId) ?? null,
    },
    nowPlaying: pick,
    sponsor: activeSponsor((sponsors ?? []) as Sponsor[], block),
    context: (context ?? null) as LocalContext | null,
    mode: "supabase",
  });
});
