/**
 * Orquestador de diálogos naturales entre dos locutores conectados en llamada desde casa (v3.0.0).
 *
 * - Respeta el kill switch de emergencia (`emergency_state.voice_ai_enabled`).
 * - Usa circuit breakers (`withResilience`) para degradar a cortinilla demo sin
 *   romper la música si OpenAI o ElevenLabs fallan.
 * - Soporta locutores dinámicos (fundadores + invitados creados desde `/admin`).
 * - Integra efectos domésticos cotidianos (`desk_drop`, `signal_glitch`, `dog_bark`,
 *   `home_interruption`) en el guion y en el empalme MP3 seguro (`stitchMp3`).
 */
import { randomUUID } from "node:crypto";
import { getActiveSessionStatus } from "./active-sessions";
import { mp3DurationSec, stitchMp3, type StitchClip } from "./audio-stitch";
import {
  buildDialogueSystemPrompt,
  buildDialogueUserPrompt,
  demoDialogue,
  DIALOGUE_JSON_SCHEMA,
  type DialoguePromptInput,
} from "./dialogue-prompt";
import { loadDomesticSfxMp3, pickDomesticSfxForBlock } from "./domestic-sfx";
import {
  activeElevenLabsModel,
  modelSupportsAudioTags,
  requestElevenLabsMp3,
  sanitizeSpokenText,
} from "./elevenlabs";
import {
  formatLocutorTopicForPrompt,
  getNextTopicForLocutor,
} from "./locutor-topics";
import {
  buildDialogueLocutors,
  dialogueIdForLocutor,
  isUsableVoiceId,
  locutorIdFromDialogueId,
  selectDialogueLocutors,
} from "./locutors";
import { pickRecycledClip, storeRecyclableVoiceClip } from "./r2-clips";
import {
  activeSponsor,
  locutorRotationSeed,
  resolveBlock,
  resolveBlockForLocutor,
} from "./radio";
import {
  getEmergencyState,
  getLatestContext,
  listLocutores,
  listSongs,
  listSponsors,
  nextPendingMessage,
  updateMessageStatus,
} from "./repo";
import { withResilience } from "./resilience";
import { dialogueScriptSchema } from "./schemas";
import type {
  DialogueLocutor,
  DialogueLocutorId,
  DialogueMode,
  DialogueResult,
  DialogueScript,
  DialogueTurn,
  DomesticSfxKind,
  LocutorId,
  SongWithArtist,
  VoiceClipKind,
} from "./types";

const DEMO_STING = "/audio/radio-demo.wav";

export type DialogueOptions = {
  mode: DialogueMode;
  locutorId?: LocutorId;
  incoming?: DialogueLocutorId;
  outgoing?: DialogueLocutorId;
  nextSongId?: string;
  previousSongId?: string;
  topic?: string;
  sessionId?: string;
  bypassSessionCheck?: boolean;
  clipKind?: VoiceClipKind;
};

async function callOpenAiDialogue(
  input: DialoguePromptInput,
): Promise<{ script: DialogueScript; provider: "openai" | "lmstudio" } | null> {
  const localUrl = (process.env.LOCAL_LLM_URL ?? "").trim();
  const openaiKey = (process.env.OPENAI_API_KEY ?? "").trim();
  const endpoint = localUrl || (openaiKey ? "https://api.openai.com/v1/chat/completions" : "");
  if (!endpoint) return null;

  const model = localUrl
    ? (process.env.LOCAL_LLM_MODEL ?? "local-model").trim()
    : (process.env.OPENAI_MODEL ?? "gpt-4o-mini").trim();

  const headers: Record<string, string> = { "content-type": "application/json" };
  if (!localUrl && openaiKey) headers.authorization = `Bearer ${openaiKey}`;

  const body: Record<string, unknown> = {
    model,
    temperature: 0.85,
    max_tokens: 900,
    messages: [
      { role: "system", content: buildDialogueSystemPrompt(Boolean(input.allowAudioTags)) },
      { role: "user", content: buildDialogueUserPrompt(input) },
    ],
  };

  if (!localUrl) {
    body.response_format = {
      type: "json_schema",
      json_schema: {
        name: "dialogue_script",
        strict: true,
        schema: DIALOGUE_JSON_SCHEMA,
      },
    };
  }

  const res = await fetch(endpoint, {
    method: "POST",
    headers,
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`LLM HTTP ${res.status}`);

  const payload = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const content = payload.choices?.[0]?.message?.content?.trim();
  if (!content) return null;

  const jsonStart = content.indexOf("{");
  const jsonEnd = content.lastIndexOf("}");
  if (jsonStart < 0 || jsonEnd <= jsonStart) return null;

  const parsed = dialogueScriptSchema.safeParse(JSON.parse(content.slice(jsonStart, jsonEnd + 1)));
  if (!parsed.success) return null;

  return {
    script: parsed.data,
    provider: localUrl ? "lmstudio" : "openai",
  };
}

function sanitizeTurns(
  script: DialogueScript,
  locutors: DialogueLocutor[],
  allowAudioTags: boolean,
): DialogueTurn[] {
  const validIds = new Set(locutors.map((l) => l.id));
  const fallbackId = locutors[0]?.id ?? "locutor_1";

  return script.turnos
    .slice(0, 14)
    .map((turn, idx) => {
      const id = validIds.has(turn.locutor_id)
        ? turn.locutor_id
        : locutors[idx % locutors.length]?.id ?? fallbackId;
      const text = sanitizeSpokenText(turn.texto_tts, { allowAudioTags });
      return {
        locutor_id: id,
        texto_tts: text,
        pausa_previa_ms: idx === 0 ? 0 : Math.min(500, Math.max(-200, Math.round(turn.pausa_previa_ms))),
        efecto_ambiente: turn.efecto_ambiente ?? null,
      };
    })
    .filter((t) => t.texto_tts.length >= 2);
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
      const idx = cursor;
      cursor += 1;
      results[idx] = await worker(items[idx], idx);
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
  const [emergency, locutores, songs, context, sponsors] = await Promise.all([
    getEmergencyState(),
    listLocutores(false),
    listSongs(true),
    getLatestContext(),
    listSponsors(),
  ]);

  if (!locutores.length) throw new Error("No hay locutores activos configurados.");
  if (!songs.some((song) => song.artist)) {
    throw new Error("No hay canciones con artista para generar el diálogo.");
  }

  const block = options.locutorId
    ? resolveBlockForLocutor(locutores, options.locutorId)
    : resolveBlock(locutores);
  const primaryLocutorId = options.locutorId ?? block.locutor.id;
  const mode = options.mode;

  const allDialogueLocutors = buildDialogueLocutors(locutores);
  const primaryDialogueId = dialogueIdForLocutor(primaryLocutorId);

  let dialogueIds: DialogueLocutorId[];
  if (mode === "interrupcion_cambio") {
    const incoming = options.incoming ?? primaryDialogueId;
    let outgoing = options.outgoing;
    if (!outgoing || outgoing === incoming) {
      const other = allDialogueLocutors.find((l) => l.id !== incoming);
      outgoing = other?.id ?? incoming;
    }
    dialogueIds = [outgoing, incoming];
  } else {
    const partner = allDialogueLocutors.find((l) => l.id !== primaryDialogueId);
    dialogueIds = partner ? [primaryDialogueId, partner.id] : [primaryDialogueId];
  }

  const activeLocutors = selectDialogueLocutors([...new Set(dialogueIds)], locutores);
  const effectiveLocutors = activeLocutors.length ? activeLocutors : allDialogueLocutors.slice(0, 2);

  // Regla estricta v3.1.0: sin sesiones activas de oyentes, se pausa la generación de voz
  if (!options.bypassSessionCheck) {
    const sessionStatus = await getActiveSessionStatus();
    if (!sessionStatus.hasActiveListeners) {
      return {
        id: randomUUID(),
        tipo_bloque: mode,
        mode: "demo",
        script_mode: "demo",
        provider: "demo",
        audioUrl: null,
        duration_sec: 0,
        text: "",
        turns: [],
        locutors: effectiveLocutors,
        incoming: mode === "interrupcion_cambio" ? dialogueIds[1] ?? null : null,
        outgoing: mode === "interrupcion_cambio" ? dialogueIds[0] ?? null : null,
        ambientEffects: [],
        pausedIdle: true,
        recycled: false,
        notice: "Estación en pausa de voz: sin sesiones activas de oyentes.",
      };
    }
  }

  const seed = locutorRotationSeed(primaryLocutorId, options.nextSongId ?? "dialogue");
  const nextSong = pickSong(songs, options.nextSongId, seed);
  const previousSong = pickSong(songs, options.previousSongId, seed + 31, nextSong.id) ?? nextSong;
  const listenerMessage = mode === "rutina_libre" ? await nextPendingMessage() : null;
  const ambientEffect = pickDomesticSfxForBlock(mode, seed);

  const clipKind: VoiceClipKind =
    options.clipKind ??
    (mode === "interrupcion_cambio"
      ? "transition"
      : context?.local_news && !listenerMessage
        ? "news"
        : "reusable");
  const secondaryLocutorId = effectiveLocutors[1]
    ? locutorIdFromDialogueId(effectiveLocutors[1].id)
    : null;

  // Reciclaje aleatorio de clips en Cloudflare R2 (ahorra créditos ElevenLabs y tokens OpenAI)
  if (!listenerMessage && !options.topic && !options.bypassSessionCheck) {
    const recycled = await pickRecycledClip({
      locutorId: primaryLocutorId,
      secondaryLocutorId,
      kind: clipKind,
    }).catch(() => null);

    if (recycled) {
      return {
        id: recycled.id,
        tipo_bloque: mode,
        mode: "live",
        script_mode: "live",
        provider: "openai",
        audioUrl: recycled.public_url,
        duration_sec: recycled.duration_sec,
        text: recycled.script_text,
        turns: [],
        locutors: effectiveLocutors,
        incoming: mode === "interrupcion_cambio" ? dialogueIds[1] ?? null : null,
        outgoing: mode === "interrupcion_cambio" ? dialogueIds[0] ?? null : null,
        ambientEffects: recycled.ambient_effect ? [recycled.ambient_effect] : [],
        recycled: true,
        clipId: recycled.id,
        storageBackend: recycled.storage_backend,
        notice: null,
      };
    }
  }

  const activeLocutorIds = [
    ...new Set(effectiveLocutors.map((l) => locutorIdFromDialogueId(l.id))),
  ];
  const topicLines = (
    await Promise.all(
      activeLocutorIds.map(async (lid) => {
        const topic = await getNextTopicForLocutor(lid).catch(() => null);
        return `[${lid.toUpperCase()}]\n${formatLocutorTopicForPrompt(topic, lid)}`;
      }),
    )
  ).join("\n\n");

  const allowAudioTags = modelSupportsAudioTags();
  const promptInput: DialoguePromptInput = {
    mode,
    locutors: effectiveLocutors,
    incoming: mode === "interrupcion_cambio" ? dialogueIds[1] ?? null : null,
    outgoing: mode === "interrupcion_cambio" ? dialogueIds[0] ?? null : null,
    nextSong,
    previousSong,
    context,
    sponsor: activeSponsor(sponsors, block),
    block,
    topic: options.topic,
    locutorTopicsContext: topicLines,
    listenerMessage: listenerMessage
      ? { name: listenerMessage.name, message: listenerMessage.message }
      : null,
    ambientEffect,
    minuteSeed: new Date().getMinutes(),
    allowAudioTags,
  };

  // Kill switch de emergencia: desactiva llamadas a IA de voz sin romper la radio
  if (!emergency.voice_ai_enabled || emergency.maintenance_mode) {
    const demo = sanitizeTurns(demoDialogue(promptInput), effectiveLocutors, false);
    const byId = new Map(effectiveLocutors.map((l) => [l.id, l]));
    const text = demo.map((t) => `${byId.get(t.locutor_id)?.name ?? t.locutor_id}: ${t.texto_tts}`).join("\n\n");
    return {
      id: randomUUID(),
      tipo_bloque: mode,
      mode: "demo",
      script_mode: "demo",
      provider: "demo",
      audioUrl: DEMO_STING,
      duration_sec: Math.round((text.length / 14) * 10) / 10,
      text,
      turns: demo,
      locutors: effectiveLocutors,
      incoming: promptInput.incoming,
      outgoing: promptInput.outgoing,
      ambientEffects: ambientEffect ? [ambientEffect] : [],
      recycled: false,
      notice: "Modo contingencia activo: la síntesis IA de voz está pausada temporalmente.",
    };
  }

  const llmAttempt = await withResilience<{
    script: DialogueScript;
    mode: "live" | "demo";
    provider: "openai" | "lmstudio" | "demo";
    notice: string | null;
  }>({
    service: "openai-dialogue",
    timeoutMs: 18_000,
    operation: async () => {
      const live = await callOpenAiDialogue(promptInput);
      if (!live) {
        return {
          script: demoDialogue(promptInput),
          mode: "demo",
          provider: "demo",
          notice: "Sin clave de modelo IA configurada; se usa guion de respaldo.",
        };
      }
      return { script: live.script, mode: "live", provider: live.provider, notice: null };
    },
    fallback: (reason) => ({
      script: demoDialogue(promptInput),
      mode: "demo",
      provider: "demo",
      notice: `Guion en modo respaldo (${reason}).`,
    }),
  });

  const finalTurns = sanitizeTurns(llmAttempt.value.script, effectiveLocutors, allowAudioTags);
  const safeTurns = finalTurns.length >= 2 ? finalTurns : sanitizeTurns(demoDialogue(promptInput), effectiveLocutors, false);
  const byId = new Map(effectiveLocutors.map((l) => [l.id, l]));

  const text = safeTurns
    .map((t) => `${byId.get(t.locutor_id)?.name ?? t.locutor_id}: ${t.texto_tts}`)
    .join("\n\n");

  const missingVoice = safeTurns.some((t) => !isUsableVoiceId(byId.get(t.locutor_id)?.voiceId));
  const elevenKey = (process.env.ELEVENLABS_API_KEY ?? "").trim();

  const base = {
    id: randomUUID(),
    tipo_bloque: mode,
    script_mode: llmAttempt.value.mode,
    provider: llmAttempt.value.provider,
    text,
    turns: safeTurns,
    locutors: effectiveLocutors,
    incoming: promptInput.incoming,
    outgoing: promptInput.outgoing,
    ambientEffects: ambientEffect ? [ambientEffect] : ([] as DomesticSfxKind[]),
  };

  if (!elevenKey || missingVoice) {
    return {
      ...base,
      mode: "demo",
      audioUrl: DEMO_STING,
      duration_sec: Math.round((text.length / 14) * 10) / 10,
      notice: "Voz demo: falta ELEVENLABS_API_KEY o Voice ID configurado para los locutores activos.",
    };
  }

  const modelId = activeElevenLabsModel();
  const audioResults = await mapLimit(safeTurns, 2, async (turn, idx) => {
    const loc = byId.get(turn.locutor_id);
    if (!loc) return { bytes: null, error: "Locutor no encontrado." };
    const prevTurn = idx > 0 ? safeTurns[idx - 1] : undefined;
    const nextTurn = idx + 1 < safeTurns.length ? safeTurns[idx + 1] : undefined;
    return requestElevenLabsMp3({
      apiKey: elevenKey,
      voiceId: loc.voiceId,
      modelId,
      text: turn.texto_tts,
      stability: loc.voiceSettings.stability,
      similarityBoost: loc.voiceSettings.similarity_boost,
      style: loc.voiceSettings.style_exaggeration,
      speed: loc.voiceSettings.speed,
      useSpeakerBoost: loc.voiceSettings.use_speaker_boost,
      previousText: prevTurn?.locutor_id === turn.locutor_id ? prevTurn.texto_tts : undefined,
      nextText: nextTurn?.locutor_id === turn.locutor_id ? nextTurn.texto_tts : undefined,
    });
  });

  const failed = audioResults.find((r) => !r.bytes);
  if (failed) {
    return {
      ...base,
      mode: "demo",
      audioUrl: DEMO_STING,
      duration_sec: Math.round((text.length / 14) * 10) / 10,
      notice: failed.error ?? "No se pudo sintetizar un turno de ElevenLabs.",
    };
  }

  const clips: StitchClip[] = [];
  const sfxBytes = ambientEffect ? await loadDomesticSfxMp3(ambientEffect) : null;
  const sfxInsertIndex = mode === "interrupcion_cambio" ? 1 : 0;

  safeTurns.forEach((turn, idx) => {
    const audio = audioResults[idx];
    if (!audio || !audio.bytes) return;
    if (sfxBytes && idx === sfxInsertIndex) {
      clips.push({ bytes: sfxBytes, pauseMs: idx === 0 ? 0 : 90 });
    }
    clips.push({ bytes: audio.bytes, pauseMs: idx === 0 && !sfxBytes ? 0 : turn.pausa_previa_ms });
  });

  const stitched = stitchMp3(clips);
  if (!stitched.byteLength) {
    return {
      ...base,
      mode: "demo",
      audioUrl: DEMO_STING,
      duration_sec: Math.round((text.length / 14) * 10) / 10,
      notice: "No se pudo empalmar el audio generado; se usa la cortinilla demo.",
    };
  }

  const durationSec = mp3DurationSec(stitched);
  const stored = await storeRecyclableVoiceClip({
    bytes: stitched,
    locutorId: primaryLocutorId,
    secondaryLocutorId,
    kind: clipKind,
    scriptText: text,
    ambientEffect,
    durationSec,
  });
  if (!stored.url) {
    return {
      ...base,
      mode: "demo",
      audioUrl: DEMO_STING,
      duration_sec: durationSec,
      recycled: false,
      notice: stored.error ?? "No se pudo guardar el audio generado.",
    };
  }

  if (listenerMessage) {
    await updateMessageStatus(listenerMessage.id, "read").catch(() => undefined);
  }

  return {
    ...base,
    mode: "live",
    audioUrl: stored.url,
    duration_sec: durationSec,
    recycled: false,
    clipId: stored.entry?.id ?? null,
    storageBackend: stored.backend,
    notice: llmAttempt.value.notice,
  };
}
