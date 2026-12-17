/**
 * Motor de almacenamiento, reciclaje aleatorio, TTL y cuota estricta de 3 GB en Cloudflare R2 (v3.1.0).
 *
 * Reglas operativas (Sección 3.3):
 * - Bucket público R2 por defecto: `https://pub-249b2bd4336b43ff90bfd35318520398.r2.dev`
 * - Guarda y recupera cortinas, cortes, transiciones, intervenciones y piezas de locutores.
 * - **Reciclaje aleatorio:** cada clip y cada guion de OpenAI se genera una sola vez y se
 *   recicla aleatoriamente entre oyentes para minimizar costos de ElevenLabs y OpenAI.
 * - **Vigencia (TTL):**
 *   - Clips reutilizables (`reusable`, `transition`, `curtain`): **30 días** -> al expirar se eliminan.
 *   - Clips de noticias (`news`): **24 horas** -> al expirar se eliminan para generar noticias frescas.
 * - **Tope máximo estricto de `3 GB`:** al acercarse o alcanzar `3 GB`, primero depura expirados
 *   por TTL y después elimina los clips más antiguos / menos reproducidos hasta bajar al 90% (`2.7 GB`).
 * - **Cero dependencias externas (0 CVE):** firma las peticiones S3 de Cloudflare R2 con
 *   AWS Signature Version 4 usando exclusivamente `node:crypto`.
 */
import { createHash, createHmac, randomUUID } from "node:crypto";
import { mutateDB, readDB } from "./local-store";
import { storeVoiceAudioDetailed } from "./storage";
import { serverSupabase } from "./supabase";
import type {
  DomesticSfxKind,
  LocutorId,
  R2PoolStats,
  VoiceClipKind,
  VoiceClipPoolEntry,
} from "./types";

export const R2_DEFAULT_PUBLIC_URL = "https://pub-249b2bd4336b43ff90bfd35318520398.r2.dev";
/** Tope estricto del pool de clips en Cloudflare R2: 3 GiB exactos. */
export const R2_MAX_POOL_BYTES = 3 * 1024 * 1024 * 1024;
/** Margen seguro de depuración (90 % = ~2.7 GiB) al acercarse al tope de 3 GB. */
export const R2_EVICTION_TARGET_BYTES = Math.floor(R2_MAX_POOL_BYTES * 0.9);
/** Vigencia mínima de clips reutilizables (cortinas, transiciones, charlas): 30 días. */
export const REUSABLE_CLIP_TTL_DAYS = 30;
export const REUSABLE_CLIP_TTL_MS = REUSABLE_CLIP_TTL_DAYS * 24 * 60 * 60 * 1000;
/** Vigencia máxima de clips de noticias: 24 horas. */
export const NEWS_CLIP_TTL_HOURS = 24;
export const NEWS_CLIP_TTL_MS = NEWS_CLIP_TTL_HOURS * 60 * 60 * 1000;

export type R2Config = {
  accountId: string;
  accessKeyId: string;
  secretAccessKey: string;
  bucketName: string;
  publicBaseUrl: string;
  endpointUrl: string;
};

export function getR2PublicBaseUrl(): string {
  return (process.env.R2_PUBLIC_URL?.trim() || R2_DEFAULT_PUBLIC_URL).replace(/\/+$/, "");
}

export function getR2Config(override?: Partial<R2Config>): R2Config | null {
  const accountId = (override?.accountId ?? process.env.R2_ACCOUNT_ID ?? "").trim();
  const accessKeyId = (override?.accessKeyId ?? process.env.R2_ACCESS_KEY_ID ?? "").trim();
  const secretAccessKey = (override?.secretAccessKey ?? process.env.R2_SECRET_ACCESS_KEY ?? "").trim();
  const bucketName = (override?.bucketName ?? process.env.R2_BUCKET_NAME ?? "frequencia-clips").trim();
  const publicBaseUrl = (override?.publicBaseUrl ?? getR2PublicBaseUrl()).replace(/\/+$/, "");
  const endpointUrl = (
    override?.endpointUrl ??
    process.env.R2_ENDPOINT_URL ??
    (accountId ? `https://${accountId}.r2.cloudflarestorage.com` : "")
  )
    .trim()
    .replace(/\/+$/, "");

  if (!accessKeyId || !secretAccessKey || !endpointUrl || !bucketName) {
    return null;
  }
  return { accountId, accessKeyId, secretAccessKey, bucketName, publicBaseUrl, endpointUrl };
}

export function computeClipExpiresAt(kind: VoiceClipKind, nowMs = Date.now()): string {
  const ttl = kind === "news" ? NEWS_CLIP_TTL_MS : REUSABLE_CLIP_TTL_MS;
  return new Date(nowMs + ttl).toISOString();
}

export function hashScriptText(text: string): string {
  return createHash("sha256")
    .update(text.trim().toLowerCase().replace(/\s+/g, " "))
    .digest("hex")
    .slice(0, 32);
}

/* --------------------- AWS SIGNATURE V4 (SIN DEPENDENCIAS) --------------------- */

function sha256Hex(data: Buffer | string): string {
  return createHash("sha256").update(data).digest("hex");
}

function hmacSha256(key: Buffer | string, data: string): Buffer {
  return createHmac("sha256", key).update(data).digest();
}

function encodeR2Path(key: string): string {
  return key
    .split("/")
    .map((seg) => encodeURIComponent(seg))
    .join("/");
}

export function buildSignedR2Headers(options: {
  method: "PUT" | "DELETE" | "HEAD";
  url: URL;
  body: Buffer;
  contentType?: string;
  cacheControl?: string;
  accessKeyId: string;
  secretAccessKey: string;
  now?: Date;
}): Record<string, string> {
  const now = options.now ?? new Date();
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, "");
  const dateStamp = amzDate.slice(0, 8);
  const region = "auto";
  const service = "s3";
  const payloadHash = sha256Hex(options.body);

  const headerPairs: Array<[string, string]> = [
    ["host", options.url.host],
    ["x-amz-content-sha256", payloadHash],
    ["x-amz-date", amzDate],
  ];
  if (options.contentType) headerPairs.push(["content-type", options.contentType]);
  if (options.cacheControl) headerPairs.push(["cache-control", options.cacheControl]);
  headerPairs.sort((a, b) => a[0].localeCompare(b[0]));

  const canonicalHeaders = headerPairs.map(([k, v]) => `${k}:${v.trim()}\n`).join("");
  const signedHeaders = headerPairs.map(([k]) => k).join(";");
  const canonicalRequest = [
    options.method,
    options.url.pathname,
    options.url.searchParams.toString(),
    canonicalHeaders,
    signedHeaders,
    payloadHash,
  ].join("\n");

  const credentialScope = `${dateStamp}/${region}/${service}/aws4_request`;
  const stringToSign = [
    "AWS4-HMAC-SHA256",
    amzDate,
    credentialScope,
    sha256Hex(canonicalRequest),
  ].join("\n");

  const kDate = hmacSha256(`AWS4${options.secretAccessKey}`, dateStamp);
  const kRegion = hmacSha256(kDate, region);
  const kService = hmacSha256(kRegion, service);
  const kSigning = hmacSha256(kService, "aws4_request");
  const signature = createHmac("sha256", kSigning).update(stringToSign).digest("hex");

  const out: Record<string, string> = {
    "x-amz-content-sha256": payloadHash,
    "x-amz-date": amzDate,
    authorization: `AWS4-HMAC-SHA256 Credential=${options.accessKeyId}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`,
  };
  if (options.contentType) out["content-type"] = options.contentType;
  if (options.cacheControl) out["cache-control"] = options.cacheControl;
  return out;
}

export async function putR2Object(
  key: string,
  bytes: Buffer,
  contentType = "audio/mpeg",
  cfgOverride?: Partial<R2Config>,
): Promise<{ ok: true; publicUrl: string; key: string } | { ok: false; error: string }> {
  const cfg = getR2Config(cfgOverride);
  if (!cfg) return { ok: false, error: "Credenciales de escritura Cloudflare R2 no configuradas." };

  const cleanKey = key.replace(/^\/+/, "");
  const objectUrl = new URL(`${cfg.endpointUrl}/${cfg.bucketName}/${encodeR2Path(cleanKey)}`);
  const cacheControl = cleanKey.startsWith("clips/news/")
    ? "public, max-age=86400"
    : "public, max-age=2592000";

  const headers = buildSignedR2Headers({
    method: "PUT",
    url: objectUrl,
    body: bytes,
    contentType,
    cacheControl,
    accessKeyId: cfg.accessKeyId,
    secretAccessKey: cfg.secretAccessKey,
  });

  try {
    const res = await fetch(objectUrl.toString(), {
      method: "PUT",
      headers,
      body: new Uint8Array(bytes),
      signal: AbortSignal.timeout(20_000),
    });
    if (!res.ok) {
      return { ok: false, error: `Cloudflare R2 PUT HTTP ${res.status}` };
    }
    return {
      ok: true,
      key: cleanKey,
      publicUrl: `${cfg.publicBaseUrl}/${encodeR2Path(cleanKey)}`,
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Error de red subiendo a R2",
    };
  }
}

export async function deleteR2Object(
  key: string,
  cfgOverride?: Partial<R2Config>,
): Promise<boolean> {
  const cfg = getR2Config(cfgOverride);
  if (!cfg) return false;
  const cleanKey = key.replace(/^\/+/, "");
  const objectUrl = new URL(`${cfg.endpointUrl}/${cfg.bucketName}/${encodeR2Path(cleanKey)}`);
  const headers = buildSignedR2Headers({
    method: "DELETE",
    url: objectUrl,
    body: Buffer.alloc(0),
    accessKeyId: cfg.accessKeyId,
    secretAccessKey: cfg.secretAccessKey,
  });

  try {
    const res = await fetch(objectUrl.toString(), {
      method: "DELETE",
      headers,
      signal: AbortSignal.timeout(12_000),
    });
    return res.ok || res.status === 404;
  } catch {
    return false;
  }
}

/* --------------------- REPOSITORIO DEL POOL DE CLIPS --------------------- */

export async function listVoiceClipPool(): Promise<VoiceClipPoolEntry[]> {
  const client = serverSupabase();
  if (!client) {
    return readDB((db) => [...(db.voice_clip_pool ?? [])]);
  }
  const { data, error } = await client
    .from("voice_clip_pool")
    .select("*")
    .order("created_at", { ascending: true });
  if (error) return [];
  return (data ?? []) as VoiceClipPoolEntry[];
}

async function insertVoiceClipEntry(entry: VoiceClipPoolEntry): Promise<VoiceClipPoolEntry> {
  const client = serverSupabase();
  if (!client) {
    return mutateDB((db) => {
      db.voice_clip_pool = [...(db.voice_clip_pool ?? []), entry];
      return entry;
    });
  }
  const { data, error } = await client
    .from("voice_clip_pool")
    .insert(entry)
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data as VoiceClipPoolEntry;
}

async function deleteVoiceClipEntries(ids: string[]): Promise<void> {
  if (!ids.length) return;
  const client = serverSupabase();
  if (!client) {
    const set = new Set(ids);
    await mutateDB((db) => {
      db.voice_clip_pool = (db.voice_clip_pool ?? []).filter((c) => !set.has(c.id));
    });
    return;
  }
  await client.from("voice_clip_pool").delete().in("id", ids);
}

async function markClipPlayed(id: string, nextCount: number): Promise<void> {
  const now = new Date().toISOString();
  const client = serverSupabase();
  if (!client) {
    await mutateDB((db) => {
      const target = (db.voice_clip_pool ?? []).find((c) => c.id === id);
      if (target) {
        target.play_count = nextCount;
        target.last_played_at = now;
      }
    });
    return;
  }
  await client
    .from("voice_clip_pool")
    .update({ play_count: nextCount, last_played_at: now })
    .eq("id", id);
}

/* ------------------ DEPURA TTL (30d / 24h) Y TOPE 3 GB ------------------ */

/**
 * Planificador puro de evicción (testeable sin red ni BD):
 * 1) Selecciona primero todos los clips expirados (`expires_at <= nowMs`).
 * 2) Si los bytes restantes + `incomingBytes` exceden `maxBytes` (3 GB), ordena por
 *    menor uso / más antiguos (`last_played_at asc`, `play_count asc`, `created_at asc`)
 *    y marca los necesarios para bajar debajo de `targetBytes` (90 % = 2.7 GB).
 */
export function selectClipsToEvict(
  clips: VoiceClipPoolEntry[],
  options: {
    nowMs?: number;
    incomingBytes?: number;
    maxBytes?: number;
    targetBytes?: number;
  } = {},
): { expired: VoiceClipPoolEntry[]; quotaEvicted: VoiceClipPoolEntry[]; remainingBytes: number } {
  const nowMs = options.nowMs ?? Date.now();
  const incomingBytes = Math.max(0, options.incomingBytes ?? 0);
  const maxBytes = options.maxBytes ?? R2_MAX_POOL_BYTES;
  const targetBytes = options.targetBytes ?? Math.floor(maxBytes * 0.9);

  const expired: VoiceClipPoolEntry[] = [];
  const valid: VoiceClipPoolEntry[] = [];

  for (const clip of clips) {
    if (new Date(clip.expires_at).getTime() <= nowMs) {
      expired.push(clip);
    } else {
      valid.push(clip);
    }
  }

  let currentBytes = valid.reduce((sum, c) => sum + Math.max(0, c.bytes), 0);
  const quotaEvicted: VoiceClipPoolEntry[] = [];

  if (currentBytes + incomingBytes > maxBytes) {
    const ordered = [...valid].sort((a, b) => {
      const aPlayed = a.last_played_at ? new Date(a.last_played_at).getTime() : 0;
      const bPlayed = b.last_played_at ? new Date(b.last_played_at).getTime() : 0;
      if (aPlayed !== bPlayed) return aPlayed - bPlayed;
      if (a.play_count !== b.play_count) return a.play_count - b.play_count;
      return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
    });

    const goal = Math.max(0, targetBytes - incomingBytes);
    for (const clip of ordered) {
      if (currentBytes <= goal) break;
      quotaEvicted.push(clip);
      currentBytes = Math.max(0, currentBytes - Math.max(0, clip.bytes));
    }
  }

  return { expired, quotaEvicted, remainingBytes: currentBytes };
}

/**
 * Ejecuta limpieza real en Cloudflare R2 + base de datos respetando TTL y tope de 3 GB.
 */
export async function enforceR2QuotaAndTtl(
  incomingBytes = 0,
  cfgOverride?: Partial<R2Config>,
): Promise<{
  expiredRemoved: number;
  quotaRemoved: number;
  freedBytes: number;
  remainingBytes: number;
}> {
  const all = await listVoiceClipPool();
  const plan = selectClipsToEvict(all, { incomingBytes });
  const toDelete = [...plan.expired, ...plan.quotaEvicted];

  if (toDelete.length > 0) {
    await Promise.all(
      toDelete.map(async (clip) => {
        if (clip.storage_backend === "r2") {
          await deleteR2Object(clip.r2_key, cfgOverride);
        }
      }),
    );
    await deleteVoiceClipEntries(toDelete.map((c) => c.id));
  }

  const freedBytes = toDelete.reduce((sum, c) => sum + Math.max(0, c.bytes), 0);
  return {
    expiredRemoved: plan.expired.length,
    quotaRemoved: plan.quotaEvicted.length,
    freedBytes,
    remainingBytes: plan.remainingBytes,
  };
}

/* --------------------- RECICLAJE ALEATORIO DE CLIPS Y GUIONES --------------------- */

/**
 * Selecciona aleatoriamente un clip vigente del pool para reciclarlo entre oyentes,
 * priorizando variedad (pondera menos los más reproducidos) y evitando gastar
 * créditos nuevos de OpenAI y ElevenLabs innecesariamente.
 */
export async function pickRecycledClip(options: {
  locutorId: LocutorId;
  secondaryLocutorId?: LocutorId | null;
  kind: VoiceClipKind;
  minPoolBeforeRecycle?: number;
}): Promise<VoiceClipPoolEntry | null> {
  const nowMs = Date.now();
  const minPool = options.minPoolBeforeRecycle ?? (options.kind === "news" ? 2 : 3);
  const all = await listVoiceClipPool();

  const candidates = all.filter((c) => {
    if (c.clip_kind !== options.kind) return false;
    if (c.locutor_id !== options.locutorId) return false;
    if (options.secondaryLocutorId !== undefined) {
      if ((c.secondary_locutor_id ?? null) !== (options.secondaryLocutorId ?? null)) return false;
    }
    return new Date(c.expires_at).getTime() > nowMs && Boolean(c.public_url);
  });

  if (candidates.length < minPool) return null;

  // Selección aleatoria ponderada hacia los menos reproducidos recientemente
  const sorted = [...candidates].sort((a, b) => a.play_count - b.play_count);
  const windowSize = Math.max(1, Math.min(sorted.length, 4));
  const picked = sorted[Math.floor(Math.random() * windowSize)];
  if (!picked) return null;

  await markClipPlayed(picked.id, picked.play_count + 1).catch(() => undefined);
  return { ...picked, play_count: picked.play_count + 1 };
}

/**
 * Recicla aleatoriamente un guion generado por OpenAI del pool vigente
 * para reducir consumo de tokens cuando se reutiliza contenido editorial.
 */
export async function pickRecycledScript(options: {
  locutorId: LocutorId;
  kind: VoiceClipKind;
}): Promise<{ text: string; clipId: string } | null> {
  const nowMs = Date.now();
  const all = await listVoiceClipPool();
  const valid = all.filter(
    (c) =>
      c.clip_kind === options.kind &&
      c.locutor_id === options.locutorId &&
      new Date(c.expires_at).getTime() > nowMs &&
      c.script_text.trim().length > 20,
  );
  if (valid.length < 3) return null;
  const chosen = valid[Math.floor(Math.random() * valid.length)];
  return chosen ? { text: chosen.script_text, clipId: chosen.id } : null;
}

/**
 * Guarda un clip nuevo (cortina, transición, intervención o noticia) en Cloudflare R2
 * (o respaldo Supabase/local si no existen credenciales de escritura R2), aplicando
 * previamente la limpieza TTL y el tope estricto de `3 GB`.
 */
export async function storeRecyclableVoiceClip(input: {
  bytes: Uint8Array;
  locutorId: LocutorId;
  secondaryLocutorId?: LocutorId | null;
  kind: VoiceClipKind;
  scriptText: string;
  ambientEffect?: DomesticSfxKind | null;
  durationSec?: number;
  cfgOverride?: Partial<R2Config>;
}): Promise<{
  entry: VoiceClipPoolEntry | null;
  url: string | null;
  backend: "r2" | "supabase" | "local";
  error: string | null;
}> {
  const buf = Buffer.from(input.bytes.buffer, input.bytes.byteOffset, input.bytes.byteLength);
  await enforceR2QuotaAndTtl(buf.byteLength, input.cfgOverride).catch(() => undefined);

  const id = randomUUID();
  const datePart = new Date().toISOString().slice(0, 10);
  const r2Key = `clips/${input.kind}/${input.locutorId}/${datePart}/${id}.mp3`;

  let publicUrl: string | null = null;
  let backend: "r2" | "supabase" | "local" = "r2";
  let lastError: string | null = null;

  const r2Res = await putR2Object(r2Key, buf, "audio/mpeg", input.cfgOverride);
  if (r2Res.ok) {
    publicUrl = r2Res.publicUrl;
    backend = "r2";
  } else {
    lastError = r2Res.error;
    const fallback = await storeVoiceAudioDetailed(buf);
    if (fallback.url) {
      publicUrl = fallback.url;
      backend = fallback.url.startsWith("/voice/") ? "local" : "supabase";
      lastError = null;
    } else {
      return {
        entry: null,
        url: null,
        backend: "local",
        error: fallback.error ?? lastError ?? "No se pudo guardar el clip de voz.",
      };
    }
  }

  const now = new Date();
  const entry: VoiceClipPoolEntry = {
    id,
    r2_key: r2Key,
    public_url: publicUrl,
    storage_backend: backend,
    clip_kind: input.kind,
    locutor_id: input.locutorId,
    secondary_locutor_id: input.secondaryLocutorId ?? null,
    script_text: input.scriptText,
    script_hash: hashScriptText(input.scriptText),
    ambient_effect: input.ambientEffect ?? null,
    duration_sec: input.durationSec ?? Math.round((buf.byteLength / 16000) * 10) / 10,
    bytes: buf.byteLength,
    play_count: 1,
    last_played_at: now.toISOString(),
    created_at: now.toISOString(),
    expires_at: computeClipExpiresAt(input.kind, now.getTime()),
  };

  try {
    const saved = await insertVoiceClipEntry(entry);
    return { entry: saved, url: saved.public_url, backend, error: null };
  } catch {
    return { entry, url: publicUrl, backend, error: null };
  }
}

export async function getR2PoolStats(nowMs = Date.now()): Promise<R2PoolStats> {
  const all = await listVoiceClipPool();
  const totalBytes = all.reduce((sum, c) => sum + Math.max(0, c.bytes), 0);
  const expiredClips = all.filter((c) => new Date(c.expires_at).getTime() <= nowMs).length;
  const newsClips = all.filter((c) => c.clip_kind === "news").length;
  const reusableClips = all.length - newsClips;

  return {
    publicBaseUrl: getR2PublicBaseUrl(),
    r2WriteConfigured: Boolean(getR2Config()),
    totalClips: all.length,
    reusableClips,
    newsClips,
    expiredClips,
    totalBytes,
    maxBytes: R2_MAX_POOL_BYTES,
    usagePercent: Number(((totalBytes / R2_MAX_POOL_BYTES) * 100).toFixed(2)),
    reusableTtlDays: REUSABLE_CLIP_TTL_DAYS,
    newsTtlHours: NEWS_CLIP_TTL_HOURS,
  };
}
