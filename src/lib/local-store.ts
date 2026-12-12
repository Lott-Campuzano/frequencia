/**
 * Almacén local en JSON (`.data/db.json`) para operar La Freqüencia sin Supabase.
 *
 * Por qué existe y cómo evita corrupción de datos:
 * - Permite que cualquier contribuidor clone el proyecto y pruebe toda la app (reproductor,
 *   catálogo, panel `/admin`, dedicatorias y solicitudes) sin crear cuentas ni bases externas.
 * - Serializa todas las escrituras mediante una cadena de promesas (`store.chain`) y guarda
 *   de forma atómica (`.tmp` + `rename`) para que dos peticiones simultáneas nunca trunquen
 *   ni corrompan `db.json`.
 * - Mantiene el estado en `globalThis.__frequenciaStore` para sobrevivir recargas en caliente
 *   de Next.js en desarrollo sin recargar el disco en cada petición.
 *
 * Cuándo se usa:
 * - Automáticamente desde `src/lib/repo.ts` cuando faltan `SUPABASE_URL` o `SUPABASE_SERVICE_ROLE_KEY`.
 */
import { promises as fs } from "node:fs";
import path from "node:path";
import type {
  AdminAudit,
  Artist,
  ArtistStat,
  Host,
  HostTopic,
  ListenerMessage,
  ListeningSession,
  LocalContext,
  Song,
  Sponsor,
  Submission,
  VoiceSegment,
} from "./types";
import {
  SEED_ARTISTS,
  SEED_CONTEXT,
  SEED_HOSTS,
  SEED_SONGS,
  SEED_SPONSORS,
} from "./seed";

export type LocalDB = {
  hosts: Host[];
  artists: Artist[];
  songs: Song[];
  local_context: LocalContext[];
  sponsors: Sponsor[];
  voice_segments: VoiceSegment[];
  listening_sessions: ListeningSession[];
  artist_stats: ArtistStat[];
  admin_audit: AdminAudit[];
  submissions: Submission[];
  messages: ListenerMessage[];
  host_topics: HostTopic[];
};

const DATA_DIR = path.join(process.cwd(), ".data");
const DATA_FILE = path.join(DATA_DIR, "db.json");

function seedDB(): LocalDB {
  return {
    hosts: SEED_HOSTS.map((h) => ({ ...h })),
    artists: SEED_ARTISTS.map((a) => ({ ...a, created_at: a.created_at ?? new Date().toISOString() })),
    songs: SEED_SONGS.map((s) => ({ ...s })),
    local_context: [{ ...SEED_CONTEXT, created_at: new Date().toISOString() }],
    sponsors: SEED_SPONSORS.map((s) => ({ ...s })),
    voice_segments: [],
    listening_sessions: [],
    artist_stats: [],
    admin_audit: [],
    submissions: [],
    messages: [],
    host_topics: [],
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
      const parsed = JSON.parse(raw) as LocalDB;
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

function normalize(db: LocalDB): LocalDB {
  return {
    hosts: db.hosts?.length ? db.hosts : SEED_HOSTS,
    artists: db.artists ?? [],
    songs: db.songs ?? [],
    local_context: db.local_context ?? [],
    sponsors: db.sponsors ?? [],
    voice_segments: db.voice_segments ?? [],
    listening_sessions: db.listening_sessions ?? [],
    artist_stats: db.artist_stats ?? [],
    admin_audit: db.admin_audit ?? [],
    submissions: db.submissions ?? [],
    messages: db.messages ?? [],
    host_topics: db.host_topics ?? [],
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
