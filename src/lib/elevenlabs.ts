/**
 * Cliente HTTP puro (sin dependencias externas) para ElevenLabs TTS y extracción
 * de mensajes de error de APIs (OpenAI / ElevenLabs).
 */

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
        body: JSON.stringify({
          text: options.text,
          model_id: modelId,
          voice_settings: {
            stability: Math.min(1, Math.max(0, Number(options.stability) || 0.5)),
            similarity_boost: options.similarityBoost ?? 0.75,
            style: Math.min(1, Math.max(0, Number(options.style) || 0)),
            use_speaker_boost: true,
          },
        }),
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
