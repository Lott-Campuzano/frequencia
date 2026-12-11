/**
 * Rate limit en memoria para endpoints públicos y de administración.
 *
 * Es deliberadamente simple: una ventana fija por clave. Suficiente para una
 * radio de un solo proceso detrás de Tailscale Serve. Si algún día se escala a
 * varias instancias, esto debe moverse a Redis o a una tabla de Postgres.
 */

type Bucket = { count: number; reset: number };

const buckets = new Map<string, Bucket>();
const MAX_BUCKETS = 5000;

export type LimitResult = {
  ok: boolean;
  remaining: number;
  retryAfter: number;
};

function prune(now: number): void {
  for (const [key, bucket] of buckets) {
    if (bucket.reset <= now) buckets.delete(key);
  }
}

export function rateLimit(key: string, limit: number, windowMs: number): LimitResult {
  const now = Date.now();
  const bucket = buckets.get(key);

  if (!bucket || bucket.reset <= now) {
    if (buckets.size >= MAX_BUCKETS) prune(now);
    buckets.set(key, { count: 1, reset: now + windowMs });
    return { ok: true, remaining: Math.max(0, limit - 1), retryAfter: 0 };
  }

  bucket.count += 1;
  if (bucket.count > limit) {
    return {
      ok: false,
      remaining: 0,
      retryAfter: Math.max(1, Math.ceil((bucket.reset - now) / 1000)),
    };
  }
  return { ok: true, remaining: Math.max(0, limit - bucket.count), retryAfter: 0 };
}

/** Limpia una clave (por ejemplo, tras un login correcto). */
export function resetLimit(key: string): void {
  buckets.delete(key);
}
