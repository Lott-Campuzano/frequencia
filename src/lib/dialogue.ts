/**
 * Orquestador de diálogos entre dos locutores (`rutina_libre` e `interrupcion_cambio`).
 *
 * Por qué existe:
 * - En una radio automatizada, un monólogo aislado puede sentirse rígido. Un intercambio
 *   corto entre dos personajes con turnos rápidos y contexto real (clima, temas por
 *   identidad, dedicatorias y canción siguiente) hace que el corte suene a cabina real.
 *
 * Cómo funciona:
 * 1. Reúne contexto verificado (nunca inventa artistas, noticias ni patrocinadores).
 * 2. Pide un guion JSON estructurado por turnos a OpenAI (o LM Studio local; si no hay
 *    claves, cae a un guion demo determinista para que cualquiera pruebe el repo sin costo).
 * 3. Sanitiza cada turno y sintetiza las voces en ElevenLabs con concurrencia máxima de 2
 *    (límite real del plan gratuito para evitar `HTTP 429`), pasando `previous_text` y
 *    `next_text` para mantener la entonación natural entre réplicas.
 * 4. Empalma todos los clips MP3 en un solo archivo mediante `stitchMp3` (sin `ffmpeg`)
 *    y lo sube a Supabase Storage (o `public/voice/` en modo local).
 *
 * Cuándo se ejecuta:
 * - Automáticamente cada 3 canciones desde el reproductor (`POST /api/dialogue`).
 * - Al cambiar de locutor manualmente (`mode: "interrupcion_cambio"`).
 * - Al probar locutores manualmente desde `/admin → Locutores IA`.
 */
import { randomUUID } from "node:crypto";
import {
  extractApiError,
  modelSupportsAudioTags,
  requestElevenLabsMp3,
  sanitizeSpokenText,
} from "./elevenlabs";
import { mp3DurationSec, stitchMp3 } from "./audio-stitch";
import {
  buildDialogueSystemPrompt,
  buildDialogueUserPrompt,
  demoDialogue,
  DIALOGUE_JSON_SCHEMA,
  type DialoguePromptInput,
} from "./dialogue-prompt";
import {
  locutorForHost,
  locutorsFor,
} from "./locutors";
import { activeSponsor, resolveBlock, resolveBlockForHost, hostRotationSeed } from "./radio";
import { formatHostTopicForPrompt, getNextTopicForHost } from "./host-topics";
import {
  getLatestContext,
  listHosts,
  listSongs,
  listSponsors,
  nextPendingMessage,
  updateMessageStatus,
} from "./repo";
import { dialogueScriptSchema } from "./schemas";
import { storeVoiceAudio, storeVoiceAudioDetailed } from "./storage";
import type {
  DialogueLocutor,
  DialogueLocutorId,
  DialogueMode,
  DialogueResult,
  DialogueScript,
  DialogueTurn,
  HostId,
  SongWithArtist,
} from "./types";

const DEFAULT_OPENAI = "https://api.openai.com/v1";
const DEMO_STING = "/audio/station-sting.wav";

export type DialogueOptions = {
  mode: DialogueMode;
  hostId?: HostId;
  incoming?: DialogueLocutorId;
  outgoing?: DialogueLocutorId;
  nextSongId?: string;
  previousSongId?: string;
  topic?: string;
};

export type ScriptResult = {
  script: DialogueScript;
  mode: "live" | "demo";
  provider: "openai" | "lmstudio" | "demo";
  notice: string | null;
};

function cleanTts(raw: string): string {
  return sanitizeSpokenText(raw, { allowAudioTags: modelSupportsAudioTags() }).slice(0, 700);
}

function parseJson(raw: string): unknown {
  const withoutFence = raw.replace(/```(?:json)?/gi, "").replace(/```/g, "").trim();
  try {
    return JSON.parse(withoutFence);
  } catch {
    const start = withoutFence.indexOf("{");
    const end = withoutFence.lastIndexOf("}");
    if (start >= 0 && end > start) {
      try {
        return JSON.parse(withoutFence.slice(start, end + 1));
      } catch {
        return null;
      }
    }
    return null;
  }
}

async function callOpenAI(
  input: DialoguePromptInput,
): Promise<{ script: DialogueScript | null; error: string | null }> {
  const apiKey = process.env.OPENAI_API_KEY?.trim();
  if (!apiKey) return { script: null, error: "Falta OPENAI_API_KEY en el servidor." };
  const baseUrl = (process.env.OPENAI_BASE_URL || DEFAULT_OPENAI).trim();
  const model = (process.env.OPENAI_MODEL || "gpt-4o-mini").trim();
  const system = buildDialogueSystemPrompt(Boolean(input.allowAudioTags));
  const user = buildDialogueUserPrompt(input);
  const maxTokens = input.mode === "rutina_libre" ? 1400 : 600;

  const request = async (withSchema: boolean): Promise<Response> =>
    fetch(`${baseUrl.replace(/\/$/, "")}/chat/completions`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0.95,
        max_tokens: maxTokens,
        messages: [
          { role: "system", content: system },
          { role: "user", content: user },
        ],
        ...(withSchema
          ? {
              response_format: {
                type: "json_schema",
                json_schema: {
                  name: "dialogo_la_frequencia",
                  strict: true,
                  schema: DIALOGUE_JSON_SCHEMA,
                },
              },
            }
          : {}),
      }),
      signal: AbortSignal.timeout(30000),
      cache: "no-store",
    });

  try {
    let res = await request(true);
    if (!res.ok && (res.status === 400 || res.status === 404 || res.status === 422)) {
      res = await request(false);
    }
    if (!res.ok) {
      const detail = await extractApiError(res);
      console.error("OpenAI dialogue HTTP", res.status, detail);
      return { script: null, error: `OpenAI HTTP ${res.status}: ${detail}` };
    }
    const data = (await res.json()) as {
      choices?: { message?: { content?: string | null; refusal?: string | null } }[];
    };
    const message = data.choices?.[0]?.message;
    if (!message?.content || message.refusal) {
      return { script: null, error: message?.refusal || "Respuesta vacía de OpenAI." };
    }
    const parsed = parseJson(message.content);
    if (!parsed) return { script: null, error: "OpenAI no devolvió JSON válido para el diálogo." };
    const result = dialogueScriptSchema.safeParse(parsed);
    return result.success
      ? { script: result.data as DialogueScript, error: null }
      : { script: null, error: "El JSON de diálogo de OpenAI no cumplió el esquema esperado." };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "error de red";
    console.error("OpenAI dialogue error:", msg);
    return { script: null, error: `OpenAI error de conexión: ${msg}` };
  }
}

async function callLocalLlm(input: DialoguePromptInput): Promise<DialogueScript | null> {
  const url = process.env.LOCAL_LLM_URL?.trim();
  if (!url) return null;
  try {
    const res = await fetch(`${url.replace(/\/$/, "")}/chat/completions`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        model: (process.env.LOCAL_LLM_MODEL || "qwen3-8b").trim(),
        temperature: 0.9,
        max_tokens: input.mode === "rutina_libre" ? 1400 : 600,
        messages: [
          { role: "system", content: buildDialogueSystemPrompt(Boolean(input.allowAudioTags)) },
          { role: "user", content: buildDialogueUserPrompt(input) },
        ],
      }),
      signal: AbortSignal.timeout(20000),
      cache: "no-store",
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      choices?: { message?: { content?: string | null } }[];
    };
    const content = data.choices?.[0]?.message?.content;
    if (!content) return null;
    const parsed = parseJson(content);
    if (!parsed) return null;
    const result = dialogueScriptSchema.safeParse(parsed);
    return result.success ? (result.data as DialogueScript) : null;
  } catch {
    return null;
  }
}

function sanitizeScript(
  script: DialogueScript,
  mode: DialogueMode,
  locutors: DialogueLocutor[],
  incoming: DialogueLocutorId | null,
): DialogueTurn[] {
  const allowed = new Set(locutors.map((locutor) => locutor.id));
  const fallbackLocutor = locutors[1]?.id ?? locutors[0]?.id ?? "locutor_1";
  const maxTurns = mode === "rutina_libre" ? 16 : 8;

  const turns = script.turnos
    .map((turn) => ({
      ...turn,
      texto_tts: cleanTts(turn.texto_tts),
      locutor_id: allowed.has(turn.locutor_id) ? turn.locutor_id : fallbackLocutor,
      pausa_previa_ms: Math.max(-200, Math.min(700, Math.round(turn.pausa_previa_ms))),
    }))
    .filter((turn) => turn.texto_tts.length >= 2)
    .slice(0, maxTurns);

  if (turns.length < 2) return [];
  if (mode === "interrupcion_cambio" && incoming) {
    const hasIncoming = turns.some((turn) => turn.locutor_id === incoming);
    if (!hasIncoming) return [];
  }
  return turns;
}

export async function generateDialogueScript(
  input: DialoguePromptInput,
): Promise<ScriptResult> {
  let openaiError: string | null = null;
  if (process.env.OPENAI_API_KEY?.trim()) {
    const res = await callOpenAI(input);
    if (res.script) {
      return { script: res.script, mode: "live", provider: "openai", notice: null };
    }
    openaiError = res.error;
  }
  if (process.env.LOCAL_LLM_URL?.trim()) {
    const script = await callLocalLlm(input);
    if (script) return { script, mode: "live", provider: "lmstudio", notice: null };
  }
  return {
    script: demoDialogue(input),
    mode: "demo",
    provider: "demo",
    notice:
      openaiError ??
      "No se generó guion con OpenAI: se usó el guion demo local. Configura OPENAI_API_KEY para la versión completa.",
  };
}

async function synthesizeTurn(
  locutor: DialogueLocutor,
  text: string,
  previousText?: string,
  nextText?: string,
): Promise<{ bytes: Uint8Array | null; error: string | null }> {
  const apiKey = process.env.ELEVENLABS_API_KEY?.trim();
  if (!apiKey || !locutor.voiceConfigured) {
    return { bytes: null, error: `Voz no configurada para ${locutor.name}.` };
  }
  const result = await requestElevenLabsMp3({
    apiKey,
    voiceId: locutor.voiceId,
    text,
    stability: locutor.stability,
    similarityBoost: locutor.similarityBoost,
    style: locutor.style,
    speed: locutor.speed,
    useSpeakerBoost: locutor.useSpeakerBoost,
    previousText,
    nextText,
  });
  return { bytes: result.bytes, error: result.error };
}

async function mapLimit<T, R>(
  items: T[],
  limit: number,
  worker: (item: T, index: number) => Promise<R>,
): Promise<R[]> {
  const results = new Array<R>(items.length);
  let cursor = 0;
  const runners = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (cursor < items.length) {
      const index = cursor;
      cursor += 1;
      results[index] = await worker(items[index], index);
    }
  });
  await Promise.all(runners);
  return results;
}

function pickSong(
  songs: SongWithArtist[],
  id: string | undefined,
  fallbackSeed: number,
  excludeId?: string,
): SongWithArtist {
  const withArtist = songs.filter((song) => song.artist);
  const byId = id ? withArtist.find((song) => song.id === id) : undefined;
  if (byId) return byId;
  const pool = withArtist.filter((song) => song.id !== excludeId);
  const usable = pool.length ? pool : withArtist;
  return usable[Math.abs(fallbackSeed) % usable.length];
}

export async function generateDialogue(options: DialogueOptions): Promise<DialogueResult> {
  const [hosts, songs, context, sponsors] = await Promise.all([
    listHosts(),
    listSongs(true),
    getLatestContext(),
    listSponsors(),
  ]);

  if (!hosts.length) throw new Error("No hay hosts configurados.");
  if (!songs.some((song) => song.artist)) {
    throw new Error("No hay canciones con artista para generar el diálogo.");
  }

  const block = options.hostId ? resolveBlockForHost(hosts, options.hostId) : resolveBlock(hosts);
  const primaryHost = options.hostId ?? block.host.id;
  const mode = options.mode;

  let locutorIds: DialogueLocutorId[];
  if (mode === "interrupcion_cambio") {
    const incoming = options.incoming ?? locutorForHost(primaryHost);
    let outgoing = options.outgoing;
    if (!outgoing || outgoing === incoming) {
      outgoing = incoming === "locutor_1" ? "locutor_2" : "locutor_1";
    }
    locutorIds = [outgoing, incoming];
  } else {
    const primary = locutorForHost(primaryHost);
    const partner = primary === "locutor_1" ? "locutor_2" : "locutor_1";
    locutorIds = [primary, partner];
  }

  const locutors = locutorsFor([...new Set(locutorIds)], hosts);
  if (locutors.length < 2 && mode === "rutina_libre") {
    throw new Error("Faltan locutores configurados para el diálogo.");
  }

  const seed = hostRotationSeed(primaryHost, options.nextSongId ?? "dialogue");
  const nextSong = pickSong(songs, options.nextSongId, seed);
  const previousSong =
    pickSong(songs, options.previousSongId, seed + 31, nextSong.id) ?? nextSong;

  const listenerMessage = mode === "rutina_libre" ? await nextPendingMessage() : null;

  const LOCUTOR_TO_HOST: Record<DialogueLocutorId, HostId> = {
    locutor_1: "xander",
    locutor_2: "sari",
    locutor_3: "jai",
    locutor_4: "bry",
  };
  const activeHostIds = [...new Set(locutorIds.map((id) => LOCUTOR_TO_HOST[id]))];
  const topicLines = (
    await Promise.all(
      activeHostIds.map(async (hid) => {
        const topic = await getNextTopicForHost(hid).catch(() => null);
        return `[${hid.toUpperCase()}]\n${formatHostTopicForPrompt(topic, hid)}`;
      }),
    )
  ).join("\n\n");

  const promptInput: DialoguePromptInput = {
    mode,
    locutors:
      mode === "rutina_libre"
        ? locutors
        : locutorsFor([...new Set(locutorIds)], hosts),
    incoming: mode === "interrupcion_cambio" ? locutorIds[1] : null,
    outgoing: mode === "interrupcion_cambio" ? locutorIds[0] : null,
    nextSong,
    previousSong,
    context,
    sponsor: activeSponsor(sponsors, block),
    block,
    topic: options.topic,
    hostTopicsContext: topicLines,
    listenerMessage: listenerMessage
      ? { name: listenerMessage.name, message: listenerMessage.message }
      : null,
    minuteSeed: new Date().getMinutes(),
    allowAudioTags: modelSupportsAudioTags(),
  };

  const scriptResult = await generateDialogueScript(promptInput);
  const turns = sanitizeScript(
    { ...scriptResult.script, tipo_bloque: mode },
    mode,
    promptInput.locutors,
    promptInput.incoming,
  );

  const finalTurns =
    turns.length >= 2 ? turns : sanitizeScript(demoDialogue(promptInput), mode, promptInput.locutors, promptInput.incoming);

  if (!finalTurns.length) throw new Error("El guion de diálogo quedó vacío.");

  const locutorById = new Map(promptInput.locutors.map((locutor) => [locutor.id, locutor]));
  const missingVoice = finalTurns.some((turn) => {
    const locutor = locutorById.get(turn.locutor_id);
    return !locutor?.voiceConfigured;
  });
  const elevenlabsReady = Boolean(process.env.ELEVENLABS_API_KEY) && !missingVoice;

  const text = finalTurns
    .map((turn) => `${locutorById.get(turn.locutor_id)?.name ?? turn.locutor_id}: ${turn.texto_tts}`)
    .join("\n\n");

  const base = {
    id: randomUUID(),
    tipo_bloque: mode,
    script_mode: scriptResult.mode,
    provider: scriptResult.provider,
    text,
    turns: finalTurns,
    locutors: promptInput.locutors,
    incoming: promptInput.incoming,
    outgoing: promptInput.outgoing,
  };

  if (!elevenlabsReady) {
    const missing = [
      !process.env.ELEVENLABS_API_KEY ? "ELEVENLABS_API_KEY" : null,
      missingVoice ? "VOICE_ID_LOCUTOR_1/2/3/4" : null,
    ].filter(Boolean);
    return {
      ...base,
      mode: "demo",
      audioUrl: DEMO_STING,
      duration_sec: Math.round((text.length / 14) * 10) / 10,
      notice: `Voz demo: faltan ${missing.join(", ")}. El guion y los turnos sí se generaron.`,
    };
  }

  // ElevenLabs plan Free permite máximo 2 peticiones simultáneas (concurrency=4 dispara HTTP 429).
  // `previous_text` y `next_text` en ElevenLabs son para continuar la prosodia de UN MISMO
  // hablante en textos largos; pasar el texto incompleto del otro locutor distorsiona la cadencia.
  const audioResults = await mapLimit(finalTurns, 2, (turn, index) => {
    const locutor = locutorById.get(turn.locutor_id);
    if (!locutor) return Promise.resolve({ bytes: null, error: "Locutor no encontrado." });
    const prevTurn = index > 0 ? finalTurns[index - 1] : undefined;
    const nextTurn = index + 1 < finalTurns.length ? finalTurns[index + 1] : undefined;
    const prev = prevTurn?.locutor_id === turn.locutor_id ? prevTurn.texto_tts : undefined;
    const next = nextTurn?.locutor_id === turn.locutor_id ? nextTurn.texto_tts : undefined;
    return synthesizeTurn(locutor, turn.texto_tts, prev, next);
  });

  const failedTurn = audioResults.find((clip) => !clip.bytes);
  if (failedTurn) {
    return {
      ...base,
      mode: "demo",
      audioUrl: DEMO_STING,
      duration_sec: Math.round((text.length / 14) * 10) / 10,
      notice:
        failedTurn.error ??
        "ElevenLabs no devolvió audio para uno o más turnos. Se usa la cortinilla demo; revisa la clave, los Voice IDs y la cuota.",
    };
  }

  const clips = finalTurns.map((turn, index) => ({
    bytes: audioResults[index].bytes as Uint8Array,
    pauseMs: turn.pausa_previa_ms,
  }));

  const stitched = stitchMp3(clips);
  if (!stitched.byteLength) {
    return {
      ...base,
      mode: "demo",
      audioUrl: DEMO_STING,
      duration_sec: Math.round((text.length / 14) * 10) / 10,
      notice:
        "ElevenLabs devolvió audio que no se pudo empalmar. Se usa la cortinilla demo.",
    };
  }
  const storedFull = await storeVoiceAudioDetailed(stitched);
  const fullUrl = storedFull.url;

  if (!fullUrl) {
    return {
      ...base,
      mode: "demo",
      audioUrl: DEMO_STING,
      duration_sec: mp3DurationSec(stitched),
      notice:
        storedFull.error ??
        "El audio se generó pero no se pudo guardar. En producción configura Supabase Storage; en local revisa permisos de public/voice.",
    };
  }

  const clipUrls = await mapLimit(clips, 3, async (clip) => storeVoiceAudio(clip.bytes));
  const turnsWithAudio: DialogueTurn[] = finalTurns.map((turn, index) => ({
    ...turn,
    audio_url: clipUrls[index] ?? null,
    duration_sec: mp3DurationSec(clips[index].bytes),
  }));

  // La dedicatoria solo se marca leída si de verdad salió con voz al aire.
  if (listenerMessage) {
    await updateMessageStatus(listenerMessage.id, "read").catch(() => undefined);
  }

  return {
    ...base,
    mode: "live",
    audioUrl: fullUrl,
    duration_sec: mp3DurationSec(stitched),
    turns: turnsWithAudio,
    notice: scriptResult.notice,
  };
}
