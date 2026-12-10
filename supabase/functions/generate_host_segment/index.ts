// Edge function: generate_host_segment
// Genera un guion con datos reales de la DB, lo convierte a voz con ElevenLabs,
// lo sube a Storage y guarda la fila en voice_segments.
//
// Requiere Authorization: Bearer <SERVICE_ROLE_KEY>.
// Si falta bio_short del artista, responde 409 y NO inventa nada.
import { createClient } from "npm:@supabase/supabase-js@2";
import {
  CORS_HEADERS,
  activeSponsor,
  blockForHost,
  buildPrompt,
  currentBlock,
  json,
  mexicoHour,
  systemPrompt,
  type Host,
  type HostId,
  type LocalContext,
  type Song,
  type Sponsor,
} from "../_shared/radio.ts";

const DEMO_STING = "/audio/station-sting.wav";

function cleanScript(raw: string): string {
  return raw
    .replace(/```[\s\S]*?```/g, "")
    .replace(/[*_#`]/g, "")
    .replace(/^["'“”]+|["'“”]+$/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 700);
}

function demoScript(
  host: Host,
  nextSong: Song,
  previousSong: Song,
  context: LocalContext | null,
  sponsor: Sponsor | null,
  seed: number,
): string {
  const artist = nextSong.artist;
  const bio = artist?.bio_short ?? "sin bio";
  const city = artist?.city ?? "la zona";
  const local = context?.local_news
    ? `En la zona: ${context.local_news}`
    : context?.weather_temp != null
      ? `Andamos a ${context.weather_temp} grados con ${(context.weather_condition ?? "clima variable").toLowerCase()}`
      : "";
  const localLine = local ? `${local}.` : "";
  const sponsorLine = sponsor ? ` Esto se puede gracias a ${sponsor.name}: ${sponsor.message_text}` : "";
  const previous = previousSong.artist?.name ?? "el artista anterior";

  const variants: Record<HostId, string[]> = {
    xander: [
      `Wey, neta, se me fue el pedo con el horario otra vez. ${localLine} Pero ya vámonos: viene "${nextSong.title}" de ${artist?.name ?? "un compa"} desde ${city}. ${bio} Y no me regañes, Sari, ya sé.${sponsorLine}`,
      `${localLine} Te dejo "${nextSong.title}", de ${artist?.name ?? "un compa"} en ${city}. ${bio} Wey, neta, esta rola se merece que le subas.${sponsorLine}`,
      `Ya llegó el bloque, perdón por el desmadre. ${localLine} Ahora suena "${nextSong.title}", de ${artist?.name ?? "un compa"} en ${city}. ${bio} Wey, neta, ponte audífonos.${sponsorLine}`,
    ],
    sari: [
      `A ver, escucha bien. ${localLine} Ahora va "${nextSong.title}", de ${artist?.name ?? "un artista"} desde ${city}. ${bio} Y Xander, antes de tu bloque, recoge el desorden.${sponsorLine}`,
      `${localLine} Te explico: después de ${previous} viene "${nextSong.title}", de ${artist?.name ?? "un artista"} en ${city}. ${bio} A ver, escucha bien, no es casualidad que te pegue.${sponsorLine}`,
      `A ver, escucha bien: ${bio} Eso está detrás de "${nextSong.title}", de ${artist?.name ?? "un artista"} en ${city}. ${localLine}${sponsorLine}`,
    ],
    jai: [
      `Dato curioso: ${bio} Eso conecta con "${nextSong.title}", de ${artist?.name ?? "un artista"} desde ${city}. ${localLine}${sponsorLine}`,
      `${localLine} Y hablando de datos: "${nextSong.title}" viene de ${artist?.name ?? "un artista"} en ${city}. ${bio} Dato curioso, el sonido local siempre tuvo más historia de la que parece.${sponsorLine}`,
      `Dato curioso: después de ${previous}, viene ${artist?.name ?? "un artista"} con "${nextSong.title}". ${bio} Es de ${city}. ${localLine}${sponsorLine}`,
    ],
    bry: [
      `Mira, te lo digo en corto: ${bio} Por eso va "${nextSong.title}", de ${artist?.name ?? "un artista"} en ${city}. ${localLine}${sponsorLine}`,
      `${localLine} Y como las plantas: si una rola no es real, se muere. "${nextSong.title}" de ${artist?.name ?? "un artista"} en ${city} es real. ${bio} Mira, te lo digo en corto.${sponsorLine}`,
      `Mira, te lo digo en corto: ${artist?.name ?? "este artista"} es de ${city} y trae "${nextSong.title}". ${bio} ${localLine}${sponsorLine}`,
    ],
  };

  const options = variants[host.id] ?? variants.xander;
  return cleanScript(options[Math.abs(seed) % options.length]);
}

async function chat(system: string, prompt: string, timeout: number): Promise<string | null> {
  const apiKey = Deno.env.get("OPENAI_API_KEY");
  if (!apiKey) return null;
  try {
    const base = (Deno.env.get("OPENAI_BASE_URL") ?? "https://api.openai.com/v1").replace(/\/$/, "");
    const res = await fetch(`${base}/chat/completions`, {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({
        model: Deno.env.get("OPENAI_MODEL") ?? "gpt-4o-mini",
        temperature: 0.9,
        max_tokens: 260,
        messages: [
          { role: "system", content: system },
          { role: "user", content: prompt },
        ],
      }),
      signal: AbortSignal.timeout(timeout),
    });
    if (!res.ok) return null;
    const data = await res.json();
    const text = data?.choices?.[0]?.message?.content ?? "";
    return text ? cleanScript(text) : null;
  } catch {
    return null;
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS_HEADERS });
  if (req.method !== "POST") return json({ error: "Método no permitido." }, 405);

  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  const auth = req.headers.get("authorization") ?? "";
  if (!serviceKey || auth !== `Bearer ${serviceKey}`) {
    return json({ error: "No autorizado." }, 401);
  }

  let body: { hostId?: string; nextSongId?: string; previousSongId?: string } = {};
  try {
    body = await req.json();
  } catch {
    /* cuerpo vacío */
  }

  const supabase = createClient(Deno.env.get("SUPABASE_URL") ?? "", serviceKey, {
    auth: { persistSession: false },
  });

  const [{ data: hostRows }, { data: songRows }, { data: contextRow }, { data: sponsorRows }] =
    await Promise.all([
      supabase.from("hosts").select("*"),
      supabase
        .from("songs")
        .select("id, artist_id, title, genre, duration_sec, file_url, artist:artists(*)"),
      supabase.from("local_context").select("*").order("created_at", { ascending: false }).limit(1).maybeSingle(),
      supabase.from("sponsors").select("*").eq("is_active", true),
    ]);

  const hosts = (hostRows ?? []) as Host[];
  const songs = (songRows ?? []) as unknown as Song[];
  const context = (contextRow ?? null) as LocalContext | null;
  const sponsors = (sponsorRows ?? []) as Sponsor[];

  if (!hosts.length) return json({ error: "No hay hosts configurados." }, 400);
  if (!songs.length) return json({ error: "No hay canciones cargadas." }, 400);

  const explicit = hosts.find((host) => host.id === body.hostId);
  const scheduled = currentBlock();
  const host = explicit ?? hosts.find((item) => item.id === scheduled.hostId) ?? hosts[0];
  const block = explicit ? blockForHost(host.id) : scheduled;
  const sponsor = activeSponsor(sponsors, block);

  const withBio = songs.filter((song) => song.artist?.bio_short?.trim());
  const pool = withBio.length ? withBio : songs;
  const minute = new Date().getMinutes() + mexicoHour() * 60;
  const nextSong =
    pool.find((song) => song.id === body.nextSongId) ??
    pool[minute % pool.length];
  const previousSong =
    songs.find((song) => song.id === body.previousSongId) ??
    songs.find((song) => song.id !== nextSong.id && song.artist_id !== nextSong.artist_id) ??
    songs.find((song) => song.id !== nextSong.id) ??
    nextSong;

  if (!nextSong.artist?.bio_short?.trim()) {
    return json(
      {
        error: `Falta bio_short del artista "${
          nextSong.artist?.name ?? "desconocido"
        }". No se genera el segmento para no inventar datos.`,
        code: "MISSING_BIO",
      },
      409,
    );
  }

  const prompt = buildPrompt({ host, context, previousSong, nextSong, sponsor, block });
  const generated = await chat(systemPrompt(host), prompt, 30000);
  const text = generated ?? demoScript(host, nextSong, previousSong, context, sponsor, minute);

  let audioUrl: string | null = null;
  let mode: "live" | "demo" = "demo";

  const elevenKey = Deno.env.get("ELEVENLABS_API_KEY");
  const voiceId = host.elevenlabs_voice_id;
  if (elevenKey && voiceId && !voiceId.startsWith("REEMPLAZAR")) {
    try {
      const res = await fetch(
        `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voiceId)}?output_format=mp3_44100_128`,
        {
          method: "POST",
          headers: {
            "content-type": "application/json",
            accept: "audio/mpeg",
            "xi-api-key": elevenKey,
          },
          body: JSON.stringify({
            text,
            model_id: Deno.env.get("ELEVENLABS_MODEL") ?? "eleven_multilingual_v2",
            voice_settings: {
              stability: host.voice_settings?.stability ?? 0.5,
              similarity_boost: 0.75,
              style: host.voice_settings?.style_exaggeration ?? 0.5,
              use_speaker_boost: true,
            },
          }),
          signal: AbortSignal.timeout(45000),
        },
      );

      if (res.ok && (res.headers.get("content-type") ?? "").includes("audio")) {
        const bytes = new Uint8Array(await res.arrayBuffer());
        if (bytes.byteLength > 1000) {
          const objectPath = `${new Date().toISOString().slice(0, 10)}/${crypto.randomUUID()}.mp3`;
          const { error: uploadError } = await supabase.storage
            .from("voice_segments")
            .upload(objectPath, bytes, { contentType: "audio/mpeg", upsert: false });
          if (!uploadError) {
            audioUrl = supabase.storage.from("voice_segments").getPublicUrl(objectPath).data.publicUrl;
            mode = generated ? "live" : "demo";
          }
        }
      }
    } catch {
      /* se queda en demo */
    }
  }

  const segment = {
    host_id: host.id,
    text_generated: text,
    audio_url: audioUrl ?? DEMO_STING,
    artist_id: nextSong.artist_id,
    local_context_id: context?.id ?? null,
    mode,
  };

  const { data: stored, error } = await supabase
    .from("voice_segments")
    .insert(segment)
    .select()
    .single();

  if (error) return json({ error: `No se pudo guardar el segmento: ${error.message}` }, 500);

  return json({
    id: stored.id,
    host: host.id,
    hostName: host.name,
    text,
    audioUrl: stored.audio_url,
    mode: stored.mode,
    sponsor: sponsor?.name ?? null,
  });
});
