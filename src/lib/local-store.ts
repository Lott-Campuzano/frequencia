/**
 * Almacén local en JSON (`.data/db.json`) para operar La Freqüencia sin Supabase.
 *
 * Por qué existe y cómo evita corrupción de datos:
 * - Permite que cualquier contribuidor levante toda la estación localmente (radio,
 *   catálogo, panel `/admin`, Rewind por IP, anuncios, moderación y protocolos de
 *   emergencia) sin crear cuentas ni bases externas.
 * - Serializa escrituras mediante una cadena de promesas (`store.chain`) y guarda
 *   de forma atómica (`.tmp` + `rename`) para prevenir truncamientos concurrentes.
 */
import { promises as fs } from "node:fs";
import path from "node:path";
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
  LocutorTopic,
  MediaSecurityLog,
  ModerationLog,
  ModerationTerm,
  Song,
  Sponsor,
  Submission,
  VoiceClipPoolEntry,
  VoiceSegment,
} from "./types";
import {
  SEED_ANNOUNCEMENTS,
  SEED_ARTISTS,
  SEED_CONTEXT,
  SEED_EMERGENCY_STATE,
  SEED_LOCUTORES,
  SEED_MODERATION_TERMS,
  SEED_SONGS,
  SEED_SPONSORS,
} from "./seed";

export type LocalRewindEvent = {
  id: string;
  ip_hash: string;
  locutor_id: string | null;
  locutor_name: string | null;
  genre: string | null;
  section: string;
  topic: string | null;
  duration_sec: number;
  created_at: string;
};

export type LocalDB = {
  locutores: Locutor[];
  artists: Artist[];
  songs: Song[];
  local_context: LocalContext[];
  sponsors: Sponsor[];
  announcements: Announcement[];
  moderation_terms: ModerationTerm[];
  moderation_logs: ModerationLog[];
  media_security_logs: MediaSecurityLog[];
  rewind_events: LocalRewindEvent[];
  emergency_state: EmergencyState;
  voice_segments: VoiceSegment[];
  voice_clip_pool: VoiceClipPoolEntry[];
  listening_sessions: ListeningSession[];
  artist_stats: ArtistStat[];
  admin_audit: AdminAudit[];
  submissions: Submission[];
  messages: ListenerMessage[];
  locutor_topics: LocutorTopic[];
};

const DATA_DIR = path.join(process.cwd(), ".data");
const DATA_FILE = path.join(DATA_DIR, "db.json");

function seedDB(): LocalDB {
  return {
    locutores: SEED_LOCUTORES.map((l) => ({ ...l })),
    artists: SEED_ARTISTS.map((a) => ({
      ...a,
      created_at: a.created_at ?? new Date().toISOString(),
    })),
    songs: SEED_SONGS.map((s) => ({ ...s })),
    local_context: [{ ...SEED_CONTEXT, created_at: new Date().toISOString() }],
    sponsors: SEED_SPONSORS.map((s) => ({ ...s })),
    announcements: SEED_ANNOUNCEMENTS.map((a) => ({ ...a })),
    moderation_terms: SEED_MODERATION_TERMS.map((t) => ({ ...t })),
    moderation_logs: [],
    media_security_logs: [],
    rewind_events: [],
    emergency_state: { ...SEED_EMERGENCY_STATE },
    voice_segments: [],
    voice_clip_pool: [],
    listening_sessions: [],
    artist_stats: [],
    admin_audit: [],
    submissions: [],
    messages: [],
    locutor_topics: [],
  };
}

type Store = {
  db: LocalDB | null;
  loading: Promise<LocalDB> | null;
  chain: Promise<unknown>;
};

const globalStore = globalThis as unknown as { __frequenciaStore?: Store };
const store: Store =
  globalStore.__frequenciaStore ??
  (globalStore.__frequenciaStore = { db: null, loading: null, chain: Promise.resolve() });

async function load(): Promise<LocalDB> {
  if (store.db) return store.db;
  if (store.loading) return store.loading;
  store.loading = (async () => {
    try {
      const raw = await fs.readFile(DATA_FILE, "utf8");
      const parsed = JSON.parse(raw) as Partial<LocalDB>;
      store.db = normalize(parsed);
    } catch {
      const fresh = seedDB();
      store.db = fresh;
      await persist(fresh);
    }
    return store.db;
  })();
  return store.loading;
}

function normalize(db: Partial<LocalDB>): LocalDB {
  return {
    locutores: db.locutores?.length ? db.locutores : SEED_LOCUTORES.map((l) => ({ ...l })),
    artists: db.artists ?? [],
    songs: db.songs ?? [],
    local_context: db.local_context ?? [],
    sponsors: db.sponsors ?? [],
    announcements: db.announcements?.length
      ? db.announcements
      : SEED_ANNOUNCEMENTS.map((a) => ({ ...a })),
    moderation_terms: db.moderation_terms ?? [],
    moderation_logs: db.moderation_logs ?? [],
    media_security_logs: db.media_security_logs ?? [],
    rewind_events: db.rewind_events ?? [],
    emergency_state: db.emergency_state ?? { ...SEED_EMERGENCY_STATE },
    voice_segments: db.voice_segments ?? [],
    listening_sessions: db.listening_sessions ?? [],
    artist_stats: db.artist_stats ?? [],
    admin_audit: db.admin_audit ?? [],
    submissions: db.submissions ?? [],
    messages: db.messages ?? [],
    locutor_topics: db.locutor_topics ?? [],
    voice_clip_pool: db.voice_clip_pool ?? [],
  };
}

async function persist(db: LocalDB): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const tmp = `${DATA_FILE}.${process.pid}.${Date.now()}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(db, null, 2), "utf8");
  await fs.rename(tmp, DATA_FILE);
}

export async function readDB<T>(reader: (db: LocalDB) => T): Promise<T> {
  const db = await load();
  return reader(db);
}

export async function mutateDB<T>(mutation: (db: LocalDB) => T | Promise<T>): Promise<T> {
  const run = store.chain.then(async () => {
    const db = await load();
    const result = await mutation(db);
    await persist(db);
    return result;
  });
  store.chain = run.catch(() => undefined);
  return run;
}

export async function resetLocalDB(): Promise<void> {
  store.db = null;
  store.loading = null;
  await fs.rm(DATA_FILE, { force: true });
}
