/**
 * Autenticación y control de acceso del panel `/admin` (v3.0.0).
 *
 * Umbral exacto de bloqueo por IP en login:
 * - **5 intentos fallidos por IP en una ventana de 15 minutos** → dispara un
 *   **bloqueo temporal de 15 minutos (900 segundos)** por IP, sincronizado tanto
 *   en memoria local como en la tabla persistente `public.ip_rate_limits` de Supabase.
 *
 * Medidas de seguridad aplicadas:
 * - Comparación en tiempo constante (`timingSafeEqual`) sobre SHA-256 para evitar
 *   ataques de canal lateral por tiempo.
 * - Cookie firmada con HMAC-SHA256, `HttpOnly`, `SameSite=Lax`, `Secure` y prefijo
 *   `__Host-` en producción (evita inyección desde subdominios).
 * - Protección CSRF `sameOrigin` validando `Sec-Fetch-Site`, `Origin` y `Host` / `X-Forwarded-Host`.
 */
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import {
  RATE_LIMIT_POLICIES,
  rateLimit,
  rateLimitPersistent,
  resetLimit,
  resetLimitPersistent,
} from "./rate-limit";

const MAX_AGE = 60 * 60 * 8; // 8 horas

export const ADMIN_LOCKOUT_POLICY = RATE_LIMIT_POLICIES.adminLogin;

export function adminCookieName(): string {
  return process.env.NODE_ENV === "production" ? "__Host-fq_admin" : "fq_admin";
}

function secret(): string {
  return process.env.ADMIN_SESSION_SECRET || `${process.env.ADMIN_PASSWORD ?? "frequencia"}::fq`;
}

function sign(value: string): string {
  return createHmac("sha256", secret()).update(value).digest("hex");
}

export function adminConfigured(): boolean {
  return Boolean(process.env.ADMIN_PASSWORD && process.env.ADMIN_PASSWORD.length >= 8);
}

export function verifyPassword(candidate: string): boolean {
  const expected = process.env.ADMIN_PASSWORD ?? "";
  if (!expected) return false;
  const a = createHash("sha256").update(candidate).digest();
  const b = createHash("sha256").update(expected).digest();
  return timingSafeEqual(a, b);
}

export function createToken(): { token: string; maxAge: number } {
  const exp = Date.now() + MAX_AGE * 1000;
  const payload = String(exp);
  return { token: `${payload}.${sign(payload)}`, maxAge: MAX_AGE };
}

export function verifyToken(token: string | undefined): boolean {
  if (!token) return false;
  const [payload, signature] = token.split(".");
  if (!payload || !signature) return false;
  const expected = sign(payload);
  if (signature.length !== expected.length) return false;
  try {
    if (!timingSafeEqual(Buffer.from(signature), Buffer.from(expected))) return false;
  } catch {
    return false;
  }
  const exp = Number(payload);
  return Number.isFinite(exp) && exp > Date.now();
}

export async function isAdmin(): Promise<boolean> {
  const store = await cookies();
  return verifyToken(store.get(adminCookieName())?.value);
}

export function cookieOptions(maxAge: number) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge,
    priority: "high" as const,
  };
}

/**
 * Protección CSRF: toda mutación HTTP (`POST`/`PATCH`/`DELETE`) debe originarse
 * en el mismo host. Rechaza explícitamente peticiones `cross-site`.
 */
export function sameOrigin(request: Request): boolean {
  const method = request.method.toUpperCase();
  if (method === "GET" || method === "HEAD" || method === "OPTIONS") return true;

  const site = request.headers.get("sec-fetch-site");
  if (site === "cross-site") return false;

  const origin = request.headers.get("origin");
  if (!origin) {
    return site === "same-origin" || site === "same-site" || !site;
  }

  try {
    const originHost = new URL(origin).host;
    const forwarded = request.headers.get("x-forwarded-host");
    const host =
      forwarded?.split(",")[0]?.trim() ||
      request.headers.get("host") ||
      new URL(request.url).host;
    return originHost === host;
  } catch {
    return false;
  }
}

/**
 * Comprueba si una IP puede intentar autenticarse en `/admin`.
 * Permite exactamente 5 intentos en 15 minutos antes de bloquearla 15 minutos.
 */
export function loginAllowed(ip: string): { ok: boolean; retryAfter: number; locked?: boolean } {
  const { maxAttempts, windowMs, lockoutMs } = ADMIN_LOCKOUT_POLICY;
  return rateLimit(`admin:login:${ip}`, maxAttempts, windowMs, lockoutMs);
}

export async function loginAllowedPersistent(
  ip: string,
): Promise<{ ok: boolean; retryAfter: number; locked?: boolean }> {
  const { maxAttempts, windowMs, lockoutMs } = ADMIN_LOCKOUT_POLICY;
  return rateLimitPersistent(`admin:login:${ip}`, maxAttempts, windowMs, lockoutMs);
}

export function resetLoginAttempts(ip: string): void {
  resetLimit(`admin:login:${ip}`);
}

export async function resetLoginAttemptsPersistent(ip: string): Promise<void> {
  await resetLimitPersistent(`admin:login:${ip}`);
}
