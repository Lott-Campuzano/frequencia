/**
 * Generación de intervención individual de locutor (v3.1.0) con:
 * - Puerta estricta de sesiones activas (`getActiveSessionStatus`): sin oyentes activos,
 *   la generación de voz se pausa automáticamente para ahorrar recursos.
 * - Reciclaje aleatorio de clips y guiones desde Cloudflare R2 (TTL 30 días reutilizables /
 *   24 horas noticias / tope estricto de 3 GB).
 * - Kill switch de emergencia, tono familiar en llamada desde casa y efectos domésticos.
 */
import { randomUUID } from "node:crypto";
import { getActiveSessionStatus } from "./active-sessions";
import { generateMonologueText } from "./ai";
import { mp3DurationSec, stitchMp3 } from "./audio-stitch";
import { loadDomesticSfxMp3, pickDomesticSfxForBlock } from "./domestic-sfx";
import { activeElevenLabsModel, requestElevenLabsMp3, sanitizeSpokenText } from "./elevenlabs";
import { formatLocutorTopicForPrompt, getNextTopicForLocutor } from "./locutor-topics";
import { isUsableVoiceId } from "./locutors";
import {
  pickRecycledClip,
  pickRecycledScript,
  storeRecyclableVoiceClip,
} from "./r2-clips";
import {
  activeSponsor,
  buildDemoMonologue,
  buildMonologuePrompt,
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
  saveVoiceSegment,
  updateMessageStatus,
} from "./repo";
import type { LocutorId, SegmentResult, VoiceClipKind } from "./types";

const DEMO_STING = "/audio/radio-demo.wav";

export async function generateSegment(options: {
  locutorId?: LocutorId;
  nextSongId?: string;
  previousSongId?: string;
  sessionId?: string;
  bypassSessionCheck?: boolean;
  clipKind?: VoiceClipKind;
}): Promise<SegmentResult> {
  const [emergency, locutores, songs, context, sponsors] = await Promise.all([
    getEmergencyState(),
    listLocutores(false),
    listSongs(true),
    getLatestContext(),
    listSponsors(),
  ]);

  if (!locutores.length) throw new Error("No hay locutores activos.");
  if (!songs.length) throw new Error("No hay canciones disponibles.");

  const block = options.locutorId
    ? resolveBlockForLocutor(locutores, options.locutorId)
    : resolveBlock(locutores);
  const locutor = block.locutor;

  // Regla estricta v3.1.0: sin sesiones activas de oyentes, NO se generan intervenciones
  if (!options.bypassSessionCheck) {
    const sessionStatus = await getActiveSessionStatus();
    if (!sessionStatus.hasActiveListeners) {
      return {
        id: randomUUID(),
        locutor: locutor.id,
        locutorName: locutor.name,
        text: "",
        audioUrl: null,
        mode: "demo",
        sponsor: null,
        ambientEffect: null,
        pausedIdle: true,
        recycled: false,
      };
    }
  }

  const seed = locutorRotationSeed(locutor.id, options.nextSongId ?? "seg");
  const nextSong =
    (options.nextSongId ? songs.find((s) => s.id === options.nextSongId) : undefined) ??
    songs[seed % songs.length];
  const previousSong = options.previousSongId
    ? songs.find((s) => s.id === options.previousSongId) ?? null
    : null;

  const sponsor = activeSponsor(sponsors, block);
  const ambientEffect = pickDomesticSfxForBlock("rutina_libre", seed);
  const fallbackText = buildDemoMonologue(locutor, nextSong);

  if (!emergency.voice_ai_enabled || emergency.maintenance_mode) {
    return {
      id: randomUUID(),
      locutor: locutor.id,
      locutorName: locutor.name,
      text: fallbackText,
      audioUrl: DEMO_STING,
      mode: "demo",
      sponsor: sponsor?.name ?? null,
      ambientEffect,
      recycled: false,
    };
  }

  const [topic, listenerMessage] = await Promise.all([
    getNextTopicForLocutor(locutor.id).catch(() => null),
    nextPendingMessage().catch(() => null),
  ]);

  const clipKind: VoiceClipKind =
    options.clipKind ?? (context?.local_news && !listenerMessage ? "news" : "reusable");

  // 1. Reciclaje aleatorio de clip completo en Cloudflare R2 (ahorro máximo de OpenAI + ElevenLabs)
  if (!listenerMessage && !options.bypassSessionCheck) {
    const recycled = await pickRecycledClip({
      locutorId: locutor.id,
      kind: clipKind,
    }).catch(() => null);

    if (recycled) {
      return {
        id: recycled.id,
        locutor: locutor.id,
        locutorName: locutor.name,
        text: recycled.script_text,
        audioUrl: recycled.public_url,
        mode: "live",
        sponsor: sponsor?.name ?? null,
        ambientEffect: recycled.ambient_effect,
        recycled: true,
        clipId: recycled.id,
        storageBackend: recycled.storage_backend,
      };
    }
  }

  // 2. Reciclaje aleatorio de guion OpenAI antes de consumir nuevos tokens
  let spoken: string;
  const recycledScript =
    !listenerMessage && !options.bypassSessionCheck
      ? await pickRecycledScript({ locutorId: locutor.id, kind: clipKind }).catch(() => null)
      : null;

  if (recycledScript) {
    spoken = sanitizeSpokenText(recycledScript.text);
  } else {
    const { system, user } = buildMonologuePrompt({
      locutor,
      nextSong,
      previousSong,
      context,
      sponsor,
      topicPrompt: formatLocutorTopicForPrompt(topic, locutor.id),
      listenerMessage: listenerMessage
        ? { name: listenerMessage.name, message: listenerMessage.message }
        : null,
      ambientEffect,
    });
    const script = await generateMonologueText(system, user, fallbackText);
    spoken = sanitizeSpokenText(script.text);
  }

  const elevenKey = (process.env.ELEVENLABS_API_KEY ?? "").trim();

  let audioUrl: string | null = DEMO_STING;
  let mode: "live" | "demo" = "demo";
  let clipId: string | null = null;
  let storageBackend: "r2" | "supabase" | "local" | undefined;

  if (elevenKey && isUsableVoiceId(locutor.elevenlabs_voice_id)) {
    const tts = await requestElevenLabsMp3({
      apiKey: elevenKey,
      voiceId: locutor.elevenlabs_voice_id,
      modelId: activeElevenLabsModel(),
      text: spoken,
      stability: locutor.voice_settings?.stability ?? 0.55,
      similarityBoost: locutor.voice_settings?.similarity_boost ?? 0.75,
      style: locutor.voice_settings?.style_exaggeration ?? 0.12,
      speed: locutor.voice_settings?.speed ?? 1.0,
      useSpeakerBoost: locutor.voice_settings?.use_speaker_boost ?? true,
    });

    if (tts.bytes) {
      let finalBytes = tts.bytes;
      const sfx = ambientEffect ? await loadDomesticSfxMp3(ambientEffect) : null;
      if (sfx) {
        const merged = stitchMp3([
          { bytes: sfx, pauseMs: 0 },
          { bytes: tts.bytes, pauseMs: 80 },
        ]);
        if (merged.byteLength > 0) finalBytes = merged;
      }

      const stored = await storeRecyclableVoiceClip({
        bytes: finalBytes,
        locutorId: locutor.id,
        kind: clipKind,
        scriptText: spoken,
        ambientEffect,
        durationSec: mp3DurationSec(finalBytes),
      });

      if (stored.url) {
        audioUrl = stored.url;
        mode = "live";
        clipId = stored.entry?.id ?? null;
        storageBackend = stored.backend;
        if (listenerMessage) {
          await updateMessageStatus(listenerMessage.id, "read").catch(() => undefined);
        }
      }
    }
  }

  const saved = await saveVoiceSegment({
    locutor_id: locutor.id,
    text_generated: spoken,
    audio_url: audioUrl,
    artist_id: nextSong.artist_id,
    local_context_id: context?.id ?? null,
    mode,
  }).catch(() => null);

  return {
    id: saved?.id ?? clipId ?? randomUUID(),
    locutor: locutor.id,
    locutorName: locutor.name,
    text: spoken,
    audioUrl,
    mode,
    sponsor: sponsor?.name ?? null,
    ambientEffect,
    recycled: false,
    clipId,
    storageBackend,
  };
}
