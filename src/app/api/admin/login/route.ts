import {
  ADMIN_LOCKOUT_POLICY,
  adminConfigured,
  adminCookieName,
  cookieOptions,
  createToken,
  loginAllowedPersistent,
  resetLoginAttemptsPersistent,
  verifyPassword,
} from "@/lib/auth";
import { bad, clientIp, json, readJson } from "@/lib/api";
import { logAudit } from "@/lib/audit";

export const dynamic = "force-dynamic";

/**
 * Inicio de sesión del panel `/admin`.
 * Umbral exacto de bloqueo por IP: **5 intentos fallidos en 15 minutos →
 * bloqueo temporal de 15 minutos (900 s)** persistido en Supabase + memoria.
 */
export async function POST(request: Request) {
  if (!adminConfigured()) {
    return bad("Configura ADMIN_PASSWORD (mínimo 8 caracteres) para usar el panel.", 503);
  }

  const ip = clientIp(request);
  const limit = await loginAllowedPersistent(ip);
  if (!limit.ok) {
    await logAudit(request, "login_blocked", "admin", null, `IP bloqueada ${limit.retryAfter}s`);
    return json(
      {
        error: `IP bloqueada temporalmente tras ${ADMIN_LOCKOUT_POLICY.maxAttempts} intentos fallidos. Espera ${Math.ceil(limit.retryAfter / 60)} min.`,
        retryAfter: limit.retryAfter,
      },
      429,
      { "retry-after": String(limit.retryAfter) },
    );
  }

  let body: { password?: string };
  try {
    body = await readJson(request);
  } catch {
    return bad("JSON inválido.");
  }

  if (!body.password || typeof body.password !== "string" || !verifyPassword(body.password)) {
    return bad("Contraseña incorrecta.", 401);
  }

  await resetLoginAttemptsPersistent(ip);
  const { token, maxAge } = createToken();
  await logAudit(request, "login", "admin");
  const response = json({ ok: true });
  response.cookies.set(adminCookieName(), token, cookieOptions(maxAge));
  return response;
}
