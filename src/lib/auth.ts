import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

const MAX_AGE = 60 * 60 * 8;
const MAX_ATTEMPTS = 5000;

/**
 * En producción usamos el prefijo __Host-, que exige Secure, Path=/ y ningún
 * Domain. Así el navegador no acepta una cookie inyectada desde un subdominio.
 */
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
  // Comparar hashes evita filtrar la longitud de la contraseña por tiempo.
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
 * CSRF: las mutaciones deben venir del mismo origen.
 *
 * Detrás de Tailscale Serve el request interno llega como http://127.0.0.1
 * mientras el navegador manda el host público, así que comparamos contra
 * x-forwarded-host y rechazamos explícitamente peticiones cross-site.
 */
export function sameOrigin(request: Request): boolean {
  const method = request.method.toUpperCase();
  if (method === "GET" || method === "HEAD" || method === "OPTIONS") return true;

  const site = request.headers.get("sec-fetch-site");
  if (site === "cross-site") return false;

  const origin = request.headers.get("origin");
  if (!origin) {
    // Navegadores modernos mandan Origin o Sec-Fetch-Site. Sin ninguno de los
    // dos asumimos cliente no-navegador (curl, healthcheck) y dejamos pasar.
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

const attempts = new Map<string, { count: number; reset: number }>();

export function loginAllowed(ip: string): { ok: boolean; retryAfter: number } {
  const now = Date.now();
  if (attempts.size > MAX_ATTEMPTS) {
    for (const [key, value] of attempts) {
      if (value.reset < now) attempts.delete(key);
    }
    if (attempts.size > MAX_ATTEMPTS) attempts.clear();
  }
  const entry = attempts.get(ip);
  if (!entry || entry.reset < now) {
    attempts.set(ip, { count: 1, reset: now + 10 * 60 * 1000 });
    return { ok: true, retryAfter: 0 };
  }
  entry.count += 1;
  if (entry.count > 8) {
    return { ok: false, retryAfter: Math.ceil((entry.reset - now) / 1000) };
  }
  return { ok: true, retryAfter: 0 };
}

export function resetLoginAttempts(ip: string): void {
  attempts.delete(ip);
}
