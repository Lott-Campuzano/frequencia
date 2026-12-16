/**
 * Defensa contra DDoS, abuso de tráfico y fuerza bruta por IP.
 *
 * Umbrales exactos configurados (documentados en SECURITY.md y README.md):
 * - Login `/admin`: **5 intentos fallidos por IP en ventana de 15 minutos**
 *   → dispara bloqueo temporal de **15 minutos (900 s)** por IP.
 * - Ingesta multimedia (audio y portadas): **1 archivo por minuto por IP**.
 * - Dedicatorias (`/api/messages`): **5 envíos por IP cada 10 minutos**.
 * - Solicitudes (`/api/submissions`): **5 envíos por IP cada 15 minutos**.
 * - Generación de voz IA (`/api/dialogue`, `/api/segment`): **12 por IP cada 5 minutos**.
 * - Lectura pública (`/api/queue`, `/api/now-playing`, `/api/artists`, `/api/rewind`):
 *   **120 peticiones por IP por minuto**.
 * - Heartbeat (`/api/heartbeat`): **120 por IP/min** y **12 por sesión/min**.
 * - Audio proxy Range (`/api/audio-proxy`): **180 por IP/min**.
 *
 * Cómo opera:
 * - Nivel 1 (inmediato en memoria, <0.1 ms): corta ráfagas al instante y limita
 *   la memoria a `MAX_BUCKETS = 8000` entradas con poda automática.
 * - Nivel 2 (persistente en Supabase `public.ip_rate_limits`): sincroniza bloqueos
 *   críticos (login admin, ingesta de medios y bloqueos temporales por IP) entre
 *   múltiples instancias serverless.
 */
import { serverSupabase } from "./supabase";

export const RATE_LIMIT_POLICIES = {
  adminLogin: { maxAttempts: 5, windowMs: 15 * 60 * 1000, lockoutMs: 15 * 60 * 1000 },
  mediaIngest: { limit: 1, windowMs: 60 * 1000 },
  messages: { limit: 5, windowMs: 10 * 60 * 1000 },
  submissions: { limit: 5, windowMs: 15 * 60 * 1000 },
  voiceGeneration: { limit: 12, windowMs: 5 * 60 * 1000 },
  publicRead: { limit: 120, windowMs: 60 * 1000 },
  heartbeatIp: { limit: 120, windowMs: 60 * 1000 },
  heartbeatSession: { limit: 12, windowMs: 60 * 1000 },
  audioProxy: { limit: 180, windowMs: 60 * 1000 },
} as const;

type Bucket = { count: number; reset: number; lockedUntil?: number };

const buckets = new Map<string, Bucket>();
const MAX_BUCKETS = 8000;

export type LimitResult = {
  ok: boolean;
  remaining: number;
  retryAfter: number;
  locked?: boolean;
};

function prune(now: number): void {
  for (const [key, bucket] of buckets) {
    if (bucket.reset <= now && (!bucket.lockedUntil || bucket.lockedUntil <= now)) {
      buckets.delete(key);
    }
  }
  if (buckets.size >= MAX_BUCKETS) {
    buckets.clear();
  }
}

export function rateLimit(
  key: string,
  limit: number,
  windowMs: number,
  lockoutMs?: number,
): LimitResult {
  const now = Date.now();
  const bucket = buckets.get(key);

  if (bucket?.lockedUntil && bucket.lockedUntil > now) {
    return {
      ok: false,
      remaining: 0,
      retryAfter: Math.max(1, Math.ceil((bucket.lockedUntil - now) / 1000)),
      locked: true,
    };
  }

  if (!bucket || bucket.reset <= now) {
    if (buckets.size >= MAX_BUCKETS) prune(now);
    buckets.set(key, { count: 1, reset: now + windowMs });
    return { ok: true, remaining: Math.max(0, limit - 1), retryAfter: 0 };
  }

  bucket.count += 1;
  if (bucket.count > limit) {
    if (lockoutMs && lockoutMs > 0) {
      bucket.lockedUntil = now + lockoutMs;
      return {
        ok: false,
        remaining: 0,
        retryAfter: Math.max(1, Math.ceil(lockoutMs / 1000)),
        locked: true,
      };
    }
    return {
      ok: false,
      remaining: 0,
      retryAfter: Math.max(1, Math.ceil((bucket.reset - now) / 1000)),
    };
  }
  return { ok: true, remaining: Math.max(0, limit - bucket.count), retryAfter: 0 };
}

/**
 * Rate limit persistente respaldado en Supabase (`public.ip_rate_limits`) con
 * fallback automático a memoria si Supabase no está configurado o falla.
 */
export async function rateLimitPersistent(
  key: string,
  limit: number,
  windowMs: number,
  lockoutMs?: number,
): Promise<LimitResult> {
  const mem = rateLimit(key, limit, windowMs, lockoutMs);
  if (!mem.ok) return mem;

  const client = serverSupabase();
  if (!client) return mem;

  try {
    const now = Date.now();
    const { data } = await client
      .from("ip_rate_limits")
      .select("hits, window_reset_at, locked_until")
      .eq("bucket_key", key)
      .maybeSingle();

    const row = data as {
      hits: number;
      window_reset_at: string;
      locked_until: string | null;
    } | null;

    if (row?.locked_until) {
      const lockedTs = new Date(row.locked_until).getTime();
      if (lockedTs > now) {
        return {
          ok: false,
          remaining: 0,
          retryAfter: Math.max(1, Math.ceil((lockedTs - now) / 1000)),
          locked: true,
        };
      }
    }

    const resetTs = row ? new Date(row.window_reset_at).getTime() : 0;
    if (!row || resetTs <= now) {
      await client.from("ip_rate_limits").upsert({
        bucket_key: key,
        hits: 1,
        window_reset_at: new Date(now + windowMs).toISOString(),
        locked_until: null,
        updated_at: new Date(now).toISOString(),
      });
      return { ok: true, remaining: Math.max(0, limit - 1), retryAfter: 0 };
    }

    const nextHits = row.hits + 1;
    const exceeded = nextHits > limit;
    const lockedUntil =
      exceeded && lockoutMs ? new Date(now + lockoutMs).toISOString() : null;

    await client
      .from("ip_rate_limits")
      .update({
        hits: nextHits,
        locked_until: lockedUntil,
        updated_at: new Date(now).toISOString(),
      })
      .eq("bucket_key", key);

    if (exceeded) {
      const retryMs = lockoutMs ?? Math.max(1000, resetTs - now);
      return {
        ok: false,
        remaining: 0,
        retryAfter: Math.max(1, Math.ceil(retryMs / 1000)),
        locked: Boolean(lockedUntil),
      };
    }

    return { ok: true, remaining: Math.max(0, limit - nextHits), retryAfter: 0 };
  } catch {
    return mem;
  }
}

/** Limpia una clave tanto en memoria como en Supabase (ej. tras login correcto). */
export function resetLimit(key: string): void {
  buckets.delete(key);
}

export async function resetLimitPersistent(key: string): Promise<void> {
  buckets.delete(key);
  const client = serverSupabase();
  if (!client) return;
  try {
    await client.from("ip_rate_limits").delete().eq("bucket_key", key);
  } catch {
    /* ignorar */
  }
}
