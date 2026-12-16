/**
 * Capa de acceso a datos de La Freqüencia (v3.0.0).
 *
 * Opera con Supabase (`service_role` solo en servidor) y cae de forma
 * transparente al almacén atómico local (`src/lib/local-store.ts`) cuando no
 * hay variables de entorno configuradas. Todas las operaciones usan el SDK
 * parametrizado (cero SQL interpolado) y degradación controlada.
 */
import { randomUUID } from "node:crypto";
import { mutateDB, readDB } from "./local-store";
import { normalizeModerationTerm } from "./moderation";
import { SEED_EMERGENCY_STATE } from "./seed";
import { deleteStorageMediaUrls } from "./storage";
import { serverSupabase } from "./supabase";
import type {
  AdminAudit,
  Announcement,
  Artist,
  ArtistStat,
  EmergencyState,
  ListenerMessage,
  ListeningSession,
  LocalContext,
  Locutor,
  LocutorId,
  LocutorTopic,
  MediaSecurityLog,
  MessageStatus,
  ModerationLog,
  ModerationTerm,
  RewindSummary,
  Song,
  SongWithArtist,
  Sponsor,
  Submission,
  SubmissionStatus,
  VoiceSegment,
} from "./types";

function sb() {
  return serverSupabase();
}

/* ----------------------------- LOCUTORES ------------------------------ */

export async function listLocutores(includeInactive = false): Promise<Locutor[]> {
  const client = sb();
  if (!client) {
    return readDB((db) =>
      db.locutores
        .filter((l) => includeInactive || l.is_active !== false)
        .sort((a, b) => (a.sort_order ?? 100) - (b.sort_order ?? 100)),
    );
  }
  let query = client
    .from("locutores")
    .select("*")
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });
  if (!includeInactive) {
    query = query.eq("is_active", true);
  }
  const { data, error } = await query;
  if (error) {
    // Respaldo seguro si la migración 0008 aún no se aplicó en una instalación externa
    return readDB((db) => db.locutores.filter((l) => includeInactive || l.is_active !== false));
  }
  return (data ?? []) as Locutor[];
}

export async function getLocutor(id: LocutorId): Promise<Locutor | null> {
  const all = await listLocutores(true);
  return all.find((l) => l.id === id) ?? null;
}

export async function createLocutor(
  input: Omit<Locutor, "created_at" | "updated_at" | "is_core">,
): Promise<Locutor> {
  const now = new Date().toISOString();
  const payload: Locutor = {
    ...input,
    is_core: false,
    created_at: now,
    updated_at: now,
  };
  const client = sb();
  if (!client) {
    return mutateDB((db) => {
      if (db.locutores.some((l) => l.id === payload.id)) {
        throw new Error(`Ya existe un locutor con el identificador "${payload.id}".`);
      }
      db.locutores.push(payload);
      return payload;
    });
  }
  const { data, error } = await client.from("locutores").insert(payload).select().single();
  if (error) throw new Error(error.message);
  return data as Locutor;
}

export async function updateLocutor(
  id: LocutorId,
  patch: Partial<Omit<Locutor, "id" | "created_at">>,
): Promise<Locutor> {
  const now = new Date().toISOString();
  const client = sb();
  if (!client) {
    return mutateDB((db) => {
      const idx = db.locutores.findIndex((l) => l.id === id);
      if (idx < 0) throw new Error("Locutor no encontrado.");
      const activeCount = db.locutores.filter((l) => l.is_active !== false).length;
      if (patch.is_active === false && db.locutores[idx].is_active && activeCount <= 1) {
        throw new Error("Debe quedar al menos un locutor activo en la estación.");
      }
      db.locutores[idx] = { ...db.locutores[idx], ...patch, updated_at: now };
      return db.locutores[idx];
    });
  }
  if (patch.is_active === false) {
    const active = await listLocutores(false);
    if (active.length <= 1 && active[0]?.id === id) {
      throw new Error("Debe quedar al menos un locutor activo en la estación.");
    }
  }
  const { data, error } = await client
    .from("locutores")
    .update({ ...patch, updated_at: now })
    .eq("id", id)
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data as Locutor;
}

export async function deleteLocutor(id: LocutorId): Promise<void> {
  const existing = await getLocutor(id);
  if (!existing) throw new Error("Locutor no encontrado.");
  const all = await listLocutores(true);
  const remainingActive = all.filter((l) => l.id !== id && l.is_active !== false);
  if (remainingActive.length === 0) {
    throw new Error("No se puede eliminar el último locutor activo de la estación.");
  }

  const client = sb();
  if (!client) {
    await mutateDB((db) => {
      db.locutores = db.locutores.filter((l) => l.id !== id);
      db.locutor_topics = db.locutor_topics.filter((t) => t.locutor_id !== id);
    });
  } else {
    const { error } = await client.from("locutores").delete().eq("id", id);
    if (error) throw new Error(error.message);
  }

  // Limpia fotos subidas por el usuario en Storage si aplican
  if (existing.photo_url && !existing.photo_url.startsWith("/locutores/")) {
    await deleteStorageMediaUrls([existing.photo_url, ...(existing.gallery_urls ?? [])]).catch(
      () => undefined,
    );
  }
}

/* ------------------------------ ARTISTAS ------------------------------ */

export async function listArtists(onlyActive = false): Promise<Artist[]> {
  const client = sb();
  if (!client) {
    return readDB((db) =>
      db.artists
        .filter((a) => !onlyActive || a.is_active)
        .sort((a, b) => a.name.localeCompare(b.name, "es")),
    );
  }
  let query = client.from("artists").select("*").order("name");
  if (onlyActive) query = query.eq("is_active", true);
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return (data ?? []) as Artist[];
}

export async function createArtist(
  input: Omit<Artist, "id" | "created_at">,
): Promise<Artist> {
  const client = sb();
  if (!client) {
    return mutateDB((db) => {
      const artist: Artist = {
        ...input,
        id: randomUUID(),
        created_at: new Date().toISOString(),
      };
      db.artists.push(artist);
      return artist;
    });
  }
  const { data, error } = await client.from("artists").insert(input).select().single();
  if (error) throw new Error(error.message);
  return data as Artist;
}

export async function updateArtist(
  id: string,
  patch: Partial<Omit<Artist, "id" | "created_at">>,
): Promise<Artist> {
  const client = sb();
  if (!client) {
    return mutateDB((db) => {
      const idx = db.artists.findIndex((a) => a.id === id);
      if (idx < 0) throw new Error("Artista no encontrado.");
      db.artists[idx] = { ...db.artists[idx], ...patch };
      return db.artists[idx];
    });
  }
  const { data, error } = await client
    .from("artists")
    .update(patch)
    .eq("id", id)
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data as Artist;
}

/**
 * Eliminación en cascada por artista (Sección 6.2):
 * Borra de golpe toda la discografía del artista tanto en la base de datos como
 * los archivos asociados (audio, OPUS, HLS, waveform, portadas WebP y maestros)
 * en almacenamiento.
 */
export async function deleteArtist(
  id: string,
): Promise<{ deletedSongs: number; deletedFiles: number }> {
  const allSongs = await listSongs(false);
  const artistSongs = allSongs.filter((s) => s.artist_id === id);
  const mediaUrls = artistSongs.flatMap((s) => [
    s.file_url,
    s.cover_url,
    s.opus_128_url,
    s.opus_96_url,
    s.hls_url,
    s.waveform_url,
    s.cover_800_url,
    s.cover_200_url,
    s.master_storage_path,
  ]);

  const client = sb();
  if (!client) {
    await mutateDB((db) => {
      db.artists = db.artists.filter((a) => a.id !== id);
      db.songs = db.songs.filter((s) => s.artist_id !== id);
    });
  } else {
    // Borra primero las canciones explícitamente y luego al artista
    await client.from("songs").delete().eq("artist_id", id);
    const { error } = await client.from("artists").delete().eq("id", id);
    if (error) throw new Error(error.message);
  }

  const deletedFiles = await deleteStorageMediaUrls(mediaUrls);
  return { deletedSongs: artistSongs.length, deletedFiles };
}

/* ------------------------------ CANCIONES ----------------------------- */

export async function listSongs(onlyActiveArtists = false): Promise<SongWithArtist[]> {
  const client = sb();
  if (!client) {
    return readDB((db) => {
      const byId = new Map(db.artists.map((a) => [a.id, a]));
      return db.songs
        .map((s) => ({ ...s, artist: byId.get(s.artist_id) ?? null }))
        .filter((s) => !onlyActiveArtists || s.artist?.is_active)
        .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    });
  }
  const { data, error } = await client
    .from("songs")
    .select("*, artist:artists(*)")
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  const rows = (data ?? []) as SongWithArtist[];
  return onlyActiveArtists ? rows.filter((s) => s.artist?.is_active) : rows;
}

export async function getSong(id: string): Promise<SongWithArtist | null> {
  const client = sb();
  if (!client) {
    return readDB((db) => {
      const song = db.songs.find((s) => s.id === id);
      if (!song) return null;
      const artist = db.artists.find((a) => a.id === song.artist_id) ?? null;
      return { ...song, artist };
    });
  }
  const { data, error } = await client
    .from("songs")
    .select("*, artist:artists(*)")
    .eq("id", id)
    .maybeSingle();
  if (error || !data) return null;
  return data as SongWithArtist;
}

export async function createSong(
  input: Omit<Song, "id" | "plays_count" | "created_at">,
): Promise<Song> {
  const client = sb();
  if (!client) {
    return mutateDB((db) => {
      const song: Song = {
        ...input,
        id: randomUUID(),
        plays_count: 0,
        created_at: new Date().toISOString(),
      };
      db.songs.push(song);
      return song;
    });
  }
  const { data, error } = await client.from("songs").insert(input).select().single();
  if (error) throw new Error(error.message);
  return data as Song;
}

export async function updateSong(
  id: string,
  patch: Partial<Omit<Song, "id" | "created_at">>,
): Promise<Song> {
  const client = sb();
  if (!client) {
    return mutateDB((db) => {
      const idx = db.songs.findIndex((s) => s.id === id);
      if (idx < 0) throw new Error("Canción no encontrada.");
      db.songs[idx] = { ...db.songs[idx], ...patch };
      return db.songs[idx];
    });
  }
  const { data, error } = await client
    .from("songs")
    .update(patch)
    .eq("id", id)
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data as Song;
}

export async function deleteSong(id: string): Promise<void> {
  const existing = await getSong(id);
  const client = sb();
  if (!client) {
    await mutateDB((db) => {
      db.songs = db.songs.filter((s) => s.id !== id);
    });
  } else {
    const { error } = await client.from("songs").delete().eq("id", id);
    if (error) throw new Error(error.message);
  }
  if (existing) {
    await deleteStorageMediaUrls([
      existing.file_url,
      existing.cover_url,
      existing.opus_128_url,
      existing.opus_96_url,
      existing.hls_url,
      existing.waveform_url,
      existing.cover_800_url,
      existing.cover_200_url,
      existing.master_storage_path,
    ]).catch(() => undefined);
  }
}

export async function incrementPlays(songId: string): Promise<void> {
  const client = sb();
  if (!client) {
    await mutateDB((db) => {
      const found = db.songs.find((s) => s.id === songId);
      if (found) found.plays_count += 1;
    });
    return;
  }
  const { error } = await client.rpc("increment_song_plays", { song_id: songId });
  if (error) {
    const { data } = await client.from("songs").select("plays_count").eq("id", songId).single();
    const current = (data as { plays_count: number } | null)?.plays_count ?? 0;
    await client.from("songs").update({ plays_count: current + 1 }).eq("id", songId);
  }
}

/* ----------------------------- PATROCINIOS ---------------------------- */

export async function listSponsors(): Promise<Sponsor[]> {
  const client = sb();
  if (!client) return readDB((db) => [...db.sponsors]);
  const { data, error } = await client
    .from("sponsors")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []) as Sponsor[];
}

export async function createSponsor(
  input: Omit<Sponsor, "id" | "created_at">,
): Promise<Sponsor> {
  const client = sb();
  if (!client) {
    return mutateDB((db) => {
      const sponsor: Sponsor = {
        ...input,
        id: randomUUID(),
        created_at: new Date().toISOString(),
      };
      db.sponsors.unshift(sponsor);
      return sponsor;
    });
  }
  const { data, error } = await client.from("sponsors").insert(input).select().single();
  if (error) throw new Error(error.message);
  return data as Sponsor;
}

export async function updateSponsor(
  id: string,
  patch: Partial<Omit<Sponsor, "id" | "created_at">>,
): Promise<Sponsor> {
  const client = sb();
  if (!client) {
    return mutateDB((db) => {
      const idx = db.sponsors.findIndex((s) => s.id === id);
      if (idx < 0) throw new Error("Patrocinador no encontrado.");
      db.sponsors[idx] = { ...db.sponsors[idx], ...patch };
      return db.sponsors[idx];
    });
  }
  const { data, error } = await client
    .from("sponsors")
    .update(patch)
    .eq("id", id)
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data as Sponsor;
}

export async function deleteSponsor(id: string): Promise<void> {
  const client = sb();
  if (!client) {
    await mutateDB((db) => {
      db.sponsors = db.sponsors.filter((s) => s.id !== id);
    });
    return;
  }
  const { error } = await client.from("sponsors").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

/* ------------------------------ ANUNCIOS ------------------------------ */

export async function listAnnouncements(onlyActive = false): Promise<Announcement[]> {
  const client = sb();
  if (!client) {
    return readDB((db) =>
      db.announcements
        .filter((a) => !onlyActive || a.is_active)
        .sort((a, b) => Number(b.is_pinned) - Number(a.is_pinned)),
    );
  }
  let query = client
    .from("announcements")
    .select("*")
    .order("is_pinned", { ascending: false })
    .order("created_at", { ascending: false });
  if (onlyActive) query = query.eq("is_active", true);
  const { data, error } = await query;
  if (error) return [];
  return (data ?? []) as Announcement[];
}

export async function createAnnouncement(
  input: Omit<Announcement, "id" | "created_at" | "updated_at">,
): Promise<Announcement> {
  const now = new Date().toISOString();
  const client = sb();
  if (!client) {
    return mutateDB((db) => {
      const row: Announcement = {
        ...input,
        id: randomUUID(),
        created_at: now,
        updated_at: now,
      };
      db.announcements.unshift(row);
      return row;
    });
  }
  const { data, error } = await client
    .from("announcements")
    .insert({ ...input, created_at: now, updated_at: now })
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data as Announcement;
}

export async function updateAnnouncement(
  id: string,
  patch: Partial<Omit<Announcement, "id" | "created_at">>,
): Promise<Announcement> {
  const now = new Date().toISOString();
  const client = sb();
  if (!client) {
    return mutateDB((db) => {
      const idx = db.announcements.findIndex((a) => a.id === id);
      if (idx < 0) throw new Error("Anuncio no encontrado.");
      db.announcements[idx] = { ...db.announcements[idx], ...patch, updated_at: now };
      return db.announcements[idx];
    });
  }
  const { data, error } = await client
    .from("announcements")
    .update({ ...patch, updated_at: now })
    .eq("id", id)
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data as Announcement;
}

export async function deleteAnnouncement(id: string): Promise<void> {
  const client = sb();
  if (!client) {
    await mutateDB((db) => {
      db.announcements = db.announcements.filter((a) => a.id !== id);
    });
    return;
  }
  const { error } = await client.from("announcements").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

/* --------------------- MODERACIÓN (TÉRMINOS Y LOGS) -------------------- */

export async function listModerationTerms(onlyActive = false): Promise<ModerationTerm[]> {
  const client = sb();
  if (!client) {
    return readDB((db) =>
      db.moderation_terms.filter((t) => !onlyActive || t.is_active),
    );
  }
  let query = client
    .from("moderation_terms")
    .select("*")
    .order("created_at", { ascending: false });
  if (onlyActive) query = query.eq("is_active", true);
  const { data, error } = await query;
  if (error) return [];
  return (data ?? []) as ModerationTerm[];
}

export async function createModerationTerm(
  input: Omit<ModerationTerm, "id" | "normalized_term" | "created_at" | "updated_at">,
): Promise<ModerationTerm> {
  const now = new Date().toISOString();
  const normalized_term = normalizeModerationTerm(input.term);
  if (normalized_term.length < 2) throw new Error("El término es demasiado corto.");
  const client = sb();
  if (!client) {
    return mutateDB((db) => {
      const row: ModerationTerm = {
        ...input,
        id: randomUUID(),
        normalized_term,
        created_at: now,
        updated_at: now,
      };
      db.moderation_terms.unshift(row);
      return row;
    });
  }
  const { data, error } = await client
    .from("moderation_terms")
    .insert({ ...input, normalized_term, created_at: now, updated_at: now })
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data as ModerationTerm;
}

export async function updateModerationTerm(
  id: string,
  patch: Partial<Omit<ModerationTerm, "id" | "created_at">>,
): Promise<ModerationTerm> {
  const now = new Date().toISOString();
  const next = {
    ...patch,
    ...(patch.term ? { normalized_term: normalizeModerationTerm(patch.term) } : {}),
    updated_at: now,
  };
  const client = sb();
  if (!client) {
    return mutateDB((db) => {
      const idx = db.moderation_terms.findIndex((t) => t.id === id);
      if (idx < 0) throw new Error("Término no encontrado.");
      db.moderation_terms[idx] = { ...db.moderation_terms[idx], ...next };
      return db.moderation_terms[idx];
    });
  }
  const { data, error } = await client
    .from("moderation_terms")
    .update(next)
    .eq("id", id)
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data as ModerationTerm;
}

export async function deleteModerationTerm(id: string): Promise<void> {
  const client = sb();
  if (!client) {
    await mutateDB((db) => {
      db.moderation_terms = db.moderation_terms.filter((t) => t.id !== id);
    });
    return;
  }
  const { error } = await client.from("moderation_terms").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

export async function listModerationLogs(limit = 40): Promise<ModerationLog[]> {
  const client = sb();
  if (!client) return readDB((db) => db.moderation_logs.slice(0, limit));
  const { data, error } = await client
    .from("moderation_logs")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) return [];
  return (data ?? []) as ModerationLog[];
}

export async function listMediaSecurityLogs(limit = 40): Promise<MediaSecurityLog[]> {
  const client = sb();
  if (!client) return readDB((db) => db.media_security_logs.slice(0, limit));
  const { data, error } = await client
    .from("media_security_logs")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) return [];
  return (data ?? []) as MediaSecurityLog[];
}

/* ----------------------- EMERGENCIA (KILL SWITCH) ---------------------- */

export async function getEmergencyState(): Promise<EmergencyState> {
  const client = sb();
  if (!client) return readDB((db) => db.emergency_state);
  const { data, error } = await client
    .from("emergency_state")
    .select("*")
    .eq("id", 1)
    .maybeSingle();
  if (error || !data) return { ...SEED_EMERGENCY_STATE };
  return data as EmergencyState;
}

export async function updateEmergencyState(
  patch: Partial<Omit<EmergencyState, "id">>,
): Promise<EmergencyState> {
  const now = new Date().toISOString();
  const client = sb();
  if (!client) {
    return mutateDB((db) => {
      db.emergency_state = { ...db.emergency_state, ...patch, updated_at: now };
      return db.emergency_state;
    });
  }
  const { data, error } = await client
    .from("emergency_state")
    .upsert({ id: 1, ...patch, updated_at: now })
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data as EmergencyState;
}

/* --------------------------- REWIND POR IP ----------------------------- */

export async function recordRewindEvent(input: {
  ip_hash: string;
  locutor_id?: string | null;
  locutor_name?: string | null;
  genre?: string | null;
  section?: string;
  topic?: string | null;
  duration_sec?: number;
}): Promise<void> {
  const row = {
    ip_hash: input.ip_hash,
    locutor_id: input.locutor_id ?? null,
    locutor_name: input.locutor_name ?? null,
    genre: input.genre ?? null,
    section: input.section ?? "radio",
    topic: input.topic ?? null,
    duration_sec: Math.max(0, Math.min(3600, Math.round(input.duration_sec ?? 0))),
  };
  const client = sb();
  if (!client) {
    await mutateDB((db) => {
      db.rewind_events.push({
        id: randomUUID(),
        ...row,
        created_at: new Date().toISOString(),
      });
      if (db.rewind_events.length > 5000) {
        db.rewind_events = db.rewind_events.slice(-4000);
      }
    });
    return;
  }
  await client.from("rewind_events").insert(row);
}

export async function getRewindSummaryByIpHash(ipHash: string): Promise<RewindSummary> {
  let rows: Array<{
    locutor_id: string | null;
    locutor_name: string | null;
    genre: string | null;
    section: string;
    topic: string | null;
    duration_sec: number;
    created_at: string;
  }> = [];

  const client = sb();
  if (!client) {
    rows = await readDB((db) => db.rewind_events.filter((e) => e.ip_hash === ipHash));
  } else {
    const { data } = await client
      .from("rewind_events")
      .select("locutor_id, locutor_name, genre, section, topic, duration_sec, created_at")
      .eq("ip_hash", ipHash)
      .order("created_at", { ascending: true })
      .limit(2000);
    rows = (data ?? []) as typeof rows;
  }

  let totalSeconds = 0;
  const locutorMap = new Map<string, { id: string; name: string; seconds: number }>();
  const genreMap = new Map<string, { name: string; count: number; seconds: number }>();
  const sectionMap = new Map<string, { name: string; count: number; seconds: number }>();
  const topicMap = new Map<string, { name: string; count: number }>();

  for (const r of rows) {
    const sec = Math.max(0, Number(r.duration_sec) || 0);
    totalSeconds += sec;

    if (r.locutor_id) {
      const prev = locutorMap.get(r.locutor_id) ?? {
        id: r.locutor_id,
        name: r.locutor_name || r.locutor_id.toUpperCase(),
        seconds: 0,
      };
      prev.seconds += sec > 0 ? sec : 15;
      if (r.locutor_name) prev.name = r.locutor_name;
      locutorMap.set(r.locutor_id, prev);
    }

    if (r.genre) {
      const key = r.genre.trim();
      if (key) {
        const prev = genreMap.get(key) ?? { name: key, count: 0, seconds: 0 };
        prev.count += 1;
        prev.seconds += sec;
        genreMap.set(key, prev);
      }
    }

    if (r.section) {
      const key = r.section.trim();
      const prev = sectionMap.get(key) ?? { name: key, count: 0, seconds: 0 };
      prev.count += 1;
      prev.seconds += sec;
      sectionMap.set(key, prev);
    }

    if (r.topic) {
      const key = r.topic.trim();
      if (key) {
        const prev = topicMap.get(key) ?? { name: key, count: 0 };
        prev.count += 1;
        topicMap.set(key, prev);
      }
    }
  }

  const totalLocutorWeight = [...locutorMap.values()].reduce((s, l) => s + l.seconds, 0) || 1;
  const locutorsBreakdown = [...locutorMap.values()]
    .sort((a, b) => b.seconds - a.seconds)
    .map((l) => ({
      ...l,
      sharePercent: Math.round((l.seconds / totalLocutorWeight) * 100),
    }));

  return {
    ipFingerprint: `${ipHash.slice(0, 8)}…${ipHash.slice(-4)}`,
    totalSeconds,
    totalMinutes: Math.round((totalSeconds / 60) * 10) / 10,
    totalEvents: rows.length,
    topLocutor: locutorsBreakdown[0] ?? null,
    locutorsBreakdown,
    topGenres: [...genreMap.values()].sort((a, b) => b.seconds - a.seconds || b.count - a.count).slice(0, 6),
    topSections: [...sectionMap.values()].sort((a, b) => b.count - a.count).slice(0, 6),
    topTopics: [...topicMap.values()].sort((a, b) => b.count - a.count).slice(0, 6),
    firstSeenAt: rows[0]?.created_at ?? null,
    lastSeenAt: rows[rows.length - 1]?.created_at ?? null,
  };
}

/* --------------------- CONTEXTO, SESIONES, SEGMENTS -------------------- */

export async function getLatestContext(): Promise<LocalContext | null> {
  const client = sb();
  if (!client) {
    return readDB((db) => db.local_context[db.local_context.length - 1] ?? null);
  }
  const { data } = await client
    .from("local_context")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  return (data as LocalContext | null) ?? null;
}

export async function saveLocalContext(
  input: Omit<LocalContext, "id" | "created_at">,
): Promise<LocalContext> {
  const client = sb();
  if (!client) {
    return mutateDB((db) => {
      const next: LocalContext = {
        ...input,
        id: (db.local_context[db.local_context.length - 1]?.id ?? 0) + 1,
        created_at: new Date().toISOString(),
      };
      db.local_context.push(next);
      if (db.local_context.length > 30) db.local_context = db.local_context.slice(-20);
      return next;
    });
  }
  const { data, error } = await client.from("local_context").insert(input).select().single();
  if (error) throw new Error(error.message);
  return data as LocalContext;
}

export async function saveVoiceSegment(
  input: Omit<VoiceSegment, "id" | "created_at">,
): Promise<VoiceSegment> {
  const client = sb();
  if (!client) {
    return mutateDB((db) => {
      const seg: VoiceSegment = {
        ...input,
        id: randomUUID(),
        created_at: new Date().toISOString(),
      };
      db.voice_segments.unshift(seg);
      if (db.voice_segments.length > 100) db.voice_segments = db.voice_segments.slice(0, 80);
      return seg;
    });
  }
  // Rellena locutor_id y conserva host_id solo para los 4 IDs legados si la FK sigue activa
  const isLegacyCore = ["xander", "sari", "jai", "bry"].includes(input.locutor_id);
  const { data, error } = await client
    .from("voice_segments")
    .insert({
      locutor_id: input.locutor_id,
      host_id: isLegacyCore ? input.locutor_id : "xander",
      text_generated: input.text_generated,
      audio_url: input.audio_url,
      artist_id: input.artist_id,
      local_context_id: input.local_context_id,
      mode: input.mode,
    })
    .select()
    .single();
  if (error) throw new Error(error.message);
  const row = data as Record<string, unknown>;
  return {
    id: String(row.id),
    locutor_id: String(row.locutor_id ?? row.host_id ?? input.locutor_id),
    text_generated: String(row.text_generated ?? ""),
    audio_url: (row.audio_url as string | null) ?? null,
    artist_id: (row.artist_id as string | null) ?? null,
    local_context_id: (row.local_context_id as number | null) ?? null,
    created_at: String(row.created_at ?? new Date().toISOString()),
    mode: row.mode === "live" ? "live" : "demo",
  };
}

export async function listVoiceSegments(limit = 20): Promise<VoiceSegment[]> {
  const client = sb();
  if (!client) return readDB((db) => db.voice_segments.slice(0, limit));
  const { data } = await client
    .from("voice_segments")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(limit);
  return ((data ?? []) as Array<Record<string, unknown>>).map((row) => ({
    id: String(row.id),
    locutor_id: String(row.locutor_id ?? row.host_id ?? "xander"),
    text_generated: String(row.text_generated ?? ""),
    audio_url: (row.audio_url as string | null) ?? null,
    artist_id: (row.artist_id as string | null) ?? null,
    local_context_id: (row.local_context_id as number | null) ?? null,
    created_at: String(row.created_at ?? ""),
    mode: row.mode === "live" ? "live" : "demo",
  }));
}

export async function touchSession(session: ListeningSession): Promise<void> {
  const client = sb();
  if (!client) {
    await mutateDB((db) => {
      const idx = db.listening_sessions.findIndex((s) => s.session_id === session.session_id);
      if (idx >= 0) db.listening_sessions[idx] = session;
      else db.listening_sessions.push(session);
      if (db.listening_sessions.length > 500) {
        db.listening_sessions = db.listening_sessions.slice(-300);
      }
    });
    return;
  }
  await client.from("listening_sessions").upsert(session, { onConflict: "session_id" });
}

export async function sessionSummary(): Promise<{
  active: number;
  totalToday: number;
  cities: { city: string; count: number }[];
}> {
  const now = Date.now();
  const activeCutoff = new Date(now - 90_000).toISOString();
  const dayCutoff = new Date(now - 24 * 60 * 60 * 1000).toISOString();

  let sessions: ListeningSession[];
  const client = sb();
  if (!client) {
    sessions = await readDB((db) =>
      db.listening_sessions.filter((s) => s.last_heartbeat >= dayCutoff),
    );
  } else {
    const { data } = await client
      .from("listening_sessions")
      .select("*")
      .gte("last_heartbeat", dayCutoff);
    sessions = (data ?? []) as ListeningSession[];
  }

  const active = sessions.filter(
    (s) => s.last_heartbeat >= activeCutoff && s.state === "playing",
  ).length;
  const cityCounts = new Map<string, number>();
  for (const s of sessions) {
    if (s.city) cityCounts.set(s.city, (cityCounts.get(s.city) ?? 0) + 1);
  }
  const cities = [...cityCounts.entries()]
    .map(([city, count]) => ({ city, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);

  return { active, totalToday: sessions.length, cities };
}

export async function listArtistStats(): Promise<ArtistStat[]> {
  const client = sb();
  if (!client) return readDB((db) => [...db.artist_stats]);
  const { data } = await client
    .from("artist_stats")
    .select("*")
    .order("plays", { ascending: false });
  return (data ?? []) as ArtistStat[];
}

export async function refreshArtistStats(): Promise<void> {
  const client = sb();
  if (!client) {
    await mutateDB((db) => {
      const byArtist = new Map<string, number>();
      const names = new Map(db.artists.map((a) => [a.id, a.name]));
      for (const s of db.songs) {
        const name = names.get(s.artist_id) ?? s.artist_id;
        byArtist.set(name, (byArtist.get(name) ?? 0) + (s.plays_count ?? 0));
      }
      db.artist_stats = [...byArtist.entries()].map(([artist, plays]) => ({
        artist,
        plays,
        avg_listeners_during_song: Math.max(1, Math.round(plays / 20)),
        retention_percent: Math.min(98, Math.max(55, 65 + (plays % 30))),
        updated_at: new Date().toISOString(),
      }));
    });
    return;
  }
  await client.rpc("refresh_artist_stats");
}

/* --------------------- AUDITORÍA, SOLICITUDES, MENSAJES ---------------- */

export async function listAudit(limit = 40): Promise<AdminAudit[]> {
  const client = sb();
  if (!client) return readDB((db) => db.admin_audit.slice(0, limit));
  const { data } = await client
    .from("admin_audit")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(limit);
  return (data ?? []) as AdminAudit[];
}

export async function saveAudit(
  entry: Omit<AdminAudit, "id" | "created_at">,
): Promise<void> {
  const client = sb();
  if (!client) {
    await mutateDB((db) => {
      db.admin_audit.unshift({
        ...entry,
        id: randomUUID(),
        created_at: new Date().toISOString(),
      });
      if (db.admin_audit.length > 200) db.admin_audit = db.admin_audit.slice(0, 150);
    });
    return;
  }
  await client.from("admin_audit").insert(entry);
}

export async function listSubmissions(limit = 60): Promise<Submission[]> {
  const client = sb();
  if (!client) return readDB((db) => db.submissions.slice(0, limit));
  const { data } = await client
    .from("submissions")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(limit);
  return (data ?? []) as Submission[];
}

export async function createSubmission(
  input: Omit<Submission, "id" | "created_at" | "status">,
): Promise<Submission> {
  const client = sb();
  if (!client) {
    return mutateDB((db) => {
      const sub: Submission = {
        ...input,
        id: randomUUID(),
        status: "new",
        created_at: new Date().toISOString(),
      };
      db.submissions.unshift(sub);
      return sub;
    });
  }
  const { data, error } = await client
    .from("submissions")
    .insert({ ...input, status: "new" })
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data as Submission;
}

export async function updateSubmissionStatus(
  id: string,
  status: SubmissionStatus,
): Promise<Submission> {
  const client = sb();
  if (!client) {
    return mutateDB((db) => {
      const idx = db.submissions.findIndex((s) => s.id === id);
      if (idx < 0) throw new Error("Solicitud no encontrada.");
      db.submissions[idx] = { ...db.submissions[idx], status };
      return db.submissions[idx];
    });
  }
  const { data, error } = await client
    .from("submissions")
    .update({ status })
    .eq("id", id)
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data as Submission;
}

export async function deleteSubmission(id: string): Promise<void> {
  const client = sb();
  if (!client) {
    await mutateDB((db) => {
      db.submissions = db.submissions.filter((s) => s.id !== id);
    });
    return;
  }
  await client.from("submissions").delete().eq("id", id);
}

export async function listMessages(limit = 60): Promise<ListenerMessage[]> {
  const client = sb();
  if (!client) return readDB((db) => db.messages.slice(0, limit));
  const { data } = await client
    .from("messages")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(limit);
  return (data ?? []) as ListenerMessage[];
}

export async function createMessage(
  input: Omit<ListenerMessage, "id" | "created_at" | "status">,
): Promise<ListenerMessage> {
  const client = sb();
  if (!client) {
    return mutateDB((db) => {
      const msg: ListenerMessage = {
        ...input,
        id: randomUUID(),
        status: "pending",
        created_at: new Date().toISOString(),
      };
      db.messages.unshift(msg);
      return msg;
    });
  }
  const { data, error } = await client
    .from("messages")
    .insert({ ...input, status: "pending" })
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data as ListenerMessage;
}

export async function nextPendingMessage(): Promise<ListenerMessage | null> {
  const client = sb();
  if (!client) {
    return readDB(
      (db) =>
        db.messages
          .filter((m) => m.status === "pending")
          .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())[0] ??
        null,
    );
  }
  const { data } = await client
    .from("messages")
    .select("*")
    .eq("status", "pending")
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();
  return (data as ListenerMessage | null) ?? null;
}

export async function updateMessageStatus(
  id: string,
  status: MessageStatus,
): Promise<ListenerMessage> {
  const client = sb();
  if (!client) {
    return mutateDB((db) => {
      const idx = db.messages.findIndex((m) => m.id === id);
      if (idx < 0) throw new Error("Mensaje no encontrado.");
      db.messages[idx] = { ...db.messages[idx], status };
      return db.messages[idx];
    });
  }
  const { data, error } = await client
    .from("messages")
    .update({ status })
    .eq("id", id)
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data as ListenerMessage;
}

export async function deleteMessage(id: string): Promise<void> {
  const client = sb();
  if (!client) {
    await mutateDB((db) => {
      db.messages = db.messages.filter((m) => m.id !== id);
    });
    return;
  }
  await client.from("messages").delete().eq("id", id);
}

/* --------------------- TEMAS REALES POR LOCUTOR ---------------------- */

export async function listLocutorTopics(
  locutorId?: LocutorId,
  limit = 60,
): Promise<LocutorTopic[]> {
  const client = sb();
  if (!client) {
    return readDB((db) => {
      const list = db.locutor_topics ?? [];
      const filtered = locutorId ? list.filter((t) => t.locutor_id === locutorId) : list;
      return [...filtered]
        .sort((a, b) => new Date(b.fetched_at).getTime() - new Date(a.fetched_at).getTime())
        .slice(0, limit);
    });
  }

  let query = client
    .from("locutor_topics")
    .select("*")
    .order("used_count", { ascending: true })
    .order("fetched_at", { ascending: false })
    .limit(limit);
  if (locutorId) query = query.eq("locutor_id", locutorId);
  const { data, error } = await query;
  if (error) return [];
  return (data ?? []) as LocutorTopic[];
}

export async function upsertLocutorTopics(
  items: Omit<LocutorTopic, "id" | "used_count" | "last_used_at">[],
): Promise<void> {
  if (!items.length) return;
  const client = sb();
  if (!client) {
    await mutateDB((db) => {
      const existing = db.locutor_topics ?? [];
      for (const item of items) {
        const idx = existing.findIndex(
          (t) => t.locutor_id === item.locutor_id && t.title_key === item.title_key,
        );
        if (idx >= 0) {
          existing[idx] = {
            ...existing[idx],
            summary: item.summary,
            url: item.url,
            fetched_at: item.fetched_at,
          };
        } else {
          existing.push({
            id: randomUUID(),
            used_count: 0,
            last_used_at: null,
            ...item,
          });
        }
      }
      db.locutor_topics = existing.slice(-300);
    });
    return;
  }

  const { error } = await client
    .from("locutor_topics")
    .upsert(items, { onConflict: "locutor_id,title_key", ignoreDuplicates: false });
  if (error) {
    console.error("No se pudieron guardar locutor_topics:", error.message);
  }
}

export async function markLocutorTopicUsed(id: string): Promise<void> {
  const client = sb();
  const now = new Date().toISOString();
  if (!client) {
    await mutateDB((db) => {
      const found = (db.locutor_topics ?? []).find((t) => t.id === id);
      if (found) {
        found.used_count += 1;
        found.last_used_at = now;
      }
    });
    return;
  }

  const { data } = await client
    .from("locutor_topics")
    .select("used_count")
    .eq("id", id)
    .single();
  const nextCount = ((data as { used_count?: number } | null)?.used_count ?? 0) + 1;
  await client
    .from("locutor_topics")
    .update({ used_count: nextCount, last_used_at: now })
    .eq("id", id);
}
