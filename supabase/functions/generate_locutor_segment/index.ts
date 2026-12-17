// Edge Function: generate_locutor_segment
//
// Por qué existe:
// - Permite generar cortes individuales de voz directamente desde Supabase (p. ej. jobs
//   programados o webhooks internos) sin pasar por Next.js, respetando la misma regla
//   editorial de cero alucinaciones: si falta `bio_short`, responde HTTP 409 (`MISSING_BIO`).
//
// Cómo y cuándo se ejecuta:
// - Protegida con `Authorization: Bearer <SUPABASE_SERVICE_ROLE_KEY>`.
// - Lee catálogo, contexto y patrocinador, redacta guion con OpenAI (o fallback demo),
//   sintetiza con ElevenLabs respetando los 5 parámetros del locutor (y estabilidad discreta
//   en `eleven_v3`), sube el MP3 al bucket `voice_segments` e inserta en `voice_segments`.
import { createClient } from "npm:@supabase/supabase-js@2";
import {
  CORS_HEADERS,
  activeSponsor,
  blockForLocutor,
  buildPrompt,
  currentBlock,
  json,
  mexicoHour,
  systemPrompt,
  type Locutor,
  type LocutorId,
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
  locutor: Locutor,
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

  const variants: Record<LocutorId, string[]> = {
    xander: [
      `¡Changos!, neta se me fue el avión con el horario otra vez por quedarme leyendo historias de desarrollo de videojuegos. ${localLine} Pero ya vámonos: viene "${nextSong.title}" de ${artist?.name ?? "un compa"} desde ${city}. ${bio} Y no me regañes, Sari, ya sé.${sponsorLine}`,
      `${localLine} Te dejo "${nextSong.title}", de ${artist?.name ?? "un compa"} en ${city}. ${bio} ¡Órale!, esta rola se merece que le subas.${sponsorLine}`,
      `Ya llegó el bloque, perdón por el relajo con los cables. ${localLine} Ahora suena "${nextSong.title}", de ${artist?.name ?? "un compa"} en ${city}. ${bio} ¡Chispas!, ponte audífonos y disfruta.${sponsorLine}`,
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

  const options = variants[locutor.id] ?? variants.xander;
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
        max_tokens: 360,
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

  let body: { locutorId?: string; nextSongId?: string; previousSongId?: string } = {};
  try {
    body = await req.json();
  } catch {
    /* cuerpo vacío */
  }

  const supabase = createClient(Deno.env.get("SUPABASE_URL") ?? "", serviceKey, {
    auth: { persistSession: false },
  });

  const [{ data: locutorRows }, { data: songRows }, { data: contextRow }, { data: sponsorRows }] =
    await Promise.all([
      supabase.from("locutores").select("*"),
      supabase
        .from("songs")
        .select("id, artist_id, title, genre, duration_sec, file_url, artist:artists(*)"),
      supabase.from("local_context").select("*").order("created_at", { ascending: false }).limit(1).maybeSingle(),
      supabase.from("sponsors").select("*").eq("is_active", true),
    ]);

  const locutores = (locutorRows ?? []) as Locutor[];
  const songs = (songRows ?? []) as unknown as Song[];
  const context = (contextRow ?? null) as LocalContext | null;
  const sponsors = (sponsorRows ?? []) as Sponsor[];

  if (!locutores.length) return json({ error: "No hay locutores configurados." }, 400);
  if (!songs.length) return json({ error: "No hay canciones cargadas." }, 400);

  const explicit = locutores.find((locutor) => locutor.id === body.locutorId);
  const scheduled = currentBlock();
  const locutor = explicit ?? locutores.find((item) => item.id === scheduled.locutorId) ?? locutores[0];
  const block = explicit ? blockForLocutor(locutor.id) : scheduled;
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

  const prompt = buildPrompt({ locutor, context, previousSong, nextSong, sponsor, block });
  const generated = await chat(systemPrompt(locutor), prompt, 30000);
  const text = generated ?? demoScript(locutor, nextSong, previousSong, context, sponsor, minute);

  let audioUrl: string | null = null;
  let mode: "live" | "demo" = "demo";

  const elevenKey = Deno.env.get("ELEVENLABS_API_KEY");
  const voiceId = locutor.elevenlabs_voice_id;
  if (elevenKey && voiceId && !voiceId.startsWith("REEMPLAZAR")) {
    try {
      const modelId = (Deno.env.get("ELEVENLABS_MODEL") ?? "eleven_multilingual_v2").trim();
      const isV3 = /^eleven_v3/i.test(modelId);
      const isV4 = /^eleven_v4/i.test(modelId);
      const rawStability = Number(locutor.voice_settings?.stability);
      const stability = Math.min(1, Math.max(0, Number.isFinite(rawStability) ? rawStability : 0.55));
      const v3Stability = stability < 0.25 ? 0.0 : stability <= 0.75 ? 0.5 : 1.0;
      const rawSim = Number(locutor.voice_settings?.similarity_boost ?? 0.75);
      const similarityBoost = Math.min(1, Math.max(0, Number.isFinite(rawSim) ? rawSim : 0.75));
      const rawStyle = Number(locutor.voice_settings?.style_exaggeration);
      const style = Math.min(1, Math.max(0, Number.isFinite(rawStyle) ? rawStyle : 0.12));
      const rawSpeed = Number(locutor.voice_settings?.speed ?? 1.0);
      const speed = Math.min(1.2, Math.max(0.7, Number.isFinite(rawSpeed) ? rawSpeed : 1.0));
      const speakerBoost = locutor.voice_settings?.use_speaker_boost ?? true;

      const voiceSettings = isV3
        ? { stability: v3Stability, similarity_boost: similarityBoost }
        : isV4
          ? { stability, similarity_boost: similarityBoost }
          : {
              stability,
              similarity_boost: similarityBoost,
              style,
              speed,
              use_speaker_boost: speakerBoost,
            };

      const res = await fetch(
        `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voiceId.trim())}?output_format=mp3_44100_128`,
        {
          method: "POST",
          headers: {
            "content-type": "application/json",
            accept: "audio/mpeg",
            "xi-api-key": elevenKey.trim(),
          },
          body: JSON.stringify({
            text,
            model_id: modelId,
            voice_settings: voiceSettings,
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
    locutor_id: locutor.id,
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
    locutor: locutor.id,
    hostName: locutor.name,
    text,
    audioUrl: stored.audio_url,
    mode: stored.mode,
    sponsor: sponsor?.name ?? null,
  });
});
