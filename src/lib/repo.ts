/**
 * Única puerta de acceso a datos de toda la aplicación (patrón Repositorio).
 *
 * Por qué existe:
 * - Desacopla los Server Components y los route handlers (`/api/*`) del motor de
 *   almacenamiento. Si están configuradas `SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY`,
 *   opera contra PostgreSQL en Supabase; si faltan, usa `.data/db.json` en disco para
 *   que cualquier contribuidor pueda levantar el proyecto sin cuentas ni llaves.
 * - Concentra además el uso de la `service_role` exclusivamente en el servidor: el
 *   navegador nunca habla directo con Supabase para escritura ni tablas privadas.
 *
 * Cuándo tocar este archivo:
 * - Solo cuando se agregue o cambie una tabla/columna mediante una nueva migración SQL
 *   en `supabase/migrations/`. Mantén siempre paridad entre la rama Supabase y la local.
 */
import { randomUUID } from "node:crypto";
import { mutateDB, readDB } from "./local-store";
import { serverSupabase } from "./supabase";
import type {
  AdminAudit,
  AdminData,
  Artist,
  ArtistStat,
  Host,
  HostId,
  HostTopic,
  ListeningSession,
  ListenerMessage,
  LocalContext,
  MessageStatus,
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

function fail(context: string, error: { message: string } | null): never {
  throw new Error(`${context}: ${error?.message ?? "error desconocido"}`);
}

const byNewest = <T extends { created_at: string }>(a: T, b: T) =>
  new Date(b.created_at).getTime() - new Date(a.created_at).getTime();

/* ------------------------------- LECTURAS ------------------------------- */

export async function listHosts(): Promise<Host[]> {
  const client = sb();
  if (!client) return readDB((db) => db.hosts);
  const { data, error } = await client.from("hosts").select("*");
  if (error) fail("No se pudieron leer los hosts", error);
  return (data ?? []) as Host[];
}

export async function getHost(id: HostId): Promise<Host | null> {
  const hosts = await listHosts();
  return hosts.find((h) => h.id === id) ?? null;
}

export async function listArtists(includeInactive = false): Promise<Artist[]> {
  const client = sb();
  if (!client) {
    return readDB((db) =>
      db.artists
        .filter((a) => includeInactive || a.is_active)
        .sort((a, b) => a.name.localeCompare(b.name, "es")),
    );
  }
  let query = client.from("artists").select("*").order("name");
  if (!includeInactive) query = query.eq("is_active", true);
  const { data, error } = await query;
  if (error) fail("No se pudieron leer los artistas", error);
  return (data ?? []) as Artist[];
}

export async function listSongs(includeInactive = true): Promise<SongWithArtist[]> {
  const client = sb();
  if (!client) {
    const { songs, artists } = await readDB((db) => ({ songs: db.songs, artists: db.artists }));
    const active = new Set(artists.filter((a) => a.is_active).map((a) => a.id));
    return songs
      .filter((s) => includeInactive || active.has(s.artist_id))
      .map((s) => ({ ...s, artist: artists.find((a) => a.id === s.artist_id) ?? null }))
      .sort((a, b) => a.title.localeCompare(b.title, "es"));
  }
  const { data, error } = await client
    .from("songs")
    .select("*, artist:artists(*)")
    .order("title");
  if (error) fail("No se pudieron leer las canciones", error);
  return ((data ?? []) as unknown[]).map((row) => {
    const r = row as Record<string, unknown>;
    return { ...(r as unknown as Song), artist: (r.artist as Artist) ?? null };
  });
}

export async function getSongById(id: string): Promise<Song | null> {
  const client = sb();
  if (!client) {
    return readDB((db) => db.songs.find((s) => s.id === id) ?? null);
  }
  const { data, error } = await client
    .from("songs")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (error) return null;
  return (data as Song) ?? null;
}

export async function listSponsors(): Promise<Sponsor[]> {
  const client = sb();
  if (!client) return readDB((db) => db.sponsors);
  const { data, error } = await client.from("sponsors").select("*").order("name");
  if (error) fail("No se pudieron leer los patrocinadores", error);
  return (data ?? []) as Sponsor[];
}

export async function getLatestContext(): Promise<LocalContext | null> {
  const client = sb();
  if (!client) {
    return readDB((db) => {
      const list = [...db.local_context].sort(byNewest);
      return list[0] ?? null;
    });
  }
  const { data, error } = await client
    .from("local_context")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) fail("No se pudo leer el contexto local", error);
  return (data as LocalContext) ?? null;
}

export async function listSegments(limit = 24): Promise<VoiceSegment[]> {
  const client = sb();
  if (!client) {
    return readDB((db) => [...db.voice_segments].sort(byNewest).slice(0, limit));
  }
  const { data, error } = await client
    .from("voice_segments")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) fail("No se pudieron leer los segmentos", error);
  return (data ?? []) as VoiceSegment[];
}

export async function listArtistStats(): Promise<ArtistStat[]> {
  const client = sb();
  if (client) {
    const { data, error } = await client
      .from("artist_stats")
      .select("*")
      .order("plays", { ascending: false });
    if (!error && data && data.length > 0) return data as ArtistStat[];
    // Si la migración 0002 aún no corrió, caemos al cálculo en memoria.
  }

  const [artists, songs, sessions] = await Promise.all([
    listArtists(true),
    listSongs(true),
    listSessions(),
  ]);
  return artists
    .map((artist) => {
      const plays = songs
        .filter((s) => s.artist_id === artist.id)
        .reduce((sum, s) => sum + (s.plays_count ?? 0), 0);
      const live = sessions.filter(
        (s) => s.current_artist === artist.name && isRecent(s.last_heartbeat, 60),
      ).length;
      return {
        artist: artist.name,
        plays,
        avg_listeners_during_song: Math.max(live, Math.round(plays / 18)),
        retention_percent: Math.min(96, Math.round(50 + plays / 30)),
      };
    })
    .sort((a, b) => b.plays - a.plays);
}

export async function listAudit(limit = 20): Promise<AdminAudit[]> {
  const client = sb();
  if (!client) {
    return readDB((db) => [...db.admin_audit].sort(byNewest).slice(0, limit));
  }
  const { data, error } = await client
    .from("admin_audit")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(limit);
  // La tabla llega con la migración 0002. Si aún no está, el panel no se rompe.
  if (error) return [];
  return (data ?? []) as AdminAudit[];
}

export async function listSubmissions(limit = 100): Promise<Submission[]> {
  const client = sb();
  if (!client) {
    return readDB((db) => [...db.submissions].sort(byNewest).slice(0, limit));
  }
  const { data, error } = await client
    .from("submissions")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(limit);
  // La tabla llega con la migración 0003. Si aún no está, el panel sigue vivo.
  if (error) return [];
  return (data ?? []) as Submission[];
}

export async function listSessions(): Promise<ListeningSession[]> {
  const client = sb();
  if (!client) return readDB((db) => db.listening_sessions);
  const since = new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString();
  const { data, error } = await client
    .from("listening_sessions")
    .select("*")
    .gte("last_heartbeat", since);
  if (error) return [];
  return (data ?? []) as ListeningSession[];
}

function isRecent(iso: string, seconds: number): boolean {
  return Date.now() - new Date(iso).getTime() < seconds * 1000;
}

export async function getAdminData(): Promise<AdminData> {
  const [hosts, artists, songs, sponsors, context, stats, segments, sessions, audit, submissions, messages] =
    await Promise.all([
      listHosts(),
      listArtists(true),
      listSongs(true),
      listSponsors(),
      getLatestContext(),
      listArtistStats(),
      listSegments(12),
      listSessions(),
      listAudit(20),
      listSubmissions(100),
      listMessages(100),
    ]);

  const now = Date.now();
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);

  const cityMap = new Map<string, number>();
  for (const s of sessions) {
    if (!s.city) continue;
    if (now - new Date(s.last_heartbeat).getTime() > 1000 * 60 * 60 * 24) continue;
    cityMap.set(s.city, (cityMap.get(s.city) ?? 0) + 1);
  }

  return {
    hosts,
    artists,
    songs,
    sponsors,
    context,
    stats,
    segments,
    sessions: {
      active: sessions.filter((s) => isRecent(s.last_heartbeat, 45)).length,
      totalToday: sessions.filter(
        (s) => new Date(s.last_heartbeat).getTime() >= startOfDay.getTime(),
      ).length,
      cities: [...cityMap.entries()]
        .map(([city, count]) => ({ city, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 6),
    },
    audit,
    submissions,
    messages,
    mode: clientMode(),
  };
}

function clientMode(): "supabase" | "local" {
  return sb() ? "supabase" : "local";
}

/* ------------------------------- ESCRITURAS ------------------------------ */

export type ArtistInput = {
  name: string;
  city: string;
  state: string;
  genre: string;
  bio_short: string | null;
  instagram: string | null;
  is_active: boolean;
};

export async function createArtist(input: ArtistInput): Promise<Artist> {
  const client = sb();
  const row: Artist = {
    id: randomUUID(),
    created_at: new Date().toISOString(),
    ...input,
  };
  if (!client) {
    return mutateDB((db) => {
      db.artists.push(row);
      return row;
    });
  }
  const { data, error } = await client.from("artists").insert(row).select().single();
  if (error) fail("No se pudo crear el artista", error);
  return data as Artist;
}

export async function updateArtist(id: string, patch: Partial<ArtistInput>): Promise<Artist> {
  const client = sb();
  if (!client) {
    return mutateDB((db) => {
      const found = db.artists.find((a) => a.id === id);
      if (!found) throw new Error("Artista no encontrado");
      Object.assign(found, patch);
      return found;
    });
  }
  const { data, error } = await client
    .from("artists")
    .update(patch)
    .eq("id", id)
    .select()
    .single();
  if (error) fail("No se pudo actualizar el artista", error);
  return data as Artist;
}

export async function deleteArtist(id: string): Promise<void> {
  const client = sb();
  if (!client) {
    await mutateDB((db) => {
      db.artists = db.artists.filter((a) => a.id !== id);
      db.songs = db.songs.filter((s) => s.artist_id !== id);
    });
    return;
  }
  const { error } = await client.from("artists").delete().eq("id", id);
  if (error) fail("No se pudo eliminar el artista", error);
}

export type SongInput = {
  artist_id: string;
  title: string;
  file_url: string;
  cover_url?: string | null;
  duration_sec: number;
  genre: string;
};

export async function createSong(input: SongInput): Promise<Song> {
  const client = sb();
  const row: Song = {
    id: randomUUID(),
    plays_count: 0,
    created_at: new Date().toISOString(),
    ...input,
    cover_url: input.cover_url ?? null,
  };
  if (!client) {
    return mutateDB((db) => {
      db.songs.push(row);
      return row;
    });
  }
  const { data, error } = await client.from("songs").insert(row).select().single();
  if (error) fail("No se pudo crear la canción", error);
  return data as Song;
}

export async function updateSong(id: string, patch: Partial<SongInput>): Promise<Song> {
  const client = sb();
  if (!client) {
    return mutateDB((db) => {
      const found = db.songs.find((s) => s.id === id);
      if (!found) throw new Error("Canción no encontrada");
      Object.assign(found, patch);
      return found;
    });
  }
  const { data, error } = await client.from("songs").update(patch).eq("id", id).select().single();
  if (error) fail("No se pudo actualizar la canción", error);
  return data as Song;
}

export async function deleteSong(id: string): Promise<void> {
  const client = sb();
  if (!client) {
    await mutateDB((db) => {
      db.songs = db.songs.filter((s) => s.id !== id);
    });
    return;
  }
  const { error } = await client.from("songs").delete().eq("id", id);
  if (error) fail("No se pudo eliminar la canción", error);
}

export type HostInput = {
  personality_prompt: string;
  elevenlabs_voice_id: string;
  voice_settings: Host["voice_settings"];
  genre_focus: string;
  catchphrase: string;
  block_hours: string;
  photo_url?: string | null;
};

export async function updateHost(id: HostId, patch: Partial<HostInput>): Promise<Host> {
  const client = sb();
  if (!client) {
    return mutateDB((db) => {
      const found = db.hosts.find((h) => h.id === id);
      if (!found) throw new Error("Host no encontrado");
      Object.assign(found, patch);
      return found;
    });
  }
  const { data, error } = await client.from("hosts").update(patch).eq("id", id).select().single();
  if (error) fail("No se pudo actualizar el host", error);
  return data as Host;
}

export type SponsorInput = {
  name: string;
  block: string;
  message_text: string;
  is_active: boolean;
};

export async function createSponsor(input: SponsorInput): Promise<Sponsor> {
  const client = sb();
  const row: Sponsor = { id: randomUUID(), ...input };
  if (!client) {
    return mutateDB((db) => {
      db.sponsors.push(row);
      return row;
    });
  }
  const { data, error } = await client.from("sponsors").insert(row).select().single();
  if (error) fail("No se pudo crear el patrocinador", error);
  return data as Sponsor;
}

export async function updateSponsor(id: string, patch: Partial<SponsorInput>): Promise<Sponsor> {
  const client = sb();
  if (!client) {
    return mutateDB((db) => {
      const found = db.sponsors.find((s) => s.id === id);
      if (!found) throw new Error("Patrocinador no encontrado");
      Object.assign(found, patch);
      return found;
    });
  }
  const { data, error } = await client
    .from("sponsors")
    .update(patch)
    .eq("id", id)
    .select()
    .single();
  if (error) fail("No se pudo actualizar el patrocinador", error);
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
  if (error) fail("No se pudo eliminar el patrocinador", error);
}

export async function insertContext(ctx: LocalContext): Promise<LocalContext> {
  const client = sb();
  if (!client) {
    return mutateDB((db) => {
      const row = { ...ctx, id: db.local_context.length + 1 };
      db.local_context.push(row);
      return row;
    });
  }
  const { data, error } = await client
    .from("local_context")
    .insert({ ...ctx, id: undefined })
    .select()
    .single();
  if (error) fail("No se pudo guardar el contexto local", error);
  return data as LocalContext;
}

export async function insertSegment(segment: VoiceSegment): Promise<VoiceSegment> {
  const client = sb();
  if (!client) {
    return mutateDB((db) => {
      db.voice_segments.unshift(segment);
      db.voice_segments = db.voice_segments.slice(0, 100);
      return segment;
    });
  }
  const { data, error } = await client.from("voice_segments").insert(segment).select().single();
  if (error) fail("No se pudo guardar el segmento", error);
  return data as VoiceSegment;
}

export async function refreshArtistStats(): Promise<void> {
  const client = sb();
  if (!client) {
    await listArtistStats();
    return;
  }
  const { error } = await client.rpc("refresh_artist_stats");
  if (error) fail("No se pudieron recalcular las métricas", error);
}

export async function insertAudit(
  input: Omit<AdminAudit, "id" | "created_at">,
): Promise<void> {
  const client = sb();
  const row: AdminAudit = {
    id: randomUUID(),
    created_at: new Date().toISOString(),
    ...input,
  };
  if (!client) {
    await mutateDB((db) => {
      db.admin_audit.unshift(row);
      db.admin_audit = db.admin_audit.slice(0, 200);
    });
    return;
  }
  const { error } = await client.from("admin_audit").insert(row);
  if (error) throw new Error(`No se pudo registrar la auditoría: ${error.message}`);
}

export type SubmissionInput = {
  kind: Submission["kind"];
  name: string;
  email: string;
  phone: string | null;
  city: string | null;
  links: string | null;
  message: string;
  source: string | null;
  ip: string | null;
};

export async function createSubmission(input: SubmissionInput): Promise<Submission> {
  const client = sb();
  const row: Submission = {
    id: randomUUID(),
    created_at: new Date().toISOString(),
    status: "new",
    ...input,
  };
  if (!client) {
    return mutateDB((db) => {
      db.submissions.unshift(row);
      db.submissions = db.submissions.slice(0, 500);
      return row;
    });
  }
  const { data, error } = await client.from("submissions").insert(row).select().single();
  if (error) fail("No se pudo guardar la solicitud", error);
  return data as Submission;
}

export async function updateSubmissionStatus(
  id: string,
  status: SubmissionStatus,
): Promise<void> {
  const client = sb();
  if (!client) {
    await mutateDB((db) => {
      const found = db.submissions.find((s) => s.id === id);
      if (found) found.status = status;
    });
    return;
  }
  const { error } = await client.from("submissions").update({ status }).eq("id", id);
  if (error) fail("No se pudo actualizar la solicitud", error);
}

export async function deleteSubmission(id: string): Promise<void> {
  const client = sb();
  if (!client) {
    await mutateDB((db) => {
      db.submissions = db.submissions.filter((s) => s.id !== id);
    });
    return;
  }
  const { error } = await client.from("submissions").delete().eq("id", id);
  if (error) fail("No se pudo eliminar la solicitud", error);
}

/* ---------------------- MENSAJES / DEDICATORIAS ---------------------- */

export async function listMessages(limit = 100): Promise<ListenerMessage[]> {
  const client = sb();
  if (!client) {
    return readDB((db) =>
      [...(db.messages ?? [])].sort(byNewest).slice(0, limit),
    );
  }
  const { data, error } = await client
    .from("messages")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(limit);
  // La tabla llega con la migración 0004. Si aún no está, el panel sigue vivo.
  if (error) return [];
  return (data ?? []) as ListenerMessage[];
}

export type MessageInput = {
  name: string | null;
  message: string;
  source: string | null;
  ip: string | null;
};

export async function createMessage(input: MessageInput): Promise<ListenerMessage> {
  const client = sb();
  const row: ListenerMessage = {
    id: randomUUID(),
    created_at: new Date().toISOString(),
    status: "pending",
    ...input,
  };
  if (!client) {
    return mutateDB((db) => {
      db.messages = db.messages ?? [];
      db.messages.unshift(row);
      db.messages = db.messages.slice(0, 500);
      return row;
    });
  }
  const { data, error } = await client.from("messages").insert(row).select().single();
  if (error) fail("No se pudo guardar el mensaje", error);
  return data as ListenerMessage;
}

export async function nextPendingMessage(): Promise<ListenerMessage | null> {
  const messages = await listMessages(100);
  return messages.find((item) => item.status === "pending") ?? null;
}

export async function updateMessageStatus(
  id: string,
  status: MessageStatus,
): Promise<void> {
  const client = sb();
  if (!client) {
    await mutateDB((db) => {
      const found = (db.messages ?? []).find((item) => item.id === id);
      if (found) found.status = status;
    });
    return;
  }
  const { error } = await client.from("messages").update({ status }).eq("id", id);
  if (error) fail("No se pudo actualizar el mensaje", error);
}

export async function deleteMessage(id: string): Promise<void> {
  const client = sb();
  if (!client) {
    await mutateDB((db) => {
      db.messages = (db.messages ?? []).filter((item) => item.id !== id);
    });
    return;
  }
  const { error } = await client.from("messages").delete().eq("id", id);
  if (error) fail("No se pudo eliminar el mensaje", error);
}

export async function touchSession(session: ListeningSession): Promise<void> {
  const client = sb();
  if (!client) {
    await mutateDB((db) => {
      const idx = db.listening_sessions.findIndex((s) => s.session_id === session.session_id);
      if (idx >= 0) db.listening_sessions[idx] = session;
      else db.listening_sessions.push(session);
      db.listening_sessions = db.listening_sessions
        .filter((s) => Date.now() - new Date(s.last_heartbeat).getTime() < 1000 * 60 * 60 * 24)
        .slice(-500);
    });
    return;
  }
  const { error } = await client
    .from("listening_sessions")
    .upsert(session, { onConflict: "session_id" });
  if (error) fail("No se pudo registrar el heartbeat", error);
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
    await client
      .from("songs")
      .select("plays_count")
      .eq("id", songId)
      .single()
      .then(({ data }) => {
        const current = (data as { plays_count: number } | null)?.plays_count ?? 0;
        return client.from("songs").update({ plays_count: current + 1 }).eq("id", songId);
      });
  }
}

/* --------------------- TEMAS REALES POR LOCUTOR ---------------------- */

export async function listHostTopics(hostId?: HostId, limit = 60): Promise<HostTopic[]> {
  const client = sb();
  if (!client) {
    return readDB((db) => {
      const list = db.host_topics ?? [];
      const filtered = hostId ? list.filter((t) => t.host_id === hostId) : list;
      return [...filtered]
        .sort((a, b) => new Date(b.fetched_at).getTime() - new Date(a.fetched_at).getTime())
        .slice(0, limit);
    });
  }

  let query = client
    .from("host_topics")
    .select("*")
    .order("used_count", { ascending: true })
    .order("fetched_at", { ascending: false })
    .limit(limit);
  if (hostId) query = query.eq("host_id", hostId);
  const { data, error } = await query;
  if (error) return [];
  return (data ?? []) as HostTopic[];
}

export async function upsertHostTopics(
  items: Omit<HostTopic, "id" | "used_count" | "last_used_at">[],
): Promise<void> {
  if (!items.length) return;
  const client = sb();
  if (!client) {
    await mutateDB((db) => {
      const existing = db.host_topics ?? [];
      for (const item of items) {
        const idx = existing.findIndex(
          (t) => t.host_id === item.host_id && t.title_key === item.title_key,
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
      db.host_topics = existing.slice(-300);
    });
    return;
  }

  const { error } = await client
    .from("host_topics")
    .upsert(items, { onConflict: "host_id,title_key", ignoreDuplicates: false });
  if (error) {
    console.error("No se pudieron guardar host_topics:", error.message);
  }
}

export async function markHostTopicUsed(id: string): Promise<void> {
  const client = sb();
  const now = new Date().toISOString();
  if (!client) {
    await mutateDB((db) => {
      const found = (db.host_topics ?? []).find((t) => t.id === id);
      if (found) {
        found.used_count += 1;
        found.last_used_at = now;
      }
    });
    return;
  }

  const { data } = await client
    .from("host_topics")
    .select("used_count")
    .eq("id", id)
    .single();
  const nextCount = ((data as { used_count?: number } | null)?.used_count ?? 0) + 1;
  await client
    .from("host_topics")
    .update({ used_count: nextCount, last_used_at: now })
    .eq("id", id);
}
