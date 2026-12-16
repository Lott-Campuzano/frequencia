/**
 * Generación de intervención individual de locutor (v3.0.0) con resiliencia,
 * kill switch de emergencia, tono familiar en llamada desde casa y efectos domésticos.
 */
import { randomUUID } from "node:crypto";
import { generateMonologueText } from "./ai";
import { stitchMp3 } from "./audio-stitch";
import { loadDomesticSfxMp3, pickDomesticSfxForBlock } from "./domestic-sfx";
import { activeElevenLabsModel, requestElevenLabsMp3, sanitizeSpokenText } from "./elevenlabs";
import { formatLocutorTopicForPrompt, getNextTopicForLocutor } from "./locutor-topics";
import { isUsableVoiceId } from "./locutors";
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
import { storeVoiceAudioDetailed } from "./storage";
import type { LocutorId, SegmentResult } from "./types";

const DEMO_STING = "/audio/radio-demo.wav";

export async function generateSegment(options: {
  locutorId?: LocutorId;
  nextSongId?: string;
  previousSongId?: string;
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
    };
  }

  const [topic, listenerMessage] = await Promise.all([
    getNextTopicForLocutor(locutor.id).catch(() => null),
    nextPendingMessage().catch(() => null),
  ]);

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
  const spoken = sanitizeSpokenText(script.text);
  const elevenKey = (process.env.ELEVENLABS_API_KEY ?? "").trim();

  let audioUrl: string | null = DEMO_STING;
  let mode: "live" | "demo" = "demo";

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
      const stored = await storeVoiceAudioDetailed(finalBytes);
      if (stored.url) {
        audioUrl = stored.url;
        mode = "live";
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
    id: saved?.id ?? randomUUID(),
    locutor: locutor.id,
    locutorName: locutor.name,
    text: spoken,
    audioUrl,
    mode,
    sponsor: sponsor?.name ?? null,
    ambientEffect,
  };
}
