/**
 * Cliente HTTP puro (sin dependencias externas) para ElevenLabs TTS,
 * sanitizador de texto hablado (compatible con v2 y audio tags nativos de v3/v4)
 * y extracción de errores de APIs (OpenAI / ElevenLabs).
 */

const ALLOWED_AUDIO_TAGS = new Set([
  "laughs",
  "chuckles",
  "scoffs",
  "sighs",
  "snorts",
  "giggles",
  "exhales",
  "sarcastic",
  "whispering",
  "whispers",
]);

/** Devuelve el modelo ElevenLabs activo (por defecto eleven_multilingual_v2). */
export function activeElevenLabsModel(override?: string): string {
  return (override || process.env.ELEVENLABS_MODEL || "eleven_multilingual_v2").trim();
}

/**
 * ElevenLabs v3 y v4 soportan audio tags reales en corchetes como [scoffs]
 * (tronar la boca / incredulidad), [sighs] (fastidio) y [chuckles]/[laughs]
 * (risa burlona natural). En v2 esos corchetes se leen mal y deben quitarse.
 */
export function modelSupportsAudioTags(modelId?: string): boolean {
  return /^eleven_v[34]/i.test(activeElevenLabsModel(modelId));
}

/**
 * Limpia muletillas que ElevenLabs lee de forma robótica ("jajaja", "pfff",
 * "*cof*", "mmmjum", "nmms") manteniendo el habla natural en español mexicano
 * (incluyendo "güey", "ora", "no mames", etc.).
 * Si `allowAudioTags` es true (modelos eleven_v3/v4), conserva únicamente los
 * audio tags oficiales permitidos ([scoffs], [sighs], [chuckles], [laughs], [snorts]).
 */
export function sanitizeSpokenText(
  raw: string,
  options?: { allowAudioTags?: boolean },
): string {
  const allowTags = options?.allowAudioTags ?? false;

  const withHandledBrackets = raw
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/\[([^\]]{1,40})\]/g, (_match, inner: string) => {
      const tag = inner.trim().toLowerCase();
      if (allowTags && ALLOWED_AUDIO_TAGS.has(tag)) {
        return `[${tag}]`;
      }
      // En v2, si se coló [scoffs], lo convertimos a una interjección hablada natural
      if (!allowTags && tag === "scoffs") {
        return "Ash,";
      }
      return " ";
    });

  return withHandledBrackets
    .replace(/\([^)]*(?:risa|ríe|rie|pausa|tos|cof|suspiro|silencio|truena|boca)[^)]*\)/gi, " ")
    .replace(/\*[^*]{1,40}\*/g, " ")
    .replace(/[_#]/g, "")
    .replace(/\b(?:ja|je|ji|jo|ha){2,}[a-z]*\b/gi, "")
    .replace(/\bp+f{2,}[a-z]*\b/gi, "")
    .replace(/\bmmm+j?u?m?\b/gi, "")
    .replace(/\buh+m*\b/gi, "")
    .replace(/\bnmms\b/gi, "no mames")
    .replace(/\bxd+\b/gi, "")
    .replace(/^["'“”]+|["'“”]+$/g, "")
    .replace(/\s+([,.;:!?])/g, "$1")
    .replace(/([,.;:])\s*([,.;:])+/g, "$1 ")
    .replace(/^[,.;:\s—-]+/, "")
    .replace(/\s+/g, " ")
    .trim();
}

export async function extractApiError(res: Response): Promise<string> {
  try {
    const raw = await res.text();
    try {
      const parsed = JSON.parse(raw) as {
        error?: { message?: string } | string;
        detail?: { message?: string; status?: string } | string;
        message?: string;
      };
      if (typeof parsed.detail === "string" && parsed.detail) return parsed.detail.slice(0, 220);
      if (parsed.detail && typeof parsed.detail === "object") {
        const msg = parsed.detail.message || parsed.detail.status;
        if (msg) return msg.slice(0, 220);
      }
      if (typeof parsed.error === "string" && parsed.error) return parsed.error.slice(0, 220);
      if (parsed.error && typeof parsed.error === "object" && parsed.error.message) {
        return parsed.error.message.slice(0, 220);
      }
      if (parsed.message) return parsed.message.slice(0, 220);
    } catch {
      /* texto plano */
    }
    return raw.replace(/\s+/g, " ").trim().slice(0, 180) || `HTTP ${res.status}`;
  } catch {
    return `HTTP ${res.status}`;
  }
}

export async function requestElevenLabsMp3(options: {
  apiKey: string;
  voiceId: string;
  text: string;
  stability: number;
  similarityBoost?: number;
  style: number;
  speed?: number;
  useSpeakerBoost?: boolean;
  previousText?: string;
  nextText?: string;
  modelId?: string;
  baseUrl?: string;
  retryDelayMs?: number;
}): Promise<{ bytes: Uint8Array | null; error: string | null; status?: number }> {
  const base = (options.baseUrl || "https://api.elevenlabs.io").replace(/\/$/, "");
  const modelId = activeElevenLabsModel(options.modelId);
  const url = `${base}/v1/text-to-speech/${encodeURIComponent(
    options.voiceId.trim(),
  )}?output_format=mp3_44100_128`;
  const retryDelay = options.retryDelayMs ?? 900;

  const isV3 = /^eleven_v3/i.test(modelId);
  const isV4 = /^eleven_v4/i.test(modelId);
  const clampedStability = Math.min(1, Math.max(0, Number(options.stability) || 0.55));
  const clampedSimilarity = Math.min(1, Math.max(0, Number(options.similarityBoost ?? 0.75)));
  const clampedStyle = Math.min(1, Math.max(0, Number(options.style) || 0));
  const clampedSpeed = Math.min(1.2, Math.max(0.7, Number(options.speed ?? 1.0) || 1.0));
  const speakerBoost = options.useSpeakerBoost ?? true;

  // ElevenLabs v3 exige valores discretos de stability (0.0 Creative / 0.5 Natural / 1.0 Robust)
  // y ni v3 ni v4 aceptan style/use_speaker_boost.
  const v3Stability = clampedStability < 0.25 ? 0.0 : clampedStability <= 0.75 ? 0.5 : 1.0;

  const voiceSettings = isV3
    ? {
        stability: v3Stability,
        similarity_boost: clampedSimilarity,
      }
    : isV4
      ? {
          stability: clampedStability,
          similarity_boost: clampedSimilarity,
        }
      : {
          stability: clampedStability,
          similarity_boost: clampedSimilarity,
          style: clampedStyle,
          speed: clampedSpeed,
          use_speaker_boost: speakerBoost,
        };

  const payload: Record<string, unknown> = {
    text: options.text,
    model_id: modelId,
    voice_settings: voiceSettings,
  };
  if (options.previousText?.trim()) {
    payload.previous_text = options.previousText.trim().slice(0, 300);
  }
  if (options.nextText?.trim()) {
    payload.next_text = options.nextText.trim().slice(0, 300);
  }

  let lastError = "Error desconocido en ElevenLabs.";
  let lastStatus: number | undefined;

  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          accept: "audio/mpeg",
          "xi-api-key": options.apiKey.trim(),
        },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(45000),
        cache: "no-store",
      });

      lastStatus = res.status;
      if (res.ok) {
        const contentType = res.headers.get("content-type") ?? "";
        if (!contentType.includes("audio") && !contentType.includes("octet-stream")) {
          lastError = `ElevenLabs devolvió Content-Type inesperado (${contentType || "vacío"}).`;
          return { bytes: null, error: lastError, status: res.status };
        }
        const raw = new Uint8Array(await res.arrayBuffer());
        if (raw.byteLength < 512) {
          lastError = `ElevenLabs devolvió audio demasiado corto (${raw.byteLength} bytes).`;
          return { bytes: null, error: lastError, status: res.status };
        }
        return { bytes: raw, error: null, status: res.status };
      }

      const detail = await extractApiError(res);
      lastError = `ElevenLabs HTTP ${res.status}: ${detail}`;
      console.error(`ElevenLabs TTS failed (attempt ${attempt + 1}):`, lastError);

      // Reintenta una vez solo si es saturación temporal (429) o error 5xx.
      if ((res.status === 429 || res.status >= 500) && attempt === 0) {
        await new Promise((resolve) => setTimeout(resolve, retryDelay));
        continue;
      }
      return { bytes: null, error: lastError, status: res.status };
    } catch (err) {
      const msg = err instanceof Error ? err.message : "error de red";
      lastError = `ElevenLabs error de conexión: ${msg}`;
      console.error(`ElevenLabs TTS exception (attempt ${attempt + 1}):`, lastError);
      if (attempt === 0) {
        await new Promise((resolve) => setTimeout(resolve, Math.min(retryDelay, 700)));
        continue;
      }
      return { bytes: null, error: lastError };
    }
  }

  return { bytes: null, error: lastError, status: lastStatus };
}
