/**
 * Generación de guion y síntesis de voz para cortes individuales de un solo locutor.
 *
 * Por qué tiene una cascada de tres niveles (`OpenAI → LM Studio → demo`):
 * - Queremos que cualquier persona pueda clonar el repositorio y levantar la estación
 *   en segundos sin pagar APIs. Si existe `OPENAI_API_KEY`, genera guiones en vivo;
 *   si no existe pero hay un servidor local (`LOCAL_LLM_URL`, por ejemplo LM Studio),
 *   lo intenta; y si ambos faltan o fallan, construye un texto demo determinista
 *   usando únicamente datos reales (`bio_short` y `local_context`) sin inventar nada.
 * - De igual forma, `synthesizeVoice` usa ElevenLabs cuando hay clave y Voice ID
 *   válidos, o cae al sting local (`/audio/station-sting.wav`) devolviendo el motivo
 *   exacto para que pueda diagnosticarse desde `/admin`.
 *
 * Cuándo se usa:
 * - Como respaldo de `/api/dialogue` cuando solo se requiere un locutor o cuando
 *   alguien prueba un host específico desde `/admin → Locutores` (`POST /api/admin/segment`).
 */
import type { Host } from "./types";
import type { PromptInput } from "./radio";
import { buildSegmentPrompt, segmentSystemPrompt, hostRotationSeed } from "./radio";
import {
  extractApiError,
  modelSupportsAudioTags,
  requestElevenLabsMp3,
  sanitizeSpokenText,
} from "./elevenlabs";
import { storeVoiceAudioDetailed } from "./storage";

export { requestElevenLabsMp3 };

const DEFAULT_OPENAI = "https://api.openai.com/v1";
const DEMO_STING = "/audio/station-sting.wav";

function cleanScript(raw: string): string {
  return sanitizeSpokenText(raw, { allowAudioTags: modelSupportsAudioTags() }).slice(0, 950);
}

async function callChat(
  baseUrl: string,
  apiKey: string | null,
  model: string,
  system: string,
  prompt: string,
  timeoutMs: number,
): Promise<{ text: string | null; error: string | null }> {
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
        max_tokens: 360,
        messages: [
          { role: "system", content: system },
          { role: "user", content: prompt },
        ],
      }),
      signal: AbortSignal.timeout(timeoutMs),
      cache: "no-store",
    });
    if (!res.ok) {
      const detail = await extractApiError(res);
      console.error(`OpenAI/LLM HTTP ${res.status}:`, detail);
      return { text: null, error: `OpenAI HTTP ${res.status}: ${detail}` };
    }
    const data = (await res.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    const text = data.choices?.[0]?.message?.content ?? "";
    return text ? { text: cleanScript(text), error: null } : { text: null, error: "Respuesta vacía de OpenAI." };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "error de red";
    console.error("OpenAI/LLM request failed:", msg);
    return { text: null, error: `OpenAI error de conexión: ${msg}` };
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
      `¡Changos!, neta se me fue el avión con el horario otra vez por quedarme leyendo historias de desarrollo de videojuegos. ${localSentence} Pero ya vámonos: viene "${title}" de ${nextArtist?.name ?? "un compa"} desde ${city}. ${bio} Y no me regañes, Sari, ya sé.${sponsorLine}`,
      `${localSentence} Mientras tanto te dejo "${title}", de ${nextArtist?.name ?? "un compa"} de ${city}. ${bio} ¡Órale!, esta rola se merece que le subas.${sponsorLine}`,
      `Ya llegó el bloque, perdón por el relajo con los cables. ${localSentence} Ahora suena "${title}", de ${nextArtist?.name ?? "un compa"} en ${city}. ${bio} ¡Chispas!, ponte audífonos y disfruta.${sponsorLine}`,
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
  error?: string | null;
};

export async function generateScript(input: PromptInput): Promise<ScriptResult> {
  const prompt = buildSegmentPrompt(input);
  const system = segmentSystemPrompt(input.host);
  let lastError: string | null = null;

  const openaiKey = process.env.OPENAI_API_KEY?.trim();
  if (openaiKey) {
    const res = await callChat(
      (process.env.OPENAI_BASE_URL || DEFAULT_OPENAI).trim(),
      openaiKey,
      (process.env.OPENAI_MODEL || "gpt-4o-mini").trim(),
      system,
      prompt,
      30000,
    );
    if (res.text) return { text: res.text, mode: "live", provider: "openai", error: null };
    lastError = res.error;
  }

  const localUrl = process.env.LOCAL_LLM_URL?.trim();
  if (localUrl) {
    const res = await callChat(
      localUrl,
      null,
      (process.env.LOCAL_LLM_MODEL || "qwen3-8b").trim(),
      system,
      prompt,
      6000,
    );
    if (res.text) return { text: res.text, mode: "live", provider: "lmstudio", error: null };
    lastError = res.error ?? lastError;
  }

  return { text: demoScript(input), mode: "demo", provider: "demo", error: lastError };
}

export type TtsResult = {
  audioUrl: string | null;
  mode: "live" | "demo";
  error?: string | null;
};

export async function synthesizeVoice(text: string, host: Host): Promise<TtsResult> {
  const apiKey = process.env.ELEVENLABS_API_KEY?.trim();
  const voiceId = host.elevenlabs_voice_id?.trim();

  if (!apiKey) {
    return { audioUrl: DEMO_STING, mode: "demo", error: "Falta ELEVENLABS_API_KEY en el servidor." };
  }
  if (!voiceId || /^(REEMPLAZAR|TU_|CAMBIAR|VOICE_ID)/i.test(voiceId)) {
    return { audioUrl: DEMO_STING, mode: "demo", error: `Falta Voice ID real para ${host.name}.` };
  }

  const tts = await requestElevenLabsMp3({
    apiKey,
    voiceId,
    text,
    stability: host.voice_settings.stability,
    similarityBoost: host.voice_settings.similarity_boost ?? 0.75,
    style: host.voice_settings.style_exaggeration,
    speed: host.voice_settings.speed ?? 1.0,
    useSpeakerBoost: host.voice_settings.use_speaker_boost ?? true,
  });

  if (!tts.bytes) {
    return { audioUrl: DEMO_STING, mode: "demo", error: tts.error };
  }

  const stored = await storeVoiceAudioDetailed(tts.bytes);
  if (!stored.url) {
    return {
      audioUrl: DEMO_STING,
      mode: "demo",
      error: stored.error ?? "No se pudo guardar el MP3 de voz en Storage.",
    };
  }
  return { audioUrl: stored.url, mode: "live", error: null };
}
