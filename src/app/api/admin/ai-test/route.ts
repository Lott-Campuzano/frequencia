/**
 * Diagnóstico en vivo 1-clic de la cadena completa de audio e IA (`POST /api/admin/ai-test`).
 *
 * Por qué existe:
 * - Las claves de OpenAI, ElevenLabs y Supabase Storage viven solo en el servidor.
 *   Cuando una voz falla en producción (por ejemplo, `HTTP 402` en una voz de pago
 *   de Voice Library, `HTTP 401` por clave mal copiada o fallo de subida al bucket),
 *   depurar a ciegas desde el navegador toma mucho tiempo.
 *
 * Cómo funciona y cuándo usarlo:
 * - Protegido con cookie de administrador (`guardAdmin`).
 * - Verifica en una sola llamada: (1) ping real de 12 tokens a OpenAI, (2) suscripción
 *   y síntesis real de las 4 voces en ElevenLabs en lotes de 2, (3) subida real con
 *   `Buffer` a `voice_segments` devolviendo un audio reproducible, y (4) `HEAD`/CORS
 *   sobre las canciones externas registradas.
 * - Úsalo después de configurar o rotar variables de entorno, cambiar Voice IDs en
 *   `/admin → Locutores` o activar `ELEVENLABS_MODEL=eleven_v3`.
 */
import { guardAdmin, json } from "@/lib/api";
import { requestElevenLabsMp3 } from "@/lib/elevenlabs";
import { listHosts, listSongs } from "@/lib/repo";
import { storeVoiceAudioDetailed } from "@/lib/storage";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

type CheckStatus = {
  ok: boolean;
  ms: number;
  detail: string;
  extra?: Record<string, unknown>;
};

async function testOpenAI(): Promise<CheckStatus> {
  const start = Date.now();
  const apiKey = process.env.OPENAI_API_KEY?.trim();
  if (!apiKey) {
    return { ok: false, ms: 0, detail: "Falta OPENAI_API_KEY en el servidor." };
  }
  const baseUrl = (process.env.OPENAI_BASE_URL || "https://api.openai.com/v1").trim().replace(/\/$/, "");
  const model = (process.env.OPENAI_MODEL || "gpt-4o-mini").trim();

  try {
    const res = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        max_tokens: 12,
        temperature: 0,
        messages: [{ role: "user", content: "Responde únicamente con la palabra OK." }],
      }),
      signal: AbortSignal.timeout(15000),
      cache: "no-store",
    });

    const ms = Date.now() - start;
    if (!res.ok) {
      const txt = (await res.text().catch(() => "")).slice(0, 220);
      return { ok: false, ms, detail: `HTTP ${res.status}: ${txt}` };
    }
    const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
    const reply = data.choices?.[0]?.message?.content?.trim() ?? "";
    return {
      ok: Boolean(reply),
      ms,
      detail: reply ? `Conectado (${model}) · respuesta: "${reply}"` : `HTTP 200 pero respuesta vacía (${model}).`,
    };
  } catch (err) {
    return {
      ok: false,
      ms: Date.now() - start,
      detail: `Error de red: ${err instanceof Error ? err.message : "desconocido"}`,
    };
  }
}

async function testElevenLabsAndStorage() {
  const start = Date.now();
  const apiKey = process.env.ELEVENLABS_API_KEY?.trim();
  const hosts = await listHosts();

  if (!apiKey) {
    return {
      elevenlabs: { ok: false, ms: 0, detail: "Falta ELEVENLABS_API_KEY en el servidor." },
      storage: { ok: false, ms: 0, detail: "Omitido (sin audio de prueba de ElevenLabs)." },
      voices: [] as { id: string; name: string; voiceId: string; ok: boolean; detail: string }[],
      sampleAudioUrl: null as string | null,
    };
  }

  let subInfo = "";
  try {
    const subRes = await fetch("https://api.elevenlabs.io/v1/user/subscription", {
      headers: { "xi-api-key": apiKey },
      signal: AbortSignal.timeout(8000),
      cache: "no-store",
    });
    if (subRes.ok) {
      const sub = (await subRes.json()) as {
        tier?: string;
        character_count?: number;
        character_limit?: number;
      };
      const used = sub.character_count ?? 0;
      const limit = sub.character_limit ?? 0;
      subInfo = `Plan: ${sub.tier ?? "desconocido"} · ${used}/${limit} caracteres`;
    } else {
      const errTxt = (await subRes.text().catch(() => "")).slice(0, 140);
      subInfo = `Subscription HTTP ${subRes.status}: ${errTxt}`;
    }
  } catch {
    /* opcional */
  }

  // Prueba real de síntesis TTS ("Al aire.", 8 caracteres por voz = ~32 chars totales)
  // en lotes de 2 para respetar el límite de concurrencia del plan Free de ElevenLabs.
  const voices: { id: string; name: string; voiceId: string; ok: boolean; detail: string }[] = [];
  let sampleBytes: Uint8Array | null = null;
  let sampleHostName = "";

  for (let i = 0; i < hosts.length; i += 2) {
    const batch = hosts.slice(i, i + 2);
    const batchResults = await Promise.all(
      batch.map(async (host) => {
        const vid = host.elevenlabs_voice_id?.trim() ?? "";
        if (!vid || /^(REEMPLAZAR|TU_|CAMBIAR|VOICE_ID)/i.test(vid)) {
          return {
            voice: { id: host.id, name: host.name, voiceId: vid, ok: false, detail: "Voice ID sin configurar" },
            bytes: null as Uint8Array | null,
          };
        }
        const res = await requestElevenLabsMp3({
          apiKey,
          voiceId: vid,
          text: "Al aire.",
          stability: host.voice_settings.stability,
          similarityBoost: host.voice_settings.similarity_boost ?? 0.75,
          style: host.voice_settings.style_exaggeration,
          speed: host.voice_settings.speed ?? 1.0,
          useSpeakerBoost: host.voice_settings.use_speaker_boost ?? true,
        });
        if (res.bytes) {
          return {
            voice: {
              id: host.id,
              name: host.name,
              voiceId: vid,
              ok: true,
              detail: `TTS OK (${res.bytes.byteLength} bytes)`,
            },
            bytes: res.bytes,
          };
        }
        return {
          voice: {
            id: host.id,
            name: host.name,
            voiceId: vid,
            ok: false,
            detail: res.error ?? "Fallo TTS",
          },
          bytes: null as Uint8Array | null,
        };
      }),
    );

    for (const item of batchResults) {
      voices.push(item.voice);
      if (!sampleBytes && item.bytes) {
        sampleBytes = item.bytes;
        sampleHostName = item.voice.name;
      }
    }
  }

  const ttsMs = Date.now() - start;
  const okCount = voices.filter((v) => v.ok).length;

  if (!sampleBytes) {
    const firstErr = voices.find((v) => !v.ok)?.detail ?? "Fallo TTS";
    return {
      elevenlabs: {
        ok: false,
        ms: ttsMs,
        detail: `${firstErr}${subInfo ? ` · ${subInfo}` : ""}`,
      },
      storage: { ok: false, ms: 0, detail: "Omitido porque ElevenLabs no devolvió audio." },
      voices,
      sampleAudioUrl: null as string | null,
    };
  }

  const storageStart = Date.now();
  const stored = await storeVoiceAudioDetailed(sampleBytes);
  const storageMs = Date.now() - storageStart;

  return {
    elevenlabs: {
      ok: okCount === hosts.length,
      ms: ttsMs,
      detail: `${okCount}/${hosts.length} voces listas (muestra de ${sampleHostName}: ${sampleBytes.byteLength} bytes)${subInfo ? ` · ${subInfo}` : ""}`,
    },
    storage: stored.url
      ? { ok: true, ms: storageMs, detail: `MP3 guardado y público en Storage (${stored.url})` }
      : { ok: false, ms: storageMs, detail: stored.error ?? "No se pudo subir MP3 a Storage." },
    voices,
    sampleAudioUrl: stored.url,
  };
}

async function testSongsUpstream() {
  const songs = (await listSongs(true)).slice(0, 6);
  const checked = await Promise.all(
    songs.map(async (song) => {
      if (!song.file_url || song.file_url.startsWith("/")) {
        return {
          id: song.id,
          title: song.title,
          ok: true,
          status: 200,
          contentType: "local",
          cors: true,
        };
      }
      try {
        const res = await fetch(song.file_url, {
          method: "HEAD",
          signal: AbortSignal.timeout(8000),
          cache: "no-store",
        });
        return {
          id: song.id,
          title: song.title,
          ok: res.ok,
          status: res.status,
          contentType: res.headers.get("content-type") ?? "sin header",
          cors: Boolean(res.headers.get("access-control-allow-origin")),
        };
      } catch {
        return {
          id: song.id,
          title: song.title,
          ok: false,
          status: 0,
          contentType: "error de red",
          cors: false,
        };
      }
    }),
  );
  return checked;
}

/**
 * POST /api/admin/ai-test — Prueba en vivo OpenAI, ElevenLabs (suscripción + 4 voces + TTS),
 * subida de audio a Supabase Storage y accesibilidad de canciones en Cloudflare R2.
 */
export async function POST(request: Request) {
  const denied = await guardAdmin(request);
  if (denied) return denied;

  const [openai, voiceCheck, songs] = await Promise.all([
    testOpenAI(),
    testElevenLabsAndStorage(),
    testSongsUpstream(),
  ]);

  return json({
    checkedAt: new Date().toISOString(),
    openai,
    elevenlabs: voiceCheck.elevenlabs,
    storage: voiceCheck.storage,
    voices: voiceCheck.voices,
    sampleAudioUrl: voiceCheck.sampleAudioUrl,
    songs,
  });
}
