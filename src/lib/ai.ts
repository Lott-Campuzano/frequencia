import type { Host } from "./types";
import type { PromptInput } from "./radio";
import { buildSegmentPrompt, segmentSystemPrompt, hostRotationSeed } from "./radio";
import { storeVoiceAudio } from "./storage";

const DEFAULT_OPENAI = "https://api.openai.com/v1";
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

async function callChat(
  baseUrl: string,
  apiKey: string | null,
  model: string,
  system: string,
  prompt: string,
  timeoutMs: number,
): Promise<string | null> {
  try {
    const res = await fetch(`${baseUrl.replace(/\/$/, "")}/chat/completions`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        ...(apiKey ? { authorization: `Bearer ${apiKey}` } : {}),
      },
      body: JSON.stringify({
        model,
        temperature: 0.9,
        max_tokens: 260,
        messages: [
          { role: "system", content: system },
          { role: "user", content: prompt },
        ],
      }),
      signal: AbortSignal.timeout(timeoutMs),
      cache: "no-store",
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    const text = data.choices?.[0]?.message?.content ?? "";
    return text ? cleanScript(text) : null;
  } catch {
    return null;
  }
}

function demoScript({ host, context, previousSong, nextSong, sponsor, minuteSeed = 0 }: PromptInput): string {
  const nextArtist = nextSong.artist;
  const prevArtist = previousSong.artist;
  const bio = (nextArtist?.bio_short ?? "").replace(/\s+/g, " ").trim();
  const city = nextArtist?.city ?? "la zona";
  const title = nextSong.title;
  const prevName = prevArtist?.name ?? "el artista anterior";
  const seed = hostRotationSeed(host.id, nextSong.id) + minuteSeed;
  const useNews = Boolean(context?.local_news) && seed % 2 === 0;
  const local = useNews
    ? `En las noticias de la zona: ${context?.local_news ?? ""}`
    : context?.weather_temp != null
      ? `Andamos a ${context.weather_temp} grados con ${(context.weather_condition ?? "clima variable").toLowerCase()}`
      : "";
  const localSentence = local ? `${local.charAt(0).toUpperCase()}${local.slice(1)}.` : "";
  const sponsorLine = sponsor
    ? ` Esto se puede gracias a ${sponsor.name}: ${sponsor.message_text}`
    : "";

  const variants: Record<Host["id"], string[]> = {
    xander: [
      `Wey, neta, se me fue el pedo con el horario otra vez. ${localSentence} Pero ya vámonos: viene "${title}" de ${nextArtist?.name ?? "un compa"} desde ${city}. ${bio} Y no me regañes, Sari, ya sé.${sponsorLine}`,
      `${localSentence} Mientras tanto te dejo "${title}", de ${nextArtist?.name ?? "un compa"} de ${city}. ${bio} Wey, neta, esta rola se merece que le subas.${sponsorLine}`,
      `Ya llegó el bloque, perdón por el desmadre. ${localSentence} Ahora suena "${title}", de ${nextArtist?.name ?? "un compa"} en ${city}. ${bio} Wey, neta, ponte audífonos y no me hagas caso.${sponsorLine}`,
    ],
    sari: [
      `A ver, escucha bien. ${localSentence} Ahora va "${title}", de ${nextArtist?.name ?? "un artista"} desde ${city}. ${bio} Y Xander, antes de tu bloque, recoge el desorden.${sponsorLine}`,
      `${localSentence} Te explico: después de ${prevName} viene "${title}", de ${nextArtist?.name ?? "un artista"} en ${city}. ${bio} A ver, escucha bien, no es casualidad que te pegue.${sponsorLine}`,
      `A ver, escucha bien: ${bio} Eso es lo que hay detrás de "${title}", de ${nextArtist?.name ?? "un artista"} en ${city}. ${localSentence}${sponsorLine}`,
    ],
    jai: [
      `Dato curioso: ${bio} Eso conecta con "${title}", de ${nextArtist?.name ?? "un artista"} desde ${city}. ${localSentence}${sponsorLine}`,
      `${localSentence} Y hablando de datos: "${title}" viene de ${nextArtist?.name ?? "un artista"} en ${city}. ${bio} Dato curioso, el sonido local siempre tuvo más historia de la que parece.${sponsorLine}`,
      `Dato curioso: después de ${prevName}, viene ${nextArtist?.name ?? "un artista"} con "${title}". ${bio} Es de ${city}. ${localSentence}${sponsorLine}`,
    ],
    bry: [
      `Mira, te lo digo en corto: ${bio} Por eso va "${title}", de ${nextArtist?.name ?? "un artista"} en ${city}. ${localSentence}${sponsorLine}`,
      `${localSentence} Y como las plantas: si una rola no es real, se muere. "${title}" de ${nextArtist?.name ?? "un artista"} en ${city} es real. ${bio} Mira, te lo digo en corto.${sponsorLine}`,
      `Mira, te lo digo en corto: ${nextArtist?.name ?? "este artista"} es de ${city} y trae "${title}". ${bio} ${localSentence}${sponsorLine}`,
    ],
  };

  const options = variants[host.id] ?? variants.xander;
  const pick = options[Math.abs(seed) % options.length];
  return cleanScript(pick);
}

export type ScriptResult = {
  text: string;
  mode: "live" | "demo";
  provider: "openai" | "lmstudio" | "demo";
};

export async function generateScript(input: PromptInput): Promise<ScriptResult> {
  const prompt = buildSegmentPrompt(input);
  const system = segmentSystemPrompt(input.host);

  if (process.env.OPENAI_API_KEY) {
    const text = await callChat(
      process.env.OPENAI_BASE_URL || DEFAULT_OPENAI,
      process.env.OPENAI_API_KEY,
      process.env.OPENAI_MODEL || "gpt-4o-mini",
      system,
      prompt,
      30000,
    );
    if (text) return { text, mode: "live", provider: "openai" };
  }

  if (process.env.LOCAL_LLM_URL) {
    const text = await callChat(
      process.env.LOCAL_LLM_URL,
      null,
      process.env.LOCAL_LLM_MODEL || "qwen3-8b",
      system,
      prompt,
      6000,
    );
    if (text) return { text, mode: "live", provider: "lmstudio" };
  }

  return { text: demoScript(input), mode: "demo", provider: "demo" };
}

export type TtsResult = {
  audioUrl: string | null;
  mode: "live" | "demo";
};

export async function synthesizeVoice(text: string, host: Host): Promise<TtsResult> {
  const apiKey = process.env.ELEVENLABS_API_KEY;
  const voiceId = host.elevenlabs_voice_id;

  if (!apiKey || !voiceId || voiceId.startsWith("REEMPLAZAR")) {
    return { audioUrl: DEMO_STING, mode: "demo" };
  }

  try {
    const res = await fetch(
      `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voiceId)}?output_format=mp3_44100_128`,
      {
        method: "POST",
        headers: {
          "content-type": "application/json",
          accept: "audio/mpeg",
          "xi-api-key": apiKey,
        },
        body: JSON.stringify({
          text,
          model_id: process.env.ELEVENLABS_MODEL || "eleven_multilingual_v2",
          voice_settings: {
            stability: host.voice_settings.stability,
            similarity_boost: 0.75,
            style: host.voice_settings.style_exaggeration,
            use_speaker_boost: true,
          },
        }),
        signal: AbortSignal.timeout(45000),
        cache: "no-store",
      },
    );

    if (!res.ok) return { audioUrl: DEMO_STING, mode: "demo" };
    const contentType = res.headers.get("content-type") ?? "";
    if (!contentType.includes("audio")) return { audioUrl: DEMO_STING, mode: "demo" };

    const bytes = await res.arrayBuffer();
    if (bytes.byteLength < 1000) return { audioUrl: DEMO_STING, mode: "demo" };
    const url = await storeVoiceAudio(bytes);
    return url ? { audioUrl: url, mode: "live" } : { audioUrl: DEMO_STING, mode: "demo" };
  } catch {
    return { audioUrl: DEMO_STING, mode: "demo" };
  }
}
