/**
 * Cliente HTTP puro (sin dependencias externas) para ElevenLabs TTS,
 * sanitizador de texto hablado (elimina onomatopeyas robóticas como "jajaja"
 * o "*cof*") y extracción de errores de APIs (OpenAI / ElevenLabs).
 */

/**
 * Limpia muletillas textuales que ElevenLabs v2 pronuncia de forma robótica
 * ("jajaja", "pfff", "*cof*", "mmmjum", "nmms") manteniendo el ritmo hablado
 * natural en español mexicano.
 */
export function sanitizeSpokenText(raw: string): string {
  return raw
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/\[[^\]]*\]/g, " ")
    .replace(/\([^)]*(?:risa|ríe|rie|pausa|tos|cof|suspiro|silencio)[^)]*\)/gi, " ")
    .replace(/\*[^*]{1,40}\*/g, " ")
    .replace(/[_#]/g, "")
    .replace(/\b(?:ja|je|ji|jo|ha){2,}[a-z]*\b/gi, "")
    .replace(/\bp+f{2,}[a-z]*\b/gi, "")
    .replace(/\bmmm+j?u?m?\b/gi, "")
    .replace(/\buh+m*\b/gi, "")
    .replace(/\bnmms\b/gi, "no manches")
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
  const modelId = (
    options.modelId ||
    process.env.ELEVENLABS_MODEL ||
    "eleven_multilingual_v2"
  ).trim();
  const url = `${base}/v1/text-to-speech/${encodeURIComponent(
    options.voiceId.trim(),
  )}?output_format=mp3_44100_128`;
  const retryDelay = options.retryDelayMs ?? 900;

  const isV4 = /^eleven_v4/i.test(modelId);
  const clampedStability = Math.min(1, Math.max(0, Number(options.stability) || 0.55));
  const clampedSimilarity = Math.min(1, Math.max(0, Number(options.similarityBoost ?? 0.75)));
  const clampedStyle = Math.min(1, Math.max(0, Number(options.style) || 0));
  const clampedSpeed = Math.min(1.2, Math.max(0.7, Number(options.speed ?? 1.0) || 1.0));
  const speakerBoost = options.useSpeakerBoost ?? true;

  const voiceSettings = isV4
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
