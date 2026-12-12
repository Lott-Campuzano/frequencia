/**
 * Caso de uso para generar un corte de voz individual de un locutor.
 *
 * Por qué existe `MissingBioError` (HTTP 409 `MISSING_BIO`):
 * - Una regla editorial central de La Freqüencia es jamás inventar datos de artistas
 *   independientes. Si el artista que viene no tiene `bio_short` escrita en la base,
 *   preferimos abortar el corte de voz y pasar directo a la música antes que dejar que
 *   el modelo alucine biografías o ciudades.
 *
 * Cómo funciona y cuándo se ejecuta:
 * - Lee hosts, canciones, último contexto local, patrocinador del bloque, un tema real
 *   de identidad (`getNextTopicForHost`) y la siguiente dedicatoria pendiente.
 * - Genera el guion (`generateScript`), sintetiza el MP3 (`synthesizeVoice`) y guarda
 *   el registro en `voice_segments`.
 * - La dedicatoria solo se marca como `read` cuando el guion se generó en modo `live`,
 *   evitando que un fallback demo consuma mensajes de oyentes sin leerlos al aire.
 */
import { randomUUID } from "node:crypto";
import {
  getHost,
  getLatestContext,
  insertSegment,
  listHosts,
  listSongs,
  listSponsors,
  nextPendingMessage,
  updateMessageStatus,
} from "./repo";
import { activeSponsor, buildQueue, resolveBlock, resolveBlockForHost, hostRotationSeed } from "./radio";
import { formatHostTopicForPrompt, getNextTopicForHost } from "./host-topics";
import { generateScript, synthesizeVoice } from "./ai";
import type { HostId, SegmentResult, SongWithArtist } from "./types";

export class MissingBioError extends Error {
  code = "MISSING_BIO";
  constructor(public artistName: string) {
    super(`Falta bio_short del artista "${artistName}". No se genera el segmento para no inventar datos.`);
    this.name = "MissingBioError";
  }
}

function pickFallbackSong(songs: SongWithArtist[], hostId: HostId, seed: number): SongWithArtist {
  const usable = songs.filter((s) => s.artist && s.artist.bio_short);
  const pool = usable.length ? usable : songs.filter((s) => s.artist);
  return pool[Math.abs(seed) % pool.length];
}

export async function generateSegment(options: {
  hostId?: HostId;
  nextSongId?: string;
  previousSongId?: string;
}): Promise<SegmentResult> {
  const [hosts, songs, context, sponsors, listenerMessage] = await Promise.all([
    listHosts(),
    listSongs(true),
    getLatestContext(),
    listSponsors(),
    nextPendingMessage(),
  ]);

  if (!hosts.length) throw new Error("No hay hosts configurados.");
  if (!songs.length) throw new Error("No hay canciones cargadas.");

  const block = resolveBlock(hosts);
  const explicitHost = options.hostId ? await getHost(options.hostId) : null;
  const host = explicitHost ?? block.host;
  const blockForHost = explicitHost ? resolveBlockForHost(hosts, explicitHost.id) : block;
  const sponsor = activeSponsor(sponsors, blockForHost);

  const seed = hostRotationSeed(host.id, options.nextSongId ?? "x");
  const withArtist = songs.filter((s) => s.artist);
  const nextSong =
    withArtist.find((s) => s.id === options.nextSongId) ??
    pickFallbackSong(withArtist, host.id, seed);
  const previousSong =
    withArtist.find((s) => s.id === options.previousSongId) ??
    withArtist.find((s) => s.id !== nextSong.id && s.artist_id !== nextSong.artist_id) ??
    withArtist.find((s) => s.id !== nextSong.id) ??
    nextSong;

  if (!nextSong.artist?.bio_short?.trim()) {
    throw new MissingBioError(nextSong.artist?.name ?? "desconocido");
  }

  const hostTopic = await getNextTopicForHost(host.id).catch(() => null);

  const input = {
    host,
    context,
    previousSong,
    nextSong,
    sponsor,
    block: blockForHost,
    minuteSeed: new Date().getMinutes(),
    listenerMessage: listenerMessage
      ? { name: listenerMessage.name, message: listenerMessage.message }
      : null,
    hostTopicPrompt: formatHostTopicForPrompt(hostTopic, host.id),
  };

  const script = await generateScript(input);
  if (!script.text) throw new Error("El generador de guion devolvió texto vacío.");

  const tts = await synthesizeVoice(script.text, host);

  const segment = {
    id: randomUUID(),
    host_id: host.id,
    text_generated: script.text,
    audio_url: tts.audioUrl,
    artist_id: nextSong.artist_id,
    local_context_id: context?.id ?? null,
    created_at: new Date().toISOString(),
    mode: (script.mode === "live" && tts.mode === "live" ? "live" : "demo") as "live" | "demo",
  };

  await insertSegment(segment);

  // El mensaje se marca leído solo si el guion lo pudo mencionar (modelo real),
  // para que un fallback demo no se lo coma sin leerlo al aire.
  if (listenerMessage && script.mode === "live") {
    await updateMessageStatus(listenerMessage.id, "read").catch(() => undefined);
  }

  return {
    id: segment.id,
    host: host.id,
    hostName: host.name,
    text: script.text,
    audioUrl: segment.audio_url,
    mode: segment.mode,
    sponsor: sponsor?.name ?? null,
    notice: tts.error ?? script.error ?? null,
  };
}

/** Cola de ejemplo para el panel de administración. */
export async function previewQueue(hostId: HostId) {
  const songs = await listSongs(true);
  return buildQueue(songs, hostId, 1);
}
